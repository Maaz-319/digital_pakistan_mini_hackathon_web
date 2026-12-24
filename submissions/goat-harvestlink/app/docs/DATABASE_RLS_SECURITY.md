# Database RLS and Security

## 1. Authentication architecture

- Supabase Auth with email and password. Sessions are stored in cookies by `@supabase/ssr`.
- `proxy.ts` calls `supabase.auth.getClaims()` on each matched request, which verifies the token and refreshes it when needed. Refreshed cookies **and** the cache headers passed to `setAll` must be copied to the response, so a CDN cannot store one user's session for another.
- Server code reads identity from `getClaims()`. It never trusts `getSession()`, which returns unverified storage.
- Role and organization come from `public.profiles`, never from `user_metadata`, which users can edit themselves.

| Flow | Design |
|---|---|
| Registration | `signUp` with role, names, town, phone and locale as metadata. A trigger creates the organization (pending) and profile, and refuses any role outside the public four |
| Email confirmation | Link to `/auth/confirm?token_hash=…&type=email&next=…`, handled with `verifyOtp`. `next` must be a path on our own site |
| Sign in | `signInWithPassword`. Same message for a wrong email and a wrong password |
| Password recovery | `resetPasswordForEmail`, then `/auth/confirm` with `type=recovery`, then the update-password page |
| Sign out | `signOut`, clear state, go to the landing page |
| Administrator | Created only by the seed script or by the SQL in MANUAL_SETUP_GUIDE M7b, run by a project owner. There is no screen for it |

**Email limits.** Supabase's built-in sender allows about two messages per hour and delivers only to members of the Supabase organization. For the demonstration, switch off "Confirm email" in the demonstration project and rely on admin approval. Password recovery needs a custom SMTP provider. See MANUAL_SETUP_GUIDE M5.

## 2. Layers of defence

| Layer | Stops |
|---|---|
| Proxy | Signed-out visitors reaching signed-in pages (convenience only) |
| `requireRole()` in every action and protected page | Wrong role, with a friendly result |
| Zod | Malformed input |
| Column grants | Writing protected columns through the Data API |
| RLS | Reading or changing other organizations' rows |
| Database functions | Invalid state changes and race conditions |
| Constraints | Anything the layers above missed |

Each layer assumes the one above has failed. **The last four hold even if someone calls the Data API directly with a valid token.**

## 3. Permission matrix

R read, C create, U update, F through a database function, – no access. "Own" means the user's organization.

| Data | Admin | Agent | Buyer | Storage provider | Transport provider | Signed out |
|---|---|---|---|---|---|---|
| Towns, crops | R C U | R | R | R | R | R |
| Cost assumptions | R U | R | R | R | R | – |
| Organizations | R all, F approve or suspend | R approved, U own | R approved, U own | R approved, U own | R approved, U own | – |
| Profiles | R | R own org, U self | same | same | same | – |
| **Farmers, farms** | **–** | R C U own | – | – | – | – |
| Harvest lots | R | R own, F save | R available or matched | – | – | – |
| **Farmer link, minimum price** | **–** | R own, F save | – | – | – | – |
| Buyer requirements | R | R open or matched | R C U own | – | – | – |
| Matches, events | R | R own, F propose, farmer decision, counter, cancel, complete | R own, F propose, buyer decision, counter, cancel | – | – | – |
| **Estimate, consent, confirmed costs** | **–** | R own, F | – | – | – | – |
| Match feedback | R | R C own | R C own | – | – | – |
| Facilities, accepted crops | R | R active or used | – | R C U own | – | – |
| Storage allocations | R | R own, F request, release | – | R own, F approve, decline, release | – | – |
| Vehicles | R | R available | – | – | R C U own | – |
| Shipments, events, assignments | R | R own, F create, assign, unassign, advance, cancel | R own | – | R assigned to them, F decline, advance | – |
| Notifications | own | own | own | own | own | – |
| Audit log | R | – | – | – | – | – |

"C" and "U" need an approved organization, except for editing one's own profile and organization details. Only `facility crops` can be deleted by a user.

**Suspended organizations** keep read access to their own records and lose all writes and market visibility.

### Matrix to policy cross-check

| Matrix statement | Enforced by |
|---|---|
| Admin cannot read farmers, minimum prices, estimates | No admin branch in the policies on `farmers`, `farms`, `harvest_lot_private`, `match_private` |
| Buyer sees available lots only from approved organizations | `read own, market or matched lots` |
| Rival buyers cannot see each other's requirements or matches | No buyer branch in the requirement policy; party check on matches |
| Nobody writes matches, shipments or allocations directly | No insert or update grant and no policy |
| Nobody changes a role or approves themselves | No grant on `profiles.role` or `organizations.status` |
| Transporter loses access after unassignment | `transport_org_id` is cleared |
| Sample flag cannot be forged | `is_sample` is not in any user grant |

## 4. Function security pattern

Supabase advises against `SECURITY DEFINER` functions in an exposed schema. So each operation has two parts:

1. `private.name(...)`: `SECURITY DEFINER`, empty `search_path`, checks role, organization and state itself. The `private` schema is not exposed by the Data API.
2. `public.name(...)`: a one-line `SECURITY INVOKER` wrapper that the application calls with `supabase.rpc()`.

`private.confirm_match`, `notify_org`, `audit` and `log_match` have no wrapper and no grant, so they cannot be called by users.

Do not add `private` to "Exposed schemas" in the dashboard.

## 5. RLS conventions

- One policy per operation, always `to authenticated` (or `anon` for reference data).
- Wrap identity calls: `(select private.current_org_id())`. PostgreSQL then evaluates them once per statement.
- `UPDATE` needs a matching `SELECT` policy.
- Helper functions return null when the user is unapproved, so comparisons fail closed.
- Policies depend in one direction only: lots and requirements may look at matches, and matches look at nothing. This avoids recursive policies.
- Views, if ever added, need `with (security_invoker = true)`.

## 6. Secrets

| Value | Where | Exposure |
|---|---|---|
| Project URL | `.env.local`, VPS `.env` | Public by design |
| Publishable key `sb_publishable_…` | `.env.local`, VPS `.env` | Public by design; RLS protects data |
| Secret key `sb_secret_…` | `.env.local` of whoever runs the seed | **Never** on the VPS, in Git, chat or client code |
| Database password | Password manager, CLI prompt | Never in a file |
| SSH private key | `.ssh` folder on the laptop | Never copied, sent or pasted |
| Demo password | `.env.local`, team password manager | Shared with presenters only |

If a secret key leaks, create a new one and delete the old one in **Settings > API Keys** immediately. Then check the audit log.

## 7. Application security checklist

- [ ] Every action calls `requireRole` before reading input
- [ ] Every input parsed with Zod, unknown keys stripped
- [ ] `import "server-only"` in server modules
- [ ] No user-specific data in `'use cache'` functions
- [ ] Redirect targets validated as local paths
- [ ] No raw HTML rendering of user text
- [ ] Response headers set in `next.config.ts`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`, and a restrictive `Permissions-Policy`
- [ ] Errors shown to users contain no SQL or stack traces
- [ ] Logs contain ids, not names, phones or prices
- [ ] Supabase Security Advisor shows no errors

Next.js checks that the origin of a Server Action matches the host. Supabase rate-limits authentication. A general rate limiter is not in version 1 and is recorded as a known limitation.

## 8. Privacy

Farmers have not signed up, so we hold as little about them as possible: name, town, optional phone, optional notes. No national identity numbers, bank details or photos. Agents confirm that the farmer agreed to be registered. A farmer's details can be erased by replacing them with "Removed", while the sale record stays.

## 9. Known limitations

1. An agent could record a consent that the farmer did not give. The system stores who recorded it, when and how, but cannot prove the conversation. A later version can send the farmer an SMS confirmation.
2. Buyers see each lot's town. In a small town that may hint at who the farmer is.
3. An agent can enter wrong confirmed costs. Buyers and administrators do not see them, so there is no second check yet.

## Appendix A: helper functions and triggers

```sql
-- Identity helpers. SECURITY DEFINER so policies can read profiles without
-- recursion. They live in "private", which the Data API never exposes.
create function private.current_org_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.organization_id from public.profiles p where p.id = (select auth.uid())
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = (select auth.uid()) and p.role = 'admin')
$$;

-- The caller's organization id, only if the caller has this role and the
-- organization is approved. Null otherwise, which makes comparisons fail closed.
create function private.approved_org(p_role public.user_role) returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.profiles p
  join public.organizations o on o.id = p.organization_id
  where p.id = (select auth.uid()) and p.role = p_role
    and o.kind = p_role and o.status = 'approved'
$$;

create function private.is_approved_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    join public.organizations o on o.id = p.organization_id
    where p.id = (select auth.uid()) and o.status = 'approved')
$$;

create function private.is_org_approved(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizations o where o.id = p_org and o.status = 'approved')
$$;

-- "Today" for deadlines is the Pakistani calendar day, not the server's.
create function private.today_pk() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Karachi')::date
$$;

-- Business errors carry a stable code that the app translates.
create function private.fail(p_code text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', p_code using errcode = 'P0001';
end $$;

create function private.require_org(p_role public.user_role) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.approved_org(p_role);
begin
  if v is null then perform private.fail('FORBIDDEN'); end if;
  return v;
end $$;

create function private.notify_org(p_org uuid, p_code text, p_params jsonb, p_href text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, code, params, href)
  select p.id, p_code, coalesce(p_params, '{}'::jsonb), p_href
  from public.profiles p where p.organization_id = p_org
$$;

create function private.audit(p_action text, p_entity text, p_id uuid, p_details jsonb default '{}') returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values ((select auth.uid()), p_action, p_entity, p_id, coalesce(p_details, '{}'::jsonb))
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['matching_assumptions','organizations','profiles','farmers','farms',
    'harvest_lots','buyer_requirements','storage_facilities','matches','storage_allocations',
    'vehicles','shipments'] loop
    execute format('create trigger touch_updated_at before update on public.%I
      for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;

-- Sign-up: one organization per new account, always pending, never admin.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := new.raw_user_meta_data ->> 'role';
  v_locale text := coalesce(new.raw_user_meta_data ->> 'locale', 'en');
  v_name text := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_org uuid;
begin
  if v_role is null or v_role not in ('agent','buyer','storage_provider','transport_provider') then
    raise exception 'INVALID_ROLE' using errcode = 'P0001';
  end if;
  if v_locale not in ('en','ur','ur-Latn') then v_locale := 'en'; end if;
  insert into public.organizations (name, kind, location_code, contact_phone)
  values (coalesce(nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''), v_name),
          v_role::public.user_role,
          nullif(new.raw_user_meta_data ->> 'location_code', ''),
          nullif(new.raw_user_meta_data ->> 'phone', ''))
  returning id into v_org;
  insert into public.profiles (id, organization_id, role, full_name, phone, preferred_locale)
  values (new.id, v_org, v_role::public.user_role, v_name,
          nullif(new.raw_user_meta_data ->> 'phone', ''), v_locale::public.app_locale);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Buyers cannot change what was agreed while conversations are live.
create function private.guard_requirement_edit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.crop_code, new.min_grade, new.delivery_location_code, new.delivery_mode)
     is distinct from (old.crop_code, old.min_grade, old.delivery_location_code, old.delivery_mode)
     and exists (select 1 from public.matches m
                 where m.requirement_id = old.id and m.status in ('proposed','confirmed')) then
    perform private.fail('REQUIREMENT_LOCKED');
  end if;
  return new;
end $$;
create trigger guard_requirement_edit before update on public.buyer_requirements
  for each row execute function private.guard_requirement_edit();

-- A vehicle with upcoming work cannot be switched off or shrunk under its load.
create function private.guard_vehicle_edit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status = 'unavailable' and old.status = 'available' or new.capacity_kg < old.capacity_kg)
     and exists (select 1 from public.shipment_assignments a
                 join public.shipments s on s.id = a.shipment_id
                 where a.vehicle_id = old.id and a.is_active
                   and s.status in ('assigned','in_transit')
                   and (new.status = 'unavailable' or s.quantity_kg > new.capacity_kg)) then
    perform private.fail('VEHICLE_HAS_ACTIVE_SHIPMENT');
  end if;
  return new;
end $$;
create trigger guard_vehicle_edit before update on public.vehicles
  for each row execute function private.guard_vehicle_edit();
```

## Appendix B: policies

```sql
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Reference data
create policy "locations are public" on public.locations for select to anon, authenticated using (true);
create policy "admin inserts locations" on public.locations for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates locations" on public.locations for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "crops are public" on public.crops for select to anon, authenticated using (true);
create policy "admin inserts crops" on public.crops for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates crops" on public.crops for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "members read assumptions" on public.matching_assumptions for select to authenticated using (true);
create policy "admin updates assumptions" on public.matching_assumptions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Identity
create policy "read own, approved or all as admin" on public.organizations for select to authenticated using (
  id = (select private.current_org_id())
  or (select private.is_admin())
  or (status = 'approved' and kind <> 'admin' and (select private.is_approved_member()))
);
create policy "members update own organization" on public.organizations for update to authenticated
  using (id = (select private.current_org_id())) with check (id = (select private.current_org_id()));
create policy "read own organization's profiles" on public.profiles for select to authenticated using (
  id = (select auth.uid()) or organization_id = (select private.current_org_id()) or (select private.is_admin())
);
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Farmers and farms: the agent's organization only. Not buyers, not admin.
create policy "agent reads own farmers" on public.farmers for select to authenticated
  using (organization_id = (select private.current_org_id()));
create policy "agent adds farmers" on public.farmers for insert to authenticated
  with check (organization_id = (select private.approved_org('agent')));
create policy "agent edits own farmers" on public.farmers for update to authenticated
  using (organization_id = (select private.approved_org('agent')))
  with check (organization_id = (select private.approved_org('agent')));
create policy "agent reads own farms" on public.farms for select to authenticated
  using (organization_id = (select private.current_org_id()));
create policy "agent adds farms" on public.farms for insert to authenticated
  with check (organization_id = (select private.approved_org('agent')));
create policy "agent edits own farms" on public.farms for update to authenticated
  using (organization_id = (select private.approved_org('agent')))
  with check (organization_id = (select private.approved_org('agent')));

-- Harvest lots: written only through save_harvest_lot.
create policy "read own, market or matched lots" on public.harvest_lots for select to authenticated using (
  organization_id = (select private.current_org_id())
  or (select private.is_admin())
  or (status = 'available' and (select private.approved_org('buyer')) is not null
      and private.is_org_approved(organization_id))
  or exists (select 1 from public.matches m
             where m.lot_id = harvest_lots.id and m.buyer_org_id = (select private.current_org_id()))
);
create policy "agent reads own lot details" on public.harvest_lot_private for select to authenticated
  using (organization_id = (select private.current_org_id()));

-- Buyer requirements
create policy "read own, market or matched requirements" on public.buyer_requirements for select to authenticated using (
  organization_id = (select private.current_org_id())
  or (select private.is_admin())
  or (status = 'open' and (select private.approved_org('agent')) is not null
      and private.is_org_approved(organization_id))
  or exists (select 1 from public.matches m
             where m.requirement_id = buyer_requirements.id and m.agent_org_id = (select private.current_org_id()))
);
create policy "buyer adds requirements" on public.buyer_requirements for insert to authenticated
  with check (organization_id = (select private.approved_org('buyer')));
create policy "buyer edits own requirements" on public.buyer_requirements for update to authenticated
  using (organization_id = (select private.approved_org('buyer')))
  with check (organization_id = (select private.approved_org('buyer')));

-- Storage
create policy "read own, active or used facilities" on public.storage_facilities for select to authenticated using (
  organization_id = (select private.current_org_id())
  or (select private.is_admin())
  or (status = 'active' and (select private.approved_org('agent')) is not null
      and private.is_org_approved(organization_id))
  or exists (select 1 from public.storage_allocations a
             where a.facility_id = storage_facilities.id and a.agent_org_id = (select private.current_org_id()))
);
create policy "provider adds facilities" on public.storage_facilities for insert to authenticated
  with check (organization_id = (select private.approved_org('storage_provider')));
create policy "provider edits own facilities" on public.storage_facilities for update to authenticated
  using (organization_id = (select private.approved_org('storage_provider')))
  with check (organization_id = (select private.approved_org('storage_provider')));
create policy "facility crops follow facility" on public.storage_facility_crops for select to authenticated
  using (exists (select 1 from public.storage_facilities f where f.id = facility_id));
create policy "provider adds facility crops" on public.storage_facility_crops for insert to authenticated
  with check (exists (select 1 from public.storage_facilities f
    where f.id = facility_id and f.organization_id = (select private.approved_org('storage_provider'))));
create policy "provider removes facility crops" on public.storage_facility_crops for delete to authenticated
  using (exists (select 1 from public.storage_facilities f
    where f.id = facility_id and f.organization_id = (select private.approved_org('storage_provider'))));
create policy "parties read allocations" on public.storage_allocations for select to authenticated using (
  (select private.current_org_id()) in (agent_org_id, storage_org_id) or (select private.is_admin())
);

-- Matches: written only through functions.
create policy "parties read matches" on public.matches for select to authenticated using (
  (select private.current_org_id()) in (agent_org_id, buyer_org_id) or (select private.is_admin())
);
create policy "agent reads private match figures" on public.match_private for select to authenticated
  using (agent_org_id = (select private.current_org_id()));
create policy "match events follow match" on public.match_events for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id));
create policy "match feedback follows match" on public.match_feedback for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id));
create policy "parties rate completed matches" on public.match_feedback for insert to authenticated with check (
  organization_id = (select private.current_org_id())
  and (select private.is_approved_member())
  and exists (select 1 from public.matches m where m.id = match_id and m.status = 'completed'
              and (select private.current_org_id()) in (m.agent_org_id, m.buyer_org_id))
);

-- Transport
create policy "read own, available or used vehicles" on public.vehicles for select to authenticated using (
  organization_id = (select private.current_org_id())
  or (select private.is_admin())
  or (status = 'available' and (select private.approved_org('agent')) is not null
      and private.is_org_approved(organization_id))
);
create policy "transporter adds vehicles" on public.vehicles for insert to authenticated
  with check (organization_id = (select private.approved_org('transport_provider')));
create policy "transporter edits own vehicles" on public.vehicles for update to authenticated
  using (organization_id = (select private.approved_org('transport_provider')))
  with check (organization_id = (select private.approved_org('transport_provider')));
create policy "parties read shipments" on public.shipments for select to authenticated using (
  (select private.current_org_id()) in (agent_org_id, buyer_org_id, transport_org_id) or (select private.is_admin())
);
create policy "assignments follow shipment" on public.shipment_assignments for select to authenticated using (
  transport_org_id = (select private.current_org_id())
  or exists (select 1 from public.shipments s where s.id = shipment_id)
);
create policy "shipment events follow shipment" on public.shipment_events for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));

-- Cross-cutting
create policy "read own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admin reads audit log" on public.audit_logs for select to authenticated using ((select private.is_admin()));
```

## Appendix C: grants

```sql
-- Start from nothing, whatever the project's default privileges were.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke all on schema private from public, anon;

-- The seed script and admin scripts use the secret key (service_role).
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Reads. RLS decides which rows.
grant select on public.locations, public.crops to anon;
grant select on all tables in schema public to authenticated;

-- Writes, column by column. Anything missing here (committed quantities, reserved
-- capacity, status of a match, role, is_sample) cannot be changed by a user directly.
grant insert (code, name_en, name_ur, name_roman, province, latitude, longitude, is_active),
      update (name_en, name_ur, name_roman, province, latitude, longitude, is_active) on public.locations to authenticated;
grant insert (code, name_en, name_ur, name_roman, transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored, preferred_storage, is_active),
      update (name_en, name_ur, name_roman, transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored, preferred_storage, is_active) on public.crops to authenticated;
grant update (road_factor, min_haul_km, average_speed_kmh, fallback_rate_per_tonne_km, handling_cost_per_kg, commission_pct, max_loss_pct)
  on public.matching_assumptions to authenticated;
grant update (name, location_code, contact_phone) on public.organizations to authenticated;
grant update (full_name, phone, preferred_locale) on public.profiles to authenticated;
grant insert (id, organization_id, full_name, phone, preferred_locale, notes),
      update (full_name, phone, preferred_locale, notes, archived_at) on public.farmers to authenticated;
grant insert (id, organization_id, farmer_id, location_code, village, area_acres),
      update (location_code, village, area_acres, archived_at) on public.farms to authenticated;
grant insert (id, organization_id, crop_code, quantity_required_kg, min_lot_kg, display_unit, min_grade, offered_price_per_kg,
              delivery_location_code, delivery_mode, max_distance_km, needed_from, purchase_deadline, notes, status),
      update (crop_code, quantity_required_kg, min_lot_kg, display_unit, min_grade, offered_price_per_kg,
              delivery_location_code, delivery_mode, max_distance_km, needed_from, purchase_deadline, notes, status)
  on public.buyer_requirements to authenticated;
grant insert (id, organization_id, name, location_code, storage_type, capacity_total_kg, capacity_external_kg, rate_per_kg_day, contact_phone, status),
      update (name, location_code, storage_type, capacity_total_kg, capacity_external_kg, rate_per_kg_day, contact_phone, status)
  on public.storage_facilities to authenticated;
grant insert, delete on public.storage_facility_crops to authenticated;
grant insert (id, organization_id, registration_number, vehicle_type, capacity_kg, base_location_code, rate_per_km, base_charge, is_refrigerated, status),
      update (registration_number, vehicle_type, capacity_kg, base_location_code, rate_per_km, base_charge, is_refrigerated, status)
  on public.vehicles to authenticated;
grant insert (id, match_id, organization_id, rating, comment) on public.match_feedback to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Functions: signed-in users only. Each body checks role and organization itself.
grant usage on schema private to authenticated, service_role;
grant execute on all functions in schema public to authenticated;
grant execute on function
  private.current_org_id(), private.is_admin(), private.approved_org(public.user_role),
  private.is_approved_member(), private.is_org_approved(uuid) to authenticated;
do $$
declare f record;
begin
  -- Only the private bodies that have a public wrapper become callable.
  for f in select p.oid::regprocedure as sig from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'private' and p.proname in (
             select w.proname from pg_proc w join pg_namespace wn on wn.oid = w.pronamespace where wn.nspname = 'public') loop
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
```
