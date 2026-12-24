alter type public.request_status
  add value if not exists 'ready_for_pickup' after 'accepted';

alter table public.donation_requests
  add column if not exists accepted_at timestamptz,
  add column if not exists rejected_at timestamptz,
  add column if not exists withdrawn_at timestamptz,
  add column if not exists ready_for_pickup_at timestamptz,
  add column if not exists donor_confirmed_at timestamptz,
  add column if not exists receiver_confirmed_at timestamptz,
  add column if not exists completed_at timestamptz;

update public.donation_requests
set accepted_at = coalesce(accepted_at, updated_at)
where status = 'accepted';

update public.donation_requests
set rejected_at = coalesce(rejected_at, updated_at)
where status = 'rejected';

update public.donation_requests
set withdrawn_at = coalesce(withdrawn_at, updated_at)
where status = 'withdrawn';

update public.donation_requests
set completed_at = coalesce(completed_at, updated_at)
where status = 'completed';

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
      'pickup_confirmed',
      'pickup_missed'
    )
  );
