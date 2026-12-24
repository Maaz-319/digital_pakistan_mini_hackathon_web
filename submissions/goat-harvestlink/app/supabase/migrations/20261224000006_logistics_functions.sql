create function private.request_storage(p_id uuid, p_facility_id uuid, p_lot_id uuid, p_match_id uuid,
  p_quantity_kg numeric, p_start_date date, p_end_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_f public.storage_facilities; v_lot public.harvest_lots; v_held numeric;
begin
  if exists (select 1 from public.storage_allocations where id = p_id and agent_org_id = v_org) then return p_id; end if;
  select * into v_lot from public.harvest_lots where id = p_lot_id and organization_id = v_org for update;
  if not found then perform private.fail('NOT_FOUND'); end if;
  select * into v_f from public.storage_facilities where id = p_facility_id;
  if not found or v_f.status <> 'active' or not private.is_org_approved(v_f.organization_id) then
    perform private.fail('FACILITY_NOT_AVAILABLE');
  end if;
  if not exists (select 1 from public.storage_facility_crops
                 where facility_id = p_facility_id and crop_code = v_lot.crop_code) then
    perform private.fail('CROP_NOT_SUPPORTED');
  end if;
  if p_match_id is not null and not exists (select 1 from public.matches
      where id = p_match_id and lot_id = p_lot_id and status = 'confirmed') then
    perform private.fail('MATCH_NOT_CONFIRMED');
  end if;
  select coalesce(sum(quantity_kg), 0) into v_held from public.storage_allocations
    where lot_id = p_lot_id and status in ('requested','approved');
  if v_held + p_quantity_kg > v_lot.quantity_total_kg then perform private.fail('INSUFFICIENT_QUANTITY'); end if;
  if p_quantity_kg > v_f.capacity_available_kg then perform private.fail('INSUFFICIENT_CAPACITY'); end if;
  insert into public.storage_allocations (id, facility_id, storage_org_id, agent_org_id, lot_id, match_id,
    crop_code, quantity_kg, start_date, end_date, rate_per_kg_day)
  values (p_id, p_facility_id, v_f.organization_id, v_org, p_lot_id, p_match_id,
    v_lot.crop_code, p_quantity_kg, p_start_date, p_end_date, v_f.rate_per_kg_day);
  perform private.notify_org(v_f.organization_id, 'storage.requested',
    jsonb_build_object('crop', v_lot.crop_code, 'quantityKg', p_quantity_kg), '/storage/requests');
  return p_id;
end $$;

-- Capacity moves here and only here, with the facility row locked.
create function private.respond_to_storage(p_allocation_id uuid, p_decision public.decision)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('storage_provider'); v_a public.storage_allocations; v_free numeric;
begin
  select * into v_a from public.storage_allocations where id = p_allocation_id for update;
  if not found or v_a.storage_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_a.status <> 'requested' then perform private.fail('ALLOCATION_NOT_OPEN'); end if;
  if p_decision = 'pending' then perform private.fail('DECISION_REQUIRED'); end if;
  if p_decision = 'accepted' then
    select capacity_available_kg into v_free from public.storage_facilities where id = v_a.facility_id for update;
    if v_a.quantity_kg > v_free then perform private.fail('INSUFFICIENT_CAPACITY'); end if;
    update public.storage_facilities set capacity_reserved_kg = capacity_reserved_kg + v_a.quantity_kg
      where id = v_a.facility_id;
  end if;
  update public.storage_allocations set decided_at = now(),
    status = case when p_decision = 'accepted' then 'approved' else 'declined' end::public.allocation_status
    where id = p_allocation_id;
  perform private.audit('storage.' || p_decision, 'storage_allocation', p_allocation_id);
  perform private.notify_org(v_a.agent_org_id, 'storage.' || p_decision, '{}', '/storage/allocations');
end $$;

-- Agent withdraws a request, or either side releases space that was approved.
create function private.release_storage(p_allocation_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_store uuid := private.approved_org('storage_provider');
  v_a public.storage_allocations;
begin
  select * into v_a from public.storage_allocations where id = p_allocation_id for update;
  if v_a.id is null or not (coalesce(v_a.agent_org_id = v_agent, false) or coalesce(v_a.storage_org_id = v_store, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if exists (select 1 from public.shipments where allocation_id = p_allocation_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  if v_a.status = 'requested' and v_a.agent_org_id = v_agent then
    update public.storage_allocations set status = 'cancelled', decided_at = now() where id = p_allocation_id;
  elsif v_a.status = 'approved' then
    perform 1 from public.storage_facilities where id = v_a.facility_id for update;
    update public.storage_facilities set capacity_reserved_kg = capacity_reserved_kg - v_a.quantity_kg
      where id = v_a.facility_id;
    update public.storage_allocations set status = 'released', released_at = now() where id = p_allocation_id;
  else
    perform private.fail('ALLOCATION_NOT_OPEN');
  end if;
  perform private.audit('storage.released', 'storage_allocation', p_allocation_id);
end $$;

create function private.create_shipment(p_id uuid, p_leg public.shipment_leg, p_match_id uuid,
  p_allocation_id uuid, p_quantity_kg numeric, p_pickup_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_m public.matches; v_a public.storage_allocations; v_lot public.harvest_lots;
  v_from text; v_to text; v_limit numeric; v_planned numeric;
begin
  if exists (select 1 from public.shipments where id = p_id and agent_org_id = v_org) then return p_id; end if;
  if p_match_id is not null then
    select * into v_m from public.matches where id = p_match_id and agent_org_id = v_org for update;
    if not found then perform private.fail('NOT_FOUND'); end if;
    if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  end if;
  if p_allocation_id is not null then
    select * into v_a from public.storage_allocations where id = p_allocation_id and agent_org_id = v_org for update;
    if not found then perform private.fail('NOT_FOUND'); end if;
    if v_a.status <> 'approved' then perform private.fail('ALLOCATION_NOT_OPEN'); end if;
    if v_m.id is not null and v_m.lot_id <> v_a.lot_id then perform private.fail('NOT_FOUND'); end if;
  end if;
  if (p_leg = 'farm_to_storage') <> (v_m.id is null or p_leg = 'farm_to_storage')
     or (p_leg <> 'farm_to_buyer') <> (v_a.id is not null) then
    perform private.fail('INVALID_LEG');
  end if;
  if p_pickup_date < private.today_pk() then perform private.fail('PICKUP_IN_PAST'); end if;

  select * into v_lot from public.harvest_lots where id = coalesce(v_m.lot_id, v_a.lot_id);
  if p_leg = 'farm_to_storage' then
    v_limit := v_a.quantity_kg;
    select coalesce(sum(quantity_kg), 0) into v_planned from public.shipments
      where allocation_id = p_allocation_id and leg = 'farm_to_storage' and status <> 'cancelled';
  else
    v_limit := v_m.quantity_kg;
    select coalesce(sum(quantity_kg), 0) into v_planned from public.shipments
      where match_id = p_match_id and leg <> 'farm_to_storage' and status <> 'cancelled';
  end if;
  if v_planned + p_quantity_kg > v_limit then perform private.fail('INSUFFICIENT_QUANTITY'); end if;

  v_from := v_lot.location_code;
  if p_leg = 'storage_to_buyer' then
    select location_code into v_from from public.storage_facilities where id = v_a.facility_id;
  end if;
  if p_leg = 'farm_to_storage' then
    select location_code into v_to from public.storage_facilities where id = v_a.facility_id;
  else
    select delivery_location_code into v_to from public.buyer_requirements where id = v_m.requirement_id;
  end if;

  insert into public.shipments (id, leg, lot_id, match_id, allocation_id, agent_org_id, buyer_org_id,
    crop_code, quantity_kg, origin_code, destination_code, pickup_date)
  values (p_id, p_leg, v_lot.id, p_match_id, p_allocation_id, v_org, v_m.buyer_org_id,
    v_lot.crop_code, p_quantity_kg, v_from, v_to, p_pickup_date);
  insert into public.shipment_events (shipment_id, to_status, actor_id) values (p_id, 'pending', (select auth.uid()));
  return p_id;
end $$;

create function private.assign_vehicle(p_shipment_id uuid, p_vehicle_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_s public.shipments; v_v public.vehicles;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if not found or v_s.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_s.status <> 'pending' then perform private.fail('INVALID_TRANSITION'); end if;
  select * into v_v from public.vehicles where id = p_vehicle_id for update;
  if not found or v_v.status <> 'available' or not private.is_org_approved(v_v.organization_id) then
    perform private.fail('VEHICLE_NOT_AVAILABLE');
  end if;
  if v_s.quantity_kg > v_v.capacity_kg then perform private.fail('VEHICLE_CAPACITY_EXCEEDED'); end if;
  begin
    insert into public.shipment_assignments (shipment_id, vehicle_id, transport_org_id, registration_number, pickup_date, assigned_by)
    values (p_shipment_id, p_vehicle_id, v_v.organization_id, v_v.registration_number, v_s.pickup_date, (select auth.uid()));
  exception when unique_violation then perform private.fail('VEHICLE_BUSY');
  end;
  update public.shipments set status = 'assigned', assigned_at = now(), transport_org_id = v_v.organization_id
    where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id)
    values (p_shipment_id, 'pending', 'assigned', (select auth.uid()));
  perform private.notify_org(v_v.organization_id, 'shipment.assigned', '{}', '/shipments/' || p_shipment_id);
end $$;

-- Transporter declines, or the agent swaps vehicles: the shipment returns to pending.
create function private.unassign_vehicle(p_shipment_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_carrier uuid := private.approved_org('transport_provider');
  v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if v_s.id is null or not (coalesce(v_s.agent_org_id = v_agent, false) or coalesce(v_s.transport_org_id = v_carrier, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_s.status <> 'assigned' then perform private.fail('INVALID_TRANSITION'); end if;
  update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = p_reason
    where shipment_id = p_shipment_id and is_active;
  update public.shipments set status = 'pending', assigned_at = null, transport_org_id = null where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, 'assigned', 'pending', (select auth.uid()), p_reason);
  perform private.notify_org(case when v_s.agent_org_id = v_agent then v_s.transport_org_id else v_s.agent_org_id end,
    'shipment.unassigned', '{}', '/shipments/' || p_shipment_id);
end $$;

-- Assigned -> In transit -> Delivered. The agent may update for a driver with no phone.
create function private.advance_shipment(p_shipment_id uuid, p_to public.shipment_status, p_delivered_kg numeric, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_carrier uuid := private.approved_org('transport_provider');
  v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if v_s.id is null or not (coalesce(v_s.agent_org_id = v_agent, false) or coalesce(v_s.transport_org_id = v_carrier, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if not ((v_s.status = 'assigned' and p_to = 'in_transit') or (v_s.status = 'in_transit' and p_to = 'delivered')) then
    perform private.fail('INVALID_TRANSITION');
  end if;
  if p_to = 'delivered' and (p_delivered_kg is null or p_delivered_kg < 0 or p_delivered_kg > v_s.quantity_kg) then
    perform private.fail('INVALID_DELIVERED_QUANTITY');
  end if;
  update public.shipments set status = p_to,
    departed_at = case when p_to = 'in_transit' then now() else departed_at end,
    delivered_at = case when p_to = 'delivered' then now() end,
    delivered_kg = case when p_to = 'delivered' then p_delivered_kg end
  where id = p_shipment_id;
  if p_to = 'delivered' then
    update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = 'delivered'
      where shipment_id = p_shipment_id and is_active;
  end if;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, v_s.status, p_to, (select auth.uid()), p_note);
  perform private.notify_org(v_s.agent_org_id, 'shipment.' || p_to, '{}', '/shipments/' || p_shipment_id);
  if v_s.buyer_org_id is not null then
    perform private.notify_org(v_s.buyer_org_id, 'shipment.' || p_to, '{}', '/shipments/' || p_shipment_id);
  end if;
end $$;

create function private.cancel_shipment(p_shipment_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if not found or v_s.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_s.status not in ('pending','assigned') then perform private.fail('INVALID_TRANSITION'); end if;
  update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = 'shipment_cancelled'
    where shipment_id = p_shipment_id and is_active;
  update public.shipments set status = 'cancelled', cancelled_at = now() where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, v_s.status, 'cancelled', (select auth.uid()), p_reason);
  if v_s.transport_org_id is not null then
    perform private.notify_org(v_s.transport_org_id, 'shipment.cancelled', '{}', '/shipments/' || p_shipment_id);
  end if;
end $$;

create function private.set_organization_status(p_org_id uuid, p_status public.org_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then perform private.fail('FORBIDDEN'); end if;
  update public.organizations set status = p_status where id = p_org_id and kind <> 'admin';
  if not found then perform private.fail('NOT_FOUND'); end if;
  perform private.audit('organization.' || p_status, 'organization', p_org_id);
  perform private.notify_org(p_org_id, 'organization.' || p_status, '{}', '/dashboard');
end $$;
