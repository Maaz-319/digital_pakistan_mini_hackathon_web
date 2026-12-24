alter table public.donations
  add column if not exists storage_conditions text not null default '',
  add column if not exists allergens_declared boolean not null default false,
  add column if not exists food_safety_confirmed boolean not null default false,
  add column if not exists is_published boolean not null default true;

update public.donations
set status = 'expired',
    is_published = false
where status = 'available'
  and (pickup_deadline <= now() or expires_at <= now());

update public.donations as donation
set is_published = false
where donation.is_published
  and donation.status = 'available'
  and (
    donation.image_path is null
    or btrim(donation.storage_conditions) = ''
    or not donation.allergens_declared
    or not donation.food_safety_confirmed
    or not exists (
      select 1
      from public.donation_private_details as details
      where details.donation_id = donation.id
    )
  );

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
    and (new.pickup_deadline <= now() or new.expires_at <= now())
  then
    raise exception 'An available donation must have a future pickup deadline and expiry.'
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

alter table public.donations
  drop constraint if exists donations_storage_conditions_length;

alter table public.donations
  add constraint donations_storage_conditions_length
  check (char_length(storage_conditions) <= 500);

grant insert (storage_conditions, allergens_declared, food_safety_confirmed, is_published)
  on table public.donations to authenticated;
grant update (storage_conditions, allergens_declared, food_safety_confirmed)
  on table public.donations to authenticated;

drop policy if exists "Available donations are publicly discoverable"
  on public.donations;
create policy "Available donations are publicly discoverable"
  on public.donations for select to anon, authenticated
  using (
    (
      status = 'available'
      and is_published
      and pickup_deadline > now()
      and expires_at > now()
    )
    or donor_id = auth.uid()
    or public.has_role('admin')
    or public.can_access_private_donation(id)
  );

drop policy if exists "Donors create their own donations"
  on public.donations;
create policy "Donors create their own donations"
  on public.donations for insert to authenticated
  with check (
    donor_id = auth.uid()
    and status = 'available'
    and not is_published
    and public.has_role('donor')
  );

drop policy if exists "Donors edit their own donation details"
  on public.donations;
create policy "Donors edit their own donation details"
  on public.donations for update to authenticated
  using (
    donor_id = auth.uid()
    and status = 'available'
    and not is_published
    and public.has_role('donor')
  )
  with check (
    donor_id = auth.uid()
    and status = 'available'
    and not is_published
    and public.has_role('donor')
  );

drop policy if exists "Receivers create their own requests for available donations"
  on public.donation_requests;
create policy "Receivers create their own requests for available donations"
  on public.donation_requests for insert to authenticated
  with check (
    receiver_id = auth.uid()
    and status = 'pending'
    and public.has_role('receiver')
    and exists (
      select 1
      from public.donations as donation
      where donation.id = donation_id
        and donation.status = 'available'
        and donation.is_published
        and donation.pickup_deadline > now()
        and donation.expires_at > now()
    )
  );

create or replace function public.validate_donation_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  donation_quantity numeric(12, 2);
  donation_state public.donation_status;
  donation_published boolean;
  donation_deadline timestamptz;
  donation_expiry timestamptz;
begin
  select quantity, status, is_published, pickup_deadline, expires_at
    into donation_quantity, donation_state, donation_published,
      donation_deadline, donation_expiry
  from public.donations
  where id = new.donation_id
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

  if new.requested_quantity > donation_quantity then
    raise exception 'Requested quantity exceeds the available amount.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function public.publish_donation(target_donation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  donation_row public.donations%rowtype;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can publish a donation.'
      using errcode = '42501';
  end if;

  select *
    into donation_row
  from public.donations
  where id = target_donation_id
  for update;

  if not found or donation_row.donor_id <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  if donation_row.status <> 'available' then
    raise exception 'Only an available draft can be published.'
      using errcode = '22023';
  end if;

  if donation_row.is_published then
    return;
  end if;

  if donation_row.prepared_at > now()
    or donation_row.expires_at <= now()
    or donation_row.pickup_deadline <= now()
    or donation_row.pickup_deadline > donation_row.expires_at
  then
    raise exception 'Preparation, expiry, and pickup times are not valid.'
      using errcode = '22023';
  end if;

  if char_length(btrim(donation_row.storage_conditions)) not between 3 and 500
    or not donation_row.allergens_declared
    or not donation_row.food_safety_confirmed
  then
    raise exception 'Complete the storage, allergen, and food-safety declarations before publishing.'
      using errcode = '22023';
  end if;

  if donation_row.image_path is null
    or donation_row.image_path !~ (
      '^' || donation_row.donor_id::text || '/' || donation_row.id::text
      || '/[0-9a-f-]{36}[.](jpg|png|webp)$'
    )
    or not exists (
      select 1
      from storage.objects
      where bucket_id = 'donation-images'
        and name = donation_row.image_path
    )
  then
    raise exception 'Upload a valid food image before publishing.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.donation_private_details
    where donation_id = donation_row.id
  ) then
    raise exception 'Add a private pickup address before publishing.'
      using errcode = '22023';
  end if;

  update public.donations
  set is_published = true
  where id = donation_row.id
    and donor_id = auth.uid()
    and status = 'available'
    and not is_published;
end;
$$;

create or replace function public.prepare_donation_edit(target_donation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  donation_row public.donations%rowtype;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can edit a donation.'
      using errcode = '42501';
  end if;

  select *
    into donation_row
  from public.donations
  where id = target_donation_id
  for update;

  if not found or donation_row.donor_id <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  if donation_row.status <> 'available' then
    raise exception 'Only available donations can be edited.'
      using errcode = '22023';
  end if;

  if not donation_row.is_published then
    return;
  end if;

  if donation_row.pickup_deadline <= now()
    or donation_row.expires_at <= now()
  then
    raise exception 'Expired donations cannot be edited or republished.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.donation_requests
    where donation_id = donation_row.id
      and status in ('pending', 'accepted')
  ) then
    raise exception 'Resolve open requests before editing this donation.'
      using errcode = '22023';
  end if;

  update public.donations
  set is_published = false
  where id = donation_row.id
    and donor_id = auth.uid()
    and is_published;
end;
$$;

create or replace function public.cancel_donation(target_donation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  donation_row public.donations%rowtype;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can remove a donation.'
      using errcode = '42501';
  end if;

  select *
    into donation_row
  from public.donations
  where id = target_donation_id
  for update;

  if not found or donation_row.donor_id <> auth.uid() then
    raise exception 'This donation does not belong to your account.'
      using errcode = '42501';
  end if;

  if donation_row.status <> 'available' then
    raise exception 'Only available donations can be removed.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.donation_requests
    where donation_id = donation_row.id
      and status in ('pending', 'accepted')
  ) then
    raise exception 'Resolve open requests before removing this donation.'
      using errcode = '22023';
  end if;

  update public.donations
  set status = 'cancelled',
      is_published = false
  where id = donation_row.id
    and donor_id = auth.uid()
    and status = 'available';

  insert into public.donation_events (donation_id, actor_id, event_type)
  values (donation_row.id, auth.uid(), 'donation_cancelled');
end;
$$;

create or replace function public.accept_donation_request(target_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
  target_receiver_id uuid;
begin
  if auth.uid() is null or not public.has_role('donor'::public.app_role) then
    raise exception 'Only a signed-in donor can accept a request.'
      using errcode = '42501';
  end if;

  select donation.id, request.receiver_id
    into target_donation_id, target_receiver_id
  from public.donations as donation
  join public.donation_requests as request
    on request.donation_id = donation.id
  where request.id = target_request_id
    and request.status = 'pending'
    and donation.donor_id = auth.uid()
    and donation.status = 'available'
    and donation.is_published
    and donation.pickup_deadline > now()
    and donation.expires_at > now()
  for update of donation, request;

  if not found then
    raise exception 'This request is no longer available to accept.'
      using errcode = 'P0002';
  end if;

  update public.donations
  set status = 'reserved'
  where id = target_donation_id
    and donor_id = auth.uid()
    and status = 'available'
    and is_published;

  if not found then
    raise exception 'This donation has already been claimed.'
      using errcode = '40001';
  end if;

  update public.donation_requests
  set status = case
        when id = target_request_id then 'accepted'::public.request_status
        else 'rejected'::public.request_status
      end
  where donation_id = target_donation_id
    and status = 'pending';

  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    target_donation_id,
    auth.uid(),
    'request_accepted',
    jsonb_build_object(
      'request_id', target_request_id,
      'receiver_id', target_receiver_id
    )
  );
end;
$$;

drop policy if exists "Public can read images for available donations"
  on storage.objects;
create policy "Public can read images for available donations"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'donation-images'
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and (
          (
            donation.status = 'available'
            and donation.is_published
            and donation.pickup_deadline > now()
            and donation.expires_at > now()
          )
          or public.can_access_private_donation(donation.id)
        )
    )
  );

revoke all on function public.publish_donation(uuid) from public, anon, authenticated;
revoke all on function public.prepare_donation_edit(uuid) from public, anon, authenticated;
revoke all on function public.cancel_donation(uuid) from public, anon, authenticated;
grant execute on function public.publish_donation(uuid) to authenticated;
grant execute on function public.prepare_donation_edit(uuid) to authenticated;
grant execute on function public.cancel_donation(uuid) to authenticated;
