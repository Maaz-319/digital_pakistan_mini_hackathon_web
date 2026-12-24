alter table public.donation_private_details
  add column if not exists pickup_latitude double precision,
  add column if not exists pickup_longitude double precision;

update public.donation_private_details as details
set
  pickup_latitude = donation.latitude,
  pickup_longitude = donation.longitude
from public.donations as donation
where donation.id = details.donation_id
  and details.pickup_latitude is null
  and details.pickup_longitude is null
  and donation.latitude between -90 and 90
  and donation.longitude between -180 and 180;

update public.donations
set
  latitude = round(latitude::numeric, 1)::double precision,
  longitude = round(longitude::numeric, 1)::double precision
where latitude is not null
  and longitude is not null;

create or replace function public.coarsen_public_donation_coordinates()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.latitude is not null and new.longitude is not null then
    new.latitude := round(new.latitude::numeric, 1)::double precision;
    new.longitude := round(new.longitude::numeric, 1)::double precision;
  end if;
  return new;
end;
$$;

drop trigger if exists donations_coarsen_public_coordinates
  on public.donations;
create trigger donations_coarsen_public_coordinates
  before insert or update of latitude, longitude
  on public.donations
  for each row
  execute function public.coarsen_public_donation_coordinates();

grant execute on function public.coarsen_public_donation_coordinates()
  to authenticated;

alter table public.donation_private_details
  drop constraint if exists donation_private_details_pickup_coordinates_check;

alter table public.donation_private_details
  add constraint donation_private_details_pickup_coordinates_check
  check (
    (pickup_latitude is null and pickup_longitude is null)
    or (
      pickup_latitude is not null
      and pickup_longitude is not null
      and pickup_latitude between -90 and 90
      and pickup_longitude between -180 and 180
    )
  );

grant insert (pickup_latitude, pickup_longitude)
  on table public.donation_private_details to authenticated;
grant update (pickup_latitude, pickup_longitude)
  on table public.donation_private_details to authenticated;

comment on column public.donation_private_details.pickup_latitude is
  'Exact pickup latitude; access is limited by the private-pickup RLS policy.';
comment on column public.donation_private_details.pickup_longitude is
  'Exact pickup longitude; access is limited by the private-pickup RLS policy.';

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
      from public.donation_requests as request
      where request.donation_id = target_donation_id
        and request.receiver_id = auth.uid()
        and request.status in (
          'accepted',
          'ready_for_pickup',
          'completed'
        )
    );
$$;
