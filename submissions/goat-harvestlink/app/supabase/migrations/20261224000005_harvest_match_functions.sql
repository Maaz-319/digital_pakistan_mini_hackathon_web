-- save_harvest_lot: create or edit a lot plus its private half, atomically.
create function private.save_harvest_lot(
  p_id uuid, p_farm_id uuid, p_crop_code text, p_quantity_kg numeric,
  p_display_unit public.quantity_unit, p_grade public.quality_grade, p_harvest_date date,
  p_min_price_per_kg numeric, p_notes text, p_status public.lot_status
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_farm public.farms; v_lot public.harvest_lots;
begin
  select * into v_farm from public.farms
   where id = p_farm_id and organization_id = v_org and archived_at is null;
  if not found then perform private.fail('FARM_NOT_FOUND'); end if;

  select * into v_lot from public.harvest_lots where id = p_id for update;
  if not found then
    insert into public.harvest_lots (id, organization_id, crop_code, location_code,
      quantity_total_kg, display_unit, grade, harvest_date, status)
    values (p_id, v_org, p_crop_code, v_farm.location_code,
      p_quantity_kg, p_display_unit, p_grade, p_harvest_date, p_status);
    insert into public.harvest_lot_private (lot_id, organization_id, farmer_id, farm_id, min_price_per_kg, notes)
    values (p_id, v_org, v_farm.farmer_id, v_farm.id, p_min_price_per_kg, p_notes);
    perform private.audit('lot.created', 'harvest_lot', p_id);
    return p_id;
  end if;

  if v_lot.organization_id <> v_org then perform private.fail('FORBIDDEN'); end if;
  if p_quantity_kg < v_lot.quantity_committed_kg then perform private.fail('QUANTITY_BELOW_COMMITTED'); end if;
  if (p_crop_code, p_grade, v_farm.location_code)
       is distinct from (v_lot.crop_code, v_lot.grade, v_lot.location_code)
     and exists (select 1 from public.matches m where m.lot_id = p_id and m.status in ('proposed','confirmed')) then
    perform private.fail('LOT_LOCKED');
  end if;

  update public.harvest_lots set crop_code = p_crop_code, location_code = v_farm.location_code,
    quantity_total_kg = p_quantity_kg, display_unit = p_display_unit, grade = p_grade,
    harvest_date = p_harvest_date, status = p_status
  where id = p_id;
  update public.harvest_lot_private set farmer_id = v_farm.farmer_id, farm_id = v_farm.id,
    min_price_per_kg = p_min_price_per_kg, notes = p_notes
  where lot_id = p_id;
  perform private.audit('lot.updated', 'harvest_lot', p_id);
  return p_id;
end $$;

create function private.log_match(p_match uuid, p_event text, p_price numeric, p_qty numeric, p_reason text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.match_events (match_id, event, actor_id, actor_role, price_per_kg, quantity_kg, reason)
  values (p_match, p_event, (select auth.uid()),
    (select role from public.profiles where id = (select auth.uid())), p_price, p_qty, p_reason)
$$;

-- create_match: an agent shortlists a requirement, or a buyer asks for a lot.
-- Nothing is reserved yet. The farmer has not been asked.
create function private.create_match(p_id uuid, p_lot_id uuid, p_requirement_id uuid,
  p_quantity_kg numeric, p_price_per_kg numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent');
  v_buyer uuid := private.approved_org('buyer');
  v_lot public.harvest_lots; v_req public.buyer_requirements;
begin
  -- A retried submission with the same id is a success, not a duplicate.
  if exists (select 1 from public.matches where id = p_id
             and (agent_org_id = v_agent or buyer_org_id = v_buyer)) then return p_id; end if;
  select * into v_lot from public.harvest_lots where id = p_lot_id;
  select * into v_req from public.buyer_requirements where id = p_requirement_id;
  if v_lot.id is null or v_req.id is null then perform private.fail('NOT_FOUND'); end if;
  if (v_lot.organization_id = v_agent) is not true and (v_req.organization_id = v_buyer) is not true then
    perform private.fail('FORBIDDEN');
  end if;
  if not private.is_org_approved(v_lot.organization_id) or not private.is_org_approved(v_req.organization_id) then
    perform private.fail('ORG_NOT_APPROVED');
  end if;
  if v_lot.status <> 'available' then perform private.fail('LOT_NOT_AVAILABLE'); end if;
  if v_req.status <> 'open' then perform private.fail('REQUIREMENT_NOT_OPEN'); end if;
  if v_req.purchase_deadline < private.today_pk() then perform private.fail('REQUIREMENT_EXPIRED'); end if;
  if v_lot.crop_code <> v_req.crop_code then perform private.fail('CROP_MISMATCH'); end if;
  if v_lot.grade < v_req.min_grade then perform private.fail('GRADE_TOO_LOW'); end if;
  if p_quantity_kg > v_lot.quantity_available_kg or p_quantity_kg > v_req.quantity_remaining_kg then
    perform private.fail('INSUFFICIENT_QUANTITY');
  end if;
  if p_quantity_kg < least(v_req.min_lot_kg, v_req.quantity_remaining_kg) then
    perform private.fail('BELOW_MINIMUM_LOT');
  end if;

  begin
    insert into public.matches (id, lot_id, requirement_id, agent_org_id, buyer_org_id, initiated_by,
      quantity_kg, price_per_kg, buyer_decision)
    values (p_id, p_lot_id, p_requirement_id, v_lot.organization_id, v_req.organization_id,
      case when v_lot.organization_id = v_agent then 'agent' else 'buyer' end::public.user_role,
      p_quantity_kg, p_price_per_kg,
      case when v_lot.organization_id = v_agent then 'pending' else 'accepted' end::public.decision);
  exception when unique_violation then perform private.fail('MATCH_ALREADY_OPEN');
  end;
  insert into public.match_private (match_id, agent_org_id) values (p_id, v_lot.organization_id);
  perform private.log_match(p_id, 'proposed', p_price_per_kg, p_quantity_kg);
  perform private.notify_org(
    case when v_lot.organization_id = v_agent then v_req.organization_id else v_lot.organization_id end,
    'match.proposed', jsonb_build_object('crop', v_lot.crop_code, 'quantityKg', p_quantity_kg), '/matches/' || p_id);
  return p_id;
end $$;

-- Both sides have said yes: reserve quantity on both sides or fail completely.
-- Lock order is always match, lot, requirement, so two confirmations cannot deadlock.
create function private.confirm_match(p_match_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_m public.matches; v_lot public.harvest_lots; v_req public.buyer_requirements;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  select * into v_lot from public.harvest_lots where id = v_m.lot_id for update;
  select * into v_req from public.buyer_requirements where id = v_m.requirement_id for update;
  if v_lot.status <> 'available' then perform private.fail('LOT_NOT_AVAILABLE'); end if;
  if v_req.status <> 'open' then perform private.fail('REQUIREMENT_NOT_OPEN'); end if;
  if v_req.purchase_deadline < private.today_pk() then perform private.fail('REQUIREMENT_EXPIRED'); end if;
  if v_m.quantity_kg > v_lot.quantity_available_kg or v_m.quantity_kg > v_req.quantity_remaining_kg then
    perform private.fail('INSUFFICIENT_QUANTITY');
  end if;
  update public.harvest_lots set quantity_committed_kg = quantity_committed_kg + v_m.quantity_kg where id = v_lot.id;
  update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg + v_m.quantity_kg where id = v_req.id;
  update public.matches set status = 'confirmed', confirmed_at = now() where id = p_match_id;
  perform private.log_match(p_match_id, 'confirmed', v_m.price_per_kg, v_m.quantity_kg);
  perform private.audit('match.confirmed', 'match', p_match_id);
  perform private.notify_org(v_m.agent_org_id, 'match.confirmed', '{}', '/matches/' || p_match_id);
  perform private.notify_org(v_m.buyer_org_id, 'match.confirmed', '{}', '/matches/' || p_match_id);
end $$;

-- The agent records what the farmer decided, how they were asked, and the exact
-- estimate they were shown. p_expected_* stops a decision landing on changed terms.
create function private.record_farmer_decision(p_match_id uuid, p_decision public.decision,
  p_method public.consent_method, p_note text, p_expected_price numeric, p_expected_quantity numeric,
  p_estimate jsonb, p_engine_version text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if p_decision = 'pending' or p_method is null then perform private.fail('DECISION_REQUIRED'); end if;
  if (v_m.price_per_kg, v_m.quantity_kg) is distinct from (p_expected_price, p_expected_quantity) then
    perform private.fail('MATCH_CHANGED');
  end if;
  update public.match_private set consent_method = p_method, consent_note = p_note,
    consent_recorded_by = (select auth.uid()), consent_recorded_at = now(),
    estimate = p_estimate, engine_version = p_engine_version
  where match_id = p_match_id;
  update public.matches set farmer_decision = p_decision,
    status = case when p_decision = 'declined' then 'declined' else status end
  where id = p_match_id;
  perform private.log_match(p_match_id, 'farmer_' || p_decision, v_m.price_per_kg, v_m.quantity_kg);
  perform private.audit('match.farmer_' || p_decision, 'match', p_match_id, jsonb_build_object('method', p_method));
  if p_decision = 'accepted' and v_m.buyer_decision = 'accepted' then
    perform private.confirm_match(p_match_id);
  else
    perform private.notify_org(v_m.buyer_org_id, 'match.farmer_' || p_decision, '{}', '/matches/' || p_match_id);
  end if;
end $$;

create function private.record_buyer_decision(p_match_id uuid, p_decision public.decision,
  p_expected_price numeric, p_expected_quantity numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('buyer'); v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.buyer_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if p_decision = 'pending' then perform private.fail('DECISION_REQUIRED'); end if;
  if (v_m.price_per_kg, v_m.quantity_kg) is distinct from (p_expected_price, p_expected_quantity) then
    perform private.fail('MATCH_CHANGED');
  end if;
  update public.matches set buyer_decision = p_decision,
    status = case when p_decision = 'declined' then 'declined' else status end
  where id = p_match_id;
  perform private.log_match(p_match_id, 'buyer_' || p_decision, v_m.price_per_kg, v_m.quantity_kg);
  if p_decision = 'accepted' and v_m.farmer_decision = 'accepted' then
    perform private.confirm_match(p_match_id);
  else
    perform private.notify_org(v_m.agent_org_id, 'match.buyer_' || p_decision, '{}', '/matches/' || p_match_id);
  end if;
end $$;

-- New terms always reopen the other side's decision. An agent can only counter
-- with the farmer's consent, so p_method is required for agents.
create function private.counter_offer(p_match_id uuid, p_price_per_kg numeric, p_quantity_kg numeric,
  p_method public.consent_method, p_note text, p_estimate jsonb, p_engine_version text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_buyer uuid := private.approved_org('buyer');
  v_m public.matches; v_is_agent boolean; v_avail numeric; v_remaining numeric; v_min numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  v_is_agent := coalesce(v_m.agent_org_id = v_agent, false);
  if v_m.id is null or not (v_is_agent or coalesce(v_m.buyer_org_id = v_buyer, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if v_is_agent and p_method is null then perform private.fail('DECISION_REQUIRED'); end if;
  select quantity_available_kg into v_avail from public.harvest_lots where id = v_m.lot_id;
  select quantity_remaining_kg, min_lot_kg into v_remaining, v_min
    from public.buyer_requirements where id = v_m.requirement_id;
  if p_quantity_kg > v_avail or p_quantity_kg > v_remaining then perform private.fail('INSUFFICIENT_QUANTITY'); end if;
  if p_quantity_kg < least(v_min, v_remaining) then perform private.fail('BELOW_MINIMUM_LOT'); end if;
  update public.matches set price_per_kg = p_price_per_kg, quantity_kg = p_quantity_kg,
    farmer_decision = case when v_is_agent then 'accepted' else 'pending' end::public.decision,
    buyer_decision = case when v_is_agent then 'pending' else 'accepted' end::public.decision
  where id = p_match_id;
  update public.match_private set
    consent_method = case when v_is_agent then p_method end,
    consent_note = case when v_is_agent then p_note end,
    consent_recorded_by = case when v_is_agent then (select auth.uid()) end,
    consent_recorded_at = case when v_is_agent then now() end,
    estimate = case when v_is_agent then p_estimate end,
    engine_version = case when v_is_agent then p_engine_version end
  where match_id = p_match_id;
  perform private.log_match(p_match_id, case when v_is_agent then 'agent_countered' else 'buyer_countered' end,
    p_price_per_kg, p_quantity_kg);
  perform private.notify_org(case when v_is_agent then v_m.buyer_org_id else v_m.agent_org_id end,
    'match.countered', '{}', '/matches/' || p_match_id);
end $$;

create function private.cancel_match(p_match_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_buyer uuid := private.approved_org('buyer');
  v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if v_m.id is null or not (coalesce(v_m.agent_org_id = v_agent, false) or coalesce(v_m.buyer_org_id = v_buyer, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_m.status not in ('proposed','confirmed') then perform private.fail('MATCH_NOT_OPEN'); end if;
  perform 1 from public.shipments where match_id = p_match_id for update;
  if exists (select 1 from public.shipments where match_id = p_match_id and status in ('in_transit','delivered')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  if v_m.status = 'confirmed' then
    perform 1 from public.harvest_lots where id = v_m.lot_id for update;
    perform 1 from public.buyer_requirements where id = v_m.requirement_id for update;
    update public.harvest_lots set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg where id = v_m.lot_id;
    update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg where id = v_m.requirement_id;
  end if;
  update public.shipment_assignments a set is_active = false, ended_at = now(), ended_reason = 'match_cancelled'
    from public.shipments s where s.id = a.shipment_id and s.match_id = p_match_id and a.is_active;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    select id, status, 'cancelled', (select auth.uid()), 'match_cancelled'
    from public.shipments where match_id = p_match_id and status in ('pending','assigned');
  update public.shipments set status = 'cancelled', cancelled_at = now()
    where match_id = p_match_id and status in ('pending','assigned');
  update public.storage_allocations set status = 'cancelled', decided_at = now()
    where match_id = p_match_id and status = 'requested';
  update public.matches set status = 'cancelled' where id = p_match_id;
  perform private.log_match(p_match_id, 'cancelled', v_m.price_per_kg, v_m.quantity_kg, p_reason);
  perform private.audit('match.cancelled', 'match', p_match_id, jsonb_build_object('reason', p_reason));
  perform private.notify_org(case when v_m.agent_org_id = v_agent then v_m.buyer_org_id else v_m.agent_org_id end,
    'match.cancelled', '{}', '/matches/' || p_match_id);
end $$;

-- Closing a match replaces estimates with confirmed figures.
create function private.complete_match(p_match_id uuid, p_transport_cost numeric, p_storage_cost numeric,
  p_other_cost numeric, p_collected_kg numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent'); v_m public.matches;
  v_mode public.delivery_mode; v_delivered numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  if p_transport_cost is null or p_storage_cost is null or p_other_cost is null then
    perform private.fail('COSTS_REQUIRED');
  end if;
  if exists (select 1 from public.shipments where match_id = p_match_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  select delivery_mode into v_mode from public.buyer_requirements where id = v_m.requirement_id for update;
  if v_mode = 'buyer_pickup' then
    v_delivered := p_collected_kg;
  else
    select sum(delivered_kg) into v_delivered from public.shipments
     where match_id = p_match_id and status = 'delivered' and leg <> 'farm_to_storage';
  end if;
  if coalesce(v_delivered, 0) <= 0 then perform private.fail('NOTHING_DELIVERED'); end if;
  if v_delivered > v_m.quantity_kg then perform private.fail('DELIVERED_MORE_THAN_AGREED'); end if;
  -- A shortfall goes back to the buyer's remaining need so it can be sourced again.
  update public.buyer_requirements
    set quantity_committed_kg = quantity_committed_kg - (v_m.quantity_kg - v_delivered)
    where id = v_m.requirement_id;
  update public.matches set status = 'completed', delivered_kg = v_delivered, completed_at = now()
    where id = p_match_id;
  update public.match_private set confirmed_transport_cost = p_transport_cost,
    confirmed_storage_cost = p_storage_cost, confirmed_other_cost = p_other_cost
    where match_id = p_match_id;
  perform private.log_match(p_match_id, 'completed', v_m.price_per_kg, v_delivered);
  perform private.audit('match.completed', 'match', p_match_id);
  perform private.notify_org(v_m.buyer_org_id, 'match.completed', '{}', '/matches/' || p_match_id);
end $$;
