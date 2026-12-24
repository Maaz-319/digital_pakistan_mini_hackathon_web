-- CivicFix-Pakistan: database + backend. Run once in Supabase > SQL Editor.
create table tickets (
  id bigint generated always as identity primary key,
  category text not null check (category in ('garbage','road','light','water','other')),
  ward int not null check (ward between 1 and 500),
  block text not null, block_key text not null,
  description text not null, photo text not null,
  status text not null default 'open' check (status in ('open','pending','closed')),
  report_count int not null default 1, upvotes int not null default 0,
  priority int generated always as (upvotes + report_count * 2) stored,
  volunteers int not null default 0, drive_at text, drive_place text,
  claimed int not null default 0, confirms int not null default 0, rejects int not null default 0,
  created_at timestamptz not null default now(), closed_at timestamptz
);
create table reports (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references tickets on delete cascade,
  description text not null, photo text not null, device text not null,
  created_at timestamptz not null default now()
);
create table actions (
  ticket_id bigint references tickets on delete cascade, device text, kind text,
  primary key (ticket_id, device, kind)
);
create table proofs (
  ticket_id bigint references tickets on delete cascade, round int, device text,
  fixed boolean not null, photo text not null, created_at timestamptz default now(),
  primary key (ticket_id, round, device)
);
create table settings (admin_pin text not null);
insert into settings values ('CHANGE-ME');

-- Security: the public can only read tickets. All changes go through the functions below.
alter table tickets enable row level security;
alter table reports enable row level security;
alter table actions enable row level security;
alter table proofs enable row level security;
alter table settings enable row level security;
create policy "public read" on tickets for select using (true);
grant select on tickets to anon;

create function check_input(p_photo text, p_device text) returns void language plpgsql as $$
begin
  if p_photo is null or p_photo not like 'data:image/jpeg;base64,%' or length(p_photo) > 400000
    then raise exception 'Please attach a valid photo'; end if;
  if p_device is null or length(p_device) < 8 then raise exception 'Invalid device'; end if;
end $$;

-- Smart auto-clustering: same category + ward + block joins the existing open ticket
create function submit_report(p_category text, p_ward int, p_block text, p_description text, p_photo text, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare k text; t bigint; merged boolean := true;
begin
  perform check_input(p_photo, p_device);
  k := regexp_replace(lower(coalesce(p_block,'')), 'block|بلاک|[[:space:][:punct:]]', '', 'g');
  if k = '' or length(p_block) > 60 then raise exception 'Enter a block or street, e.g. Block C'; end if;
  if length(trim(coalesce(p_description,''))) not between 5 and 500
    then raise exception 'Description must be 5 to 500 characters'; end if;
  perform pg_advisory_xact_lock(hashtext(p_category || p_ward || k));
  select id into t from tickets
    where category = p_category and ward = p_ward and block_key = k and status <> 'closed' limit 1;
  if t is null then
    merged := false;
    insert into tickets (category, ward, block, block_key, description, photo)
      values (p_category, p_ward, trim(p_block), k, trim(p_description), p_photo) returning id into t;
  else
    update tickets set report_count = report_count + 1 where id = t;
  end if;
  insert into reports (ticket_id, description, photo, device) values (t, trim(p_description), p_photo, p_device);
  return json_build_object('id', t, 'merged', merged);
end $$;

create function upvote(p_ticket bigint, p_device text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into actions values (p_ticket, p_device, 'up') on conflict do nothing;
  if not found then raise exception 'You already upvoted this'; end if;
  update tickets set upvotes = upvotes + 1 where id = p_ticket;
end $$;

create function join_drive(p_ticket bigint, p_device text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from tickets where id = p_ticket and drive_at is not null and status = 'open')
    then raise exception 'No active drive'; end if;
  insert into actions values (p_ticket, p_device, 'join') on conflict do nothing;
  if not found then raise exception 'You already joined'; end if;
  update tickets set volunteers = volunteers + 1 where id = p_ticket;
end $$;

create function organize_drive(p_ticket bigint, p_when text, p_place text, p_device text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(p_when,''))) not between 2 and 60 or length(trim(coalesce(p_place,''))) not between 2 and 100
    then raise exception 'Enter a time and a meeting place'; end if;
  update tickets set drive_at = trim(p_when), drive_place = trim(p_place)
    where id = p_ticket and status = 'open' and drive_at is null and category in ('garbage','other');
  if not found then raise exception 'A drive cannot be started for this ticket'; end if;
  perform join_drive(p_ticket, p_device);
end $$;

-- Admin can only CLAIM a fix; citizens close it
create function mark_resolved(p_ticket bigint, p_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from settings where admin_pin = p_pin and admin_pin <> 'CHANGE-ME')
    then raise exception 'Wrong staff PIN'; end if;
  update tickets set status = 'pending', claimed = claimed + 1, confirms = 0, rejects = 0
    where id = p_ticket and status = 'open';
  if not found then raise exception 'Ticket is not open'; end if;
end $$;

-- Proof-of-fix: 2 confirmations close the ticket, 2 rejections reopen it
create function verify_fix(p_ticket bigint, p_fixed boolean, p_photo text, p_device text) returns void
language plpgsql security definer set search_path = public as $$
declare r tickets;
begin
  perform check_input(p_photo, p_device);
  select * into r from tickets where id = p_ticket and status = 'pending' for update;
  if not found then raise exception 'Ticket is not waiting for verification'; end if;
  insert into proofs values (p_ticket, r.claimed, p_device, p_fixed, p_photo) on conflict do nothing;
  if not found then raise exception 'You already verified this'; end if;
  if p_fixed then r.confirms := r.confirms + 1; else r.rejects := r.rejects + 1; end if;
  update tickets set confirms = r.confirms, rejects = r.rejects,
    status = case when r.confirms >= 2 then 'closed' when r.rejects >= 2 then 'open' else 'pending' end,
    closed_at = case when r.confirms >= 2 then now() end
  where id = p_ticket;
end $$;

create function get_photos(p_ticket bigint) returns table (kind text, photo text)
language sql security definer set search_path = public as $$
  select 'report', t.photo from tickets t where t.id = p_ticket
  union all
  (select case when p.fixed then 'fixed' else 'notfixed' end, p.photo from proofs p
   where p.ticket_id = p_ticket order by p.created_at desc limit 4)
$$;

create function scorecard() returns table (ward int, total bigint, closed bigint, avg_hours numeric, verified_pct numeric)
language sql security definer set search_path = public as $$
  select ward, count(*), count(*) filter (where status = 'closed'),
    round((avg(extract(epoch from closed_at - created_at)) / 3600)::numeric, 1),
    round(100.0 * count(*) filter (where status = 'closed') / nullif(sum(claimed), 0))
  from tickets group by ward order by ward
$$;

grant execute on all functions in schema public to anon;
