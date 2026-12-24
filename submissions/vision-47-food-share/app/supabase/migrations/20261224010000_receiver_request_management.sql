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
  pending_quantity numeric(12, 2);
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

  select coalesce(sum(requested_quantity), 0)
    into pending_quantity
  from public.donation_requests
  where donation_id = new.donation_id
    and status = 'pending';

  if new.requested_quantity + pending_quantity > donation_quantity then
    raise exception 'Requested quantity exceeds the remaining available amount.'
      using errcode = '22023';
  end if;

  return new;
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

  select status
    into request_state
  from public.donation_requests
  where id = target_request_id
    and receiver_id = auth.uid()
  for update;

  if not found or request_state <> 'pending' then
    raise exception 'Only pending requests can be canceled.'
      using errcode = '22023';
  end if;

  update public.donation_requests
  set status = 'withdrawn'
  where id = target_request_id
    and receiver_id = auth.uid()
    and status = 'pending';
end;
$$;

revoke all on function public.withdraw_donation_request(uuid)
  from public, anon, authenticated;
grant execute on function public.withdraw_donation_request(uuid)
  to authenticated;
