alter table public.donations
  add column if not exists fulfilled_quantity numeric(12, 2) not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.donations'::regclass
      and conname = 'donations_fulfilled_quantity_check'
  ) then
    alter table public.donations
      add constraint donations_fulfilled_quantity_check
      check (fulfilled_quantity >= 0 and fulfilled_quantity <= quantity);
  end if;
end
$$;

update public.donations as donation
set fulfilled_quantity = least(
  donation.quantity,
  coalesce((
    select sum(request.requested_quantity)
    from public.donation_requests as request
    where request.donation_id = donation.id
      and request.status = 'completed'
  ), 0)
)
where exists (
  select 1
  from public.donation_requests as request
  where request.donation_id = donation.id
    and request.status = 'completed'
);

alter table public.donation_events
  drop constraint if exists donation_events_event_type_check;

alter table public.donation_events
  add constraint donation_events_event_type_check
  check (
    event_type in (
      'donation_created',
      'request_submitted',
      'request_accepted',
      'request_rejected',
      'request_withdrawn',
      'request_ready_for_pickup',
      'request_completed',
      'donation_cancelled',
      'donation_reopened',
      'donation_fulfilled',
      'pickup_confirmed',
      'pickup_missed'
    )
  );

with reopened_donations as (
  update public.donations as donation
  set status = case
        when donation.pickup_deadline > now() and donation.expires_at > now()
          then 'available'::public.donation_status
        else 'expired'::public.donation_status
      end,
      is_published = donation.is_published
        and donation.pickup_deadline > now()
        and donation.expires_at > now()
  where donation.status = 'completed'
    and donation.fulfilled_quantity < donation.quantity
  returning donation.id, donation.status
)
insert into public.donation_events (donation_id, actor_id, event_type, details)
select
  reopened_donations.id,
  null,
  'donation_reopened',
  jsonb_build_object(
    'reason', 'partial_fulfillment_inventory_correction',
    'listing_status', reopened_donations.status
  )
from reopened_donations
where reopened_donations.status = 'available';

create or replace function public.validate_donation_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if cardinality(new.allergens) > 20
    or exists (
      select 1
      from unnest(new.allergens) as item(allergen)
      where char_length(btrim(item.allergen)) not between 1 and 100
    )
  then
    raise exception 'Declare at most 20 allergens, each no longer than 100 characters.'
      using errcode = '22023';
  end if;

  if new.status = 'available'
    and (
      new.pickup_deadline <= now()
      or new.expires_at <= now()
      or new.fulfilled_quantity >= new.quantity
    )
  then
    raise exception 'An available donation must have time and quantity remaining.'
      using errcode = '22023';
  end if;

  if new.status = 'available' and new.prepared_at > now() then
    raise exception 'Food preparation time cannot be in the future.'
      using errcode = '22023';
  end if;

  if new.is_published
    and new.status = 'available'
    and (
      btrim(new.storage_conditions) = ''
      or not new.allergens_declared
      or not new.food_safety_confirmed
      or new.image_path is null
      or new.image_path !~ (
        '^' || new.donor_id::text || '/' || new.id::text
        || '/[0-9a-f-]{36}[.](jpg|png|webp)$'
      )
    )
  then
    raise exception 'Complete the image, storage, allergen, and safety details before publishing.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function public.validate_donation_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining_quantity numeric(12, 2);
  donation_state public.donation_status;
  donation_published boolean;
  donation_deadline timestamptz;
  donation_expiry timestamptz;
  pending_quantity numeric(12, 2);
begin
  select donation.quantity - donation.fulfilled_quantity,
      donation.status, donation.is_published,
      donation.pickup_deadline, donation.expires_at
    into remaining_quantity, donation_state, donation_published,
      donation_deadline, donation_expiry
  from public.donations as donation
  where donation.id = new.donation_id
  for update;

  if not found
    or donation_state <> 'available'
    or not donation_published
    or donation_deadline <= now()
    or donation_expiry <= now()
  then
    raise exception 'This donation is no longer available for requests.'
      using errcode = 'P0002';
  end if;

  select coalesce(sum(request.requested_quantity), 0)
    into pending_quantity
  from public.donation_requests as request
  where request.donation_id = new.donation_id
    and request.status = 'pending';

  if new.requested_quantity + pending_quantity > remaining_quantity then
    raise exception 'Requested quantity exceeds the remaining available amount.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop index if exists public.donation_requests_one_accepted_per_donation;

create unique index donation_requests_one_accepted_per_donation
  on public.donation_requests (donation_id)
  where status in ('accepted', 'ready_for_pickup');

create or replace function public.confirm_donation_pickup(
  target_request_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
  donation_owner uuid;
  donation_state public.donation_status;
  donation_quantity numeric(12, 2);
  fulfilled_quantity numeric(12, 2);
  donation_pickup_deadline timestamptz;
  donation_expiry timestamptz;
  request_receiver uuid;
  request_quantity numeric(12, 2);
  request_state public.request_status;
  donor_confirmation timestamptz;
  receiver_confirmation timestamptz;
  new_fulfilled_quantity numeric(12, 2);
  confirmer_role text;
begin
  if auth.uid() is null then
    raise exception 'Sign in before confirming a pickup.'
      using errcode = '42501';
  end if;

  select request.donation_id
    into target_donation_id
  from public.donation_requests as request
  where request.id = target_request_id;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  select donation.donor_id, donation.status, donation.quantity,
      donation.fulfilled_quantity, donation.pickup_deadline, donation.expires_at
    into donation_owner, donation_state, donation_quantity,
      fulfilled_quantity, donation_pickup_deadline, donation_expiry
  from public.donations as donation
  where donation.id = target_donation_id
  for update;

  if not found then
    raise exception 'This donation is no longer available.'
      using errcode = 'P0002';
  end if;

  select request.receiver_id, request.requested_quantity, request.status,
      request.donor_confirmed_at, request.receiver_confirmed_at
    into request_receiver, request_quantity, request_state,
      donor_confirmation, receiver_confirmation
  from public.donation_requests as request
  where request.id = target_request_id
    and request.donation_id = target_donation_id
  for update;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  if auth.uid() = donation_owner and public.has_role('donor'::public.app_role) then
    confirmer_role := 'donor';
    if donor_confirmation is not null then
      return;
    end if;
  elsif auth.uid() = request_receiver
    and public.has_role('receiver'::public.app_role)
  then
    confirmer_role := 'receiver';
    if receiver_confirmation is not null then
      return;
    end if;
  else
    raise exception 'Only this donation''s donor and receiver can confirm pickup.'
      using errcode = '42501';
  end if;

  if request_state <> 'ready_for_pickup'
    or donation_state <> 'reserved'
  then
    raise exception 'Pickup can only be confirmed after the donor marks it ready.'
      using errcode = '22023';
  end if;

  if confirmer_role = 'donor' then
    update public.donation_requests
    set donor_confirmed_at = now()
    where id = target_request_id;
  else
    update public.donation_requests
    set receiver_confirmed_at = now()
    where id = target_request_id;
  end if;

  select request.donor_confirmed_at, request.receiver_confirmed_at
    into donor_confirmation, receiver_confirmation
  from public.donation_requests as request
  where request.id = target_request_id;

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'pickup_confirmed',
    jsonb_build_object(
      'request_id', target_request_id,
      'confirmed_by', confirmer_role
    )
  );

  if donor_confirmation is not null and receiver_confirmation is not null then
    new_fulfilled_quantity := fulfilled_quantity + request_quantity;

    update public.donation_requests
    set status = 'completed',
        completed_at = now()
    where id = target_request_id
      and status = 'ready_for_pickup';

    update public.donations
    set fulfilled_quantity = new_fulfilled_quantity,
        status = case
          when new_fulfilled_quantity >= donation_quantity
            then 'completed'::public.donation_status
          when donation_pickup_deadline <= now() or donation_expiry <= now()
            then 'expired'::public.donation_status
          else 'available'::public.donation_status
        end,
        is_published = case
          when new_fulfilled_quantity >= donation_quantity
            or donation_pickup_deadline <= now()
            or donation_expiry <= now()
            then false
          else is_published
        end
    where id = target_donation_id
      and status = 'reserved';

    if not found then
      raise exception 'This donation is no longer reserved.'
        using errcode = '40001';
    end if;

    insert into public.donation_events (donation_id, actor_id, event_type, details)
    values (
      target_donation_id,
      auth.uid(),
      'request_completed',
      jsonb_build_object(
        'request_id', target_request_id,
        'fulfilled_quantity', request_quantity,
        'remaining_quantity', donation_quantity - new_fulfilled_quantity
      )
    );

    if new_fulfilled_quantity >= donation_quantity then
      insert into public.donation_events (donation_id, actor_id, event_type, details)
      values (
        target_donation_id,
        auth.uid(),
        'donation_fulfilled',
        jsonb_build_object('request_id', target_request_id)
      );
    elsif donation_pickup_deadline > now() and donation_expiry > now() then
      insert into public.donation_events (donation_id, actor_id, event_type, details)
      values (
        target_donation_id,
        auth.uid(),
        'donation_reopened',
        jsonb_build_object(
          'request_id', target_request_id,
          'remaining_quantity', donation_quantity - new_fulfilled_quantity
        )
      );
    end if;
  end if;
end;
$$;
