drop index if exists public.donation_requests_one_accepted_per_donation;

create unique index donation_requests_one_accepted_per_donation
  on public.donation_requests (donation_id)
  where status in ('accepted', 'ready_for_pickup');

create or replace function public.can_access_private_donation(
  target_donation_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_donation_owner(target_donation_id)
    or exists (
      select 1
      from public.donation_requests
      where donation_id = target_donation_id
        and receiver_id = auth.uid()
        and status in (
          'accepted'::public.request_status,
          'ready_for_pickup'::public.request_status,
          'completed'::public.request_status
        )
    );
$$;

create or replace function public.accept_donation_request(target_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
  donation_owner uuid;
  donation_state public.donation_status;
  donation_published boolean;
  donation_pickup_deadline timestamptz;
  donation_expiry timestamptz;
  request_state public.request_status;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can accept a request.'
      using errcode = '42501';
  end if;

  select donation_id
    into target_donation_id
  from public.donation_requests
  where id = target_request_id;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  select donation.donor_id, donation.status, donation.is_published,
      donation.pickup_deadline, donation.expires_at
    into donation_owner, donation_state, donation_published,
      donation_pickup_deadline, donation_expiry
  from public.donations as donation
  where donation.id = target_donation_id
  for update;

  if not found or donation_owner <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  select status
    into request_state
  from public.donation_requests
  where id = target_request_id
    and donation_id = target_donation_id
  for update;

  if not found or request_state <> 'pending' then
    raise exception 'Only pending requests can be accepted.'
      using errcode = 'P0002';
  end if;

  if donation_state <> 'available'
    or not donation_published
    or donation_pickup_deadline <= now()
    or donation_expiry <= now()
  then
    raise exception 'This donation is no longer available for requests.'
      using errcode = 'P0002';
  end if;

  update public.donations
  set status = 'reserved'
  where id = target_donation_id
    and donor_id = auth.uid()
    and status = 'available';

  if not found then
    raise exception 'This donation has already been claimed.'
      using errcode = '40001';
  end if;

  update public.donation_requests
  set status = 'accepted',
      accepted_at = now()
  where id = target_request_id
    and status = 'pending';

  with rejected_requests as (
    update public.donation_requests
    set status = 'rejected',
        rejected_at = now()
    where donation_id = target_donation_id
      and id <> target_request_id
      and status = 'pending'
    returning id, donation_id
  )
  insert into public.donation_events (donation_id, actor_id, event_type, details)
  select
    rejected_requests.donation_id,
    auth.uid(),
    'request_rejected',
    jsonb_build_object(
      'request_id', rejected_requests.id,
      'reason', 'another_request_accepted'
    )
  from rejected_requests;

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'request_accepted',
    jsonb_build_object('request_id', target_request_id)
  );
end;
$$;

create or replace function public.reject_donation_request(target_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
  donation_owner uuid;
  request_state public.request_status;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can reject a request.'
      using errcode = '42501';
  end if;

  select donation_id
    into target_donation_id
  from public.donation_requests
  where id = target_request_id;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  perform 1
  from public.donations
  where id = target_donation_id
  for update;

  select donation.donor_id, request.status
    into donation_owner, request_state
  from public.donations as donation
  join public.donation_requests as request
    on request.donation_id = donation.id
  where request.id = target_request_id
    and request.donation_id = target_donation_id
  for update of request;

  if not found or donation_owner <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  if request_state <> 'pending' then
    raise exception 'Only pending requests can be rejected.'
      using errcode = 'P0002';
  end if;

  update public.donation_requests
  set status = 'rejected',
      rejected_at = now()
  where id = target_request_id
    and status = 'pending';

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'request_rejected',
    jsonb_build_object('request_id', target_request_id)
  );
end;
$$;

create or replace function public.withdraw_donation_request(
  target_request_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
  request_owner uuid;
  request_state public.request_status;
begin
  if auth.uid() is null or not public.has_role('receiver'::public.app_role) then
    raise exception 'Only a signed-in receiver can cancel a donation request.'
      using errcode = '42501';
  end if;

  select donation_id
    into target_donation_id
  from public.donation_requests
  where id = target_request_id
    and receiver_id = auth.uid();

  if not found then
    raise exception 'This request does not belong to your account.'
      using errcode = '42501';
  end if;

  perform 1
  from public.donations
  where id = target_donation_id
  for update;

  select receiver_id, status
    into request_owner, request_state
  from public.donation_requests
  where id = target_request_id
    and donation_id = target_donation_id
  for update;

  if not found or request_owner <> auth.uid() then
    raise exception 'This request does not belong to your account.'
      using errcode = '42501';
  end if;

  if request_state <> 'pending' then
    raise exception 'Only pending requests can be canceled.'
      using errcode = '22023';
  end if;

  update public.donation_requests
  set status = 'withdrawn',
      withdrawn_at = now()
  where id = target_request_id
    and status = 'pending';

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'request_withdrawn',
    jsonb_build_object('request_id', target_request_id)
  );
end;
$$;

create or replace function public.mark_donation_request_ready(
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
  request_state public.request_status;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can mark a request ready for pickup.'
      using errcode = '42501';
  end if;

  select donation_id
    into target_donation_id
  from public.donation_requests
  where id = target_request_id;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  select donor_id, status
    into donation_owner, donation_state
  from public.donations
  where id = target_donation_id
  for update;

  if not found or donation_owner <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  select status
    into request_state
  from public.donation_requests
  where id = target_request_id
    and donation_id = target_donation_id
  for update;

  if not found
    or request_state <> 'accepted'
    or donation_state <> 'reserved'
  then
    raise exception 'Only an accepted request can be marked ready for pickup.'
      using errcode = '22023';
  end if;

  update public.donation_requests
  set status = 'ready_for_pickup',
      ready_for_pickup_at = now()
  where id = target_request_id
    and status = 'accepted';

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'request_ready_for_pickup',
    jsonb_build_object('request_id', target_request_id)
  );
end;
$$;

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
  request_receiver uuid;
  request_state public.request_status;
  donor_confirmation timestamptz;
  receiver_confirmation timestamptz;
  confirmer_role text;
begin
  if auth.uid() is null then
    raise exception 'Sign in before confirming a pickup.'
      using errcode = '42501';
  end if;

  select donation_id
    into target_donation_id
  from public.donation_requests
  where id = target_request_id;

  if not found then
    raise exception 'This request is no longer available.'
      using errcode = 'P0002';
  end if;

  select donor_id, status
    into donation_owner, donation_state
  from public.donations
  where id = target_donation_id
  for update;

  if not found then
    raise exception 'This donation is no longer available.'
      using errcode = 'P0002';
  end if;

  select receiver_id, status, donor_confirmed_at, receiver_confirmed_at
    into request_receiver, request_state, donor_confirmation,
      receiver_confirmation
  from public.donation_requests
  where id = target_request_id
    and donation_id = target_donation_id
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

  select donor_confirmed_at, receiver_confirmed_at
    into donor_confirmation, receiver_confirmation
  from public.donation_requests
  where id = target_request_id;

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
    update public.donation_requests
    set status = 'completed',
        completed_at = now()
    where id = target_request_id
      and status = 'ready_for_pickup';

    update public.donations
    set status = 'completed'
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
      jsonb_build_object('request_id', target_request_id)
    );
  end if;
end;
$$;

revoke all on function public.accept_donation_request(uuid)
  from public, anon, authenticated;
revoke all on function public.reject_donation_request(uuid)
  from public, anon, authenticated;
revoke all on function public.withdraw_donation_request(uuid)
  from public, anon, authenticated;
revoke all on function public.mark_donation_request_ready(uuid)
  from public, anon, authenticated;
revoke all on function public.confirm_donation_pickup(uuid)
  from public, anon, authenticated;

grant execute on function public.accept_donation_request(uuid) to authenticated;
grant execute on function public.reject_donation_request(uuid) to authenticated;
grant execute on function public.withdraw_donation_request(uuid) to authenticated;
grant execute on function public.mark_donation_request_ready(uuid) to authenticated;
grant execute on function public.confirm_donation_pickup(uuid) to authenticated;
