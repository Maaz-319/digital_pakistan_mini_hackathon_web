do $$
begin
  create type public.app_role as enum ('donor', 'receiver', 'admin');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.donation_status as enum (
    'available',
    'reserved',
    'completed',
    'expired',
    'cancelled'
  );
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.request_status as enum (
    'pending',
    'accepted',
    'rejected',
    'withdrawn',
    'completed',
    'missed'
  );
exception
  when duplicate_object then null;
end
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  phone_number text not null check (char_length(btrim(phone_number)) between 7 and 24),
  city text not null check (char_length(btrim(city)) between 2 and 80),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references auth.users (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null check (
    category in ('prepared_meals', 'fresh_produce', 'bakery', 'pantry_staples', 'other')
  ),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit text not null check (char_length(btrim(unit)) between 1 and 32),
  prepared_at timestamptz not null,
  expires_at timestamptz not null,
  pickup_deadline timestamptz not null,
  allergens text[] not null default '{}'
    check (array_position(allergens, null) is null),
  pickup_area text not null check (char_length(btrim(pickup_area)) between 2 and 160),
  latitude double precision,
  longitude double precision,
  image_path text,
  status public.donation_status not null default 'available',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (prepared_at <= expires_at),
  check (pickup_deadline <= expires_at),
  check (pickup_deadline > created_at),
  check ((latitude is null) = (longitude is null)),
  check (latitude is null or latitude between -90 and 90),
  check (longitude is null or longitude between -180 and 180)
);

create table public.donation_requests (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations (id) on delete restrict,
  receiver_id uuid not null references auth.users (id) on delete restrict,
  requested_quantity numeric(12, 2) not null check (requested_quantity > 0),
  message text not null default '' check (char_length(message) <= 1000),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index donation_requests_one_accepted_per_donation
  on public.donation_requests (donation_id)
  where status = 'accepted';

create index donations_available_by_deadline
  on public.donations (pickup_deadline)
  where status = 'available';

create index donations_by_donor_created
  on public.donations (donor_id, created_at desc);

create index donation_requests_by_receiver_created
  on public.donation_requests (receiver_id, created_at desc);

create index donation_requests_by_donation_status
  on public.donation_requests (donation_id, status);

create table public.donation_private_details (
  donation_id uuid primary key references public.donations (id) on delete cascade,
  pickup_address text not null check (char_length(btrim(pickup_address)) between 5 and 500),
  pickup_instructions text not null default ''
    check (char_length(pickup_instructions) <= 1000),
  updated_at timestamptz not null default now()
);

create table public.donation_events (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations (id) on delete restrict,
  actor_id uuid references auth.users (id) on delete set null,
  event_type text not null check (
    event_type in (
      'donation_created',
      'request_submitted',
      'request_accepted',
      'request_rejected',
      'donation_cancelled',
      'pickup_confirmed',
      'pickup_missed'
    )
  ),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index donation_events_by_donation_created
  on public.donation_events (donation_id, created_at desc);

create table public.pickup_confirmations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.donation_requests (id) on delete restrict,
  code_hash text not null,
  code_expires_at timestamptz not null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(btrim(action)) between 1 and 120),
  target_type text not null check (char_length(btrim(target_type)) between 1 and 80),
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.validate_donation_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'available' and new.pickup_deadline <= now() then
    raise exception 'An available donation must have a future pickup deadline.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger donations_validate_schedule
  before insert or update on public.donations
  for each row execute function public.validate_donation_schedule();

create or replace function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = required_role
  );
$$;

create or replace function public.is_donation_owner(target_donation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.donations
    where id = target_donation_id
      and (donor_id = auth.uid() or public.has_role('admin'))
  );
$$;

create or replace function public.can_access_private_donation(target_donation_id uuid)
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
        and status = 'accepted'
    );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'requested_role';
  profile_name text := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');
  profile_phone text := nullif(btrim(new.raw_user_meta_data ->> 'phone_number'), '');
  profile_city text := nullif(btrim(new.raw_user_meta_data ->> 'city'), '');
begin
  if requested_role is null or requested_role not in ('donor', 'receiver') then
    raise exception 'Choose a supported public account role.';
  end if;

  if profile_name is null or char_length(profile_name) not between 2 and 100 then
    raise exception 'Enter a valid full name.';
  end if;

  if profile_phone is null or char_length(profile_phone) not between 7 and 24 then
    raise exception 'Enter a valid phone number.';
  end if;

  if profile_city is null or char_length(profile_city) not between 2 and 80 then
    raise exception 'Enter a valid city.';
  end if;

  insert into public.profiles (id, full_name, phone_number, city)
  values (new.id, profile_name, profile_phone, profile_city);

  insert into public.user_roles (user_id, role)
  values (new.id, requested_role::public.app_role);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function public.record_donation_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.donation_events (donation_id, actor_id, event_type)
  values (new.id, new.donor_id, 'donation_created');
  return new;
end;
$$;

create trigger on_donation_created
  after insert on public.donations
  for each row execute function public.record_donation_created();

create or replace function public.record_donation_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.donation_events (donation_id, actor_id, event_type, details)
  values (
    new.donation_id,
    new.receiver_id,
    'request_submitted',
    jsonb_build_object('request_id', new.id)
  );
  return new;
end;
$$;

create trigger on_donation_request_created
  after insert on public.donation_requests
  for each row execute function public.record_donation_request();

create or replace function public.validate_donation_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  donation_quantity numeric(12, 2);
  donation_state public.donation_status;
  donation_deadline timestamptz;
begin
  select quantity, status, pickup_deadline
    into donation_quantity, donation_state, donation_deadline
  from public.donations
  where id = new.donation_id
  for update;

  if not found
    or donation_state <> 'available'
    or donation_deadline <= now()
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

create trigger before_donation_request_insert
  before insert on public.donation_requests
  for each row execute function public.validate_donation_request();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger donations_set_updated_at
  before update on public.donations
  for each row execute function public.set_updated_at();

create trigger donation_requests_set_updated_at
  before update on public.donation_requests
  for each row execute function public.set_updated_at();

create trigger private_details_set_updated_at
  before update on public.donation_private_details
  for each row execute function public.set_updated_at();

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
  if auth.uid() is null or not public.has_role('donor') then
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
    and donation.pickup_deadline > now()
  for update of donation, request;

  if not found then
    raise exception 'This request is no longer available to accept.'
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

create or replace function public.reject_donation_request(target_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_donation_id uuid;
begin
  if auth.uid() is null or not public.has_role('donor') then
    raise exception 'Only a signed-in donor can reject a request.'
      using errcode = '42501';
  end if;

  select donation.id
    into target_donation_id
  from public.donations as donation
  join public.donation_requests as request
    on request.donation_id = donation.id
  where request.id = target_request_id
    and request.status = 'pending'
    and donation.donor_id = auth.uid()
  for update of donation, request;

  if not found then
    raise exception 'This request is no longer available to reject.'
      using errcode = 'P0002';
  end if;

  update public.donation_requests
  set status = 'rejected'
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

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.donations enable row level security;
alter table public.donation_requests enable row level security;
alter table public.donation_private_details enable row level security;
alter table public.donation_events enable row level security;
alter table public.pickup_confirmations enable row level security;
alter table public.admin_audit_log enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.user_roles from anon, authenticated;
revoke all on table public.donations from anon, authenticated;
revoke all on table public.donation_requests from anon, authenticated;
revoke all on table public.donation_private_details from anon, authenticated;
revoke all on table public.donation_events from anon, authenticated;
revoke all on table public.pickup_confirmations from anon, authenticated;
revoke all on table public.admin_audit_log from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (full_name, phone_number, city, preferred_language)
  on table public.profiles to authenticated;

grant select on table public.user_roles to authenticated;

grant select on table public.donations to anon, authenticated;
grant insert (donor_id, title, description, category, quantity, unit, prepared_at,
  expires_at, pickup_deadline, allergens, pickup_area, latitude, longitude, image_path)
  on table public.donations to authenticated;
grant update (title, description, category, quantity, unit, prepared_at, expires_at,
  pickup_deadline, allergens, pickup_area, latitude, longitude, image_path)
  on table public.donations to authenticated;

grant select on table public.donation_requests to authenticated;
grant insert (donation_id, receiver_id, requested_quantity, message)
  on table public.donation_requests to authenticated;

grant select on table public.donation_private_details to authenticated;
grant insert (donation_id, pickup_address, pickup_instructions)
  on table public.donation_private_details to authenticated;
grant update (donation_id, pickup_address, pickup_instructions)
  on table public.donation_private_details to authenticated;

grant select on table public.donation_events to authenticated;
grant select (request_id, code_expires_at, confirmed_at, created_at)
  on table public.pickup_confirmations to authenticated;
grant select on table public.admin_audit_log to authenticated;

create policy "Profiles are visible to their owner and admins"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role('admin'));

create policy "Users update only their own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Users read their own roles"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));

create policy "Available donations are publicly discoverable"
  on public.donations for select to anon, authenticated
  using (
    (status = 'available' and pickup_deadline > now())
    or donor_id = auth.uid()
    or public.has_role('admin')
    or public.can_access_private_donation(id)
  );

create policy "Donors create their own donations"
  on public.donations for insert to authenticated
  with check (
    donor_id = auth.uid()
    and status = 'available'
    and public.has_role('donor')
  );

create policy "Donors edit their own donation details"
  on public.donations for update to authenticated
  using (donor_id = auth.uid() and public.has_role('donor'))
  with check (donor_id = auth.uid() and public.has_role('donor'));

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
        and donation.pickup_deadline > now()
    )
  );

create policy "Request participants and admins can read requests"
  on public.donation_requests for select to authenticated
  using (
    receiver_id = auth.uid()
    or public.is_donation_owner(donation_id)
    or public.has_role('admin')
  );

create policy "Participants read private pickup details"
  on public.donation_private_details for select to authenticated
  using (public.can_access_private_donation(donation_id));

create policy "Donors create private details for their donations"
  on public.donation_private_details for insert to authenticated
  with check (
    public.has_role('donor')
    and exists (
      select 1
      from public.donations as donation
      where donation.id = donation_id
        and donation.donor_id = auth.uid()
    )
  );

create policy "Donors update private details for their donations"
  on public.donation_private_details for update to authenticated
  using (
    public.has_role('donor')
    and exists (
      select 1
      from public.donations as donation
      where donation.id = donation_id
        and donation.donor_id = auth.uid()
    )
  )
  with check (
    public.has_role('donor')
    and exists (
      select 1
      from public.donations as donation
      where donation.id = donation_id
        and donation.donor_id = auth.uid()
    )
  );

create policy "Donation participants and admins read event history"
  on public.donation_events for select to authenticated
  using (public.can_access_private_donation(donation_id) or public.has_role('admin'));

create policy "Pickup participants read confirmation status"
  on public.pickup_confirmations for select to authenticated
  using (
    exists (
      select 1
      from public.donation_requests as request
      where request.id = request_id
        and (
          request.receiver_id = auth.uid()
          or public.is_donation_owner(request.donation_id)
          or public.has_role('admin')
        )
    )
  );

create policy "Only admins read the audit log"
  on public.admin_audit_log for select to authenticated
  using (public.has_role('admin'));

revoke all on function public.has_role(public.app_role) from public;
revoke all on function public.is_donation_owner(uuid) from public;
revoke all on function public.can_access_private_donation(uuid) from public;
revoke all on function public.handle_new_auth_user() from public;
revoke all on function public.record_donation_created() from public;
revoke all on function public.record_donation_request() from public;
revoke all on function public.set_updated_at() from public;
revoke all on function public.validate_donation_schedule() from public;
revoke all on function public.validate_donation_request() from public;
revoke all on function public.accept_donation_request(uuid) from public;
revoke all on function public.reject_donation_request(uuid) from public;

grant execute on function public.has_role(public.app_role) to anon, authenticated;
grant execute on function public.is_donation_owner(uuid) to anon, authenticated;
grant execute on function public.can_access_private_donation(uuid) to anon, authenticated;
grant execute on function public.accept_donation_request(uuid) to authenticated;
grant execute on function public.reject_donation_request(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'donation-images',
  'donation-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read images for available donations"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'donation-images'
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and (
          (donation.status = 'available' and donation.pickup_deadline > now())
          or public.can_access_private_donation(donation.id)
        )
    )
  );

create policy "Donors upload images to their own donations"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'donation-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_role('donor')
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and donation.donor_id = auth.uid()
    )
  );

create policy "Donors update images for their own donations"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'donation-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and donation.donor_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'donation-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and donation.donor_id = auth.uid()
    )
  );

create policy "Donors delete images for their own donations"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'donation-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1
      from public.donations as donation
      where donation.id::text = (storage.foldername(name))[2]
        and donation.donor_id = auth.uid()
    )
  );
