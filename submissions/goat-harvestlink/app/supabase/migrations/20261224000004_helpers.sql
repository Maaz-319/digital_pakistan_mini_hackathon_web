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
