-- Public entry points. SECURITY INVOKER wrappers: the Data API can call these,
-- while the SECURITY DEFINER bodies stay in the unexposed "private" schema.
create function public.save_harvest_lot(p_id uuid, p_farm_id uuid, p_crop_code text, p_quantity_kg numeric, p_display_unit public.quantity_unit, p_grade public.quality_grade, p_harvest_date date, p_min_price_per_kg numeric, p_notes text, p_status public.lot_status)
returns uuid language sql security invoker set search_path = '' as $$
  select private.save_harvest_lot(p_id, p_farm_id, p_crop_code, p_quantity_kg, p_display_unit, p_grade, p_harvest_date, p_min_price_per_kg, p_notes, p_status)
$$;

create function public.create_match(p_id uuid, p_lot_id uuid, p_requirement_id uuid, p_quantity_kg numeric, p_price_per_kg numeric)
returns uuid language sql security invoker set search_path = '' as $$
  select private.create_match(p_id, p_lot_id, p_requirement_id, p_quantity_kg, p_price_per_kg)
$$;

create function public.record_farmer_decision(p_match_id uuid, p_decision public.decision, p_method public.consent_method, p_note text, p_expected_price numeric, p_expected_quantity numeric, p_estimate jsonb, p_engine_version text)
returns void language sql security invoker set search_path = '' as $$
  select private.record_farmer_decision(p_match_id, p_decision, p_method, p_note, p_expected_price, p_expected_quantity, p_estimate, p_engine_version)
$$;

create function public.record_buyer_decision(p_match_id uuid, p_decision public.decision, p_expected_price numeric, p_expected_quantity numeric)
returns void language sql security invoker set search_path = '' as $$
  select private.record_buyer_decision(p_match_id, p_decision, p_expected_price, p_expected_quantity)
$$;

create function public.counter_offer(p_match_id uuid, p_price_per_kg numeric, p_quantity_kg numeric, p_method public.consent_method, p_note text, p_estimate jsonb, p_engine_version text)
returns void language sql security invoker set search_path = '' as $$
  select private.counter_offer(p_match_id, p_price_per_kg, p_quantity_kg, p_method, p_note, p_estimate, p_engine_version)
$$;

create function public.cancel_match(p_match_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.cancel_match(p_match_id, p_reason)
$$;

create function public.complete_match(p_match_id uuid, p_transport_cost numeric, p_storage_cost numeric, p_other_cost numeric, p_collected_kg numeric)
returns void language sql security invoker set search_path = '' as $$
  select private.complete_match(p_match_id, p_transport_cost, p_storage_cost, p_other_cost, p_collected_kg)
$$;

create function public.request_storage(p_id uuid, p_facility_id uuid, p_lot_id uuid, p_match_id uuid, p_quantity_kg numeric, p_start_date date, p_end_date date)
returns uuid language sql security invoker set search_path = '' as $$
  select private.request_storage(p_id, p_facility_id, p_lot_id, p_match_id, p_quantity_kg, p_start_date, p_end_date)
$$;

create function public.respond_to_storage(p_allocation_id uuid, p_decision public.decision)
returns void language sql security invoker set search_path = '' as $$
  select private.respond_to_storage(p_allocation_id, p_decision)
$$;

create function public.release_storage(p_allocation_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select private.release_storage(p_allocation_id)
$$;

create function public.create_shipment(p_id uuid, p_leg public.shipment_leg, p_match_id uuid, p_allocation_id uuid, p_quantity_kg numeric, p_pickup_date date)
returns uuid language sql security invoker set search_path = '' as $$
  select private.create_shipment(p_id, p_leg, p_match_id, p_allocation_id, p_quantity_kg, p_pickup_date)
$$;

create function public.assign_vehicle(p_shipment_id uuid, p_vehicle_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select private.assign_vehicle(p_shipment_id, p_vehicle_id)
$$;

create function public.unassign_vehicle(p_shipment_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.unassign_vehicle(p_shipment_id, p_reason)
$$;

create function public.advance_shipment(p_shipment_id uuid, p_to public.shipment_status, p_delivered_kg numeric, p_note text)
returns void language sql security invoker set search_path = '' as $$
  select private.advance_shipment(p_shipment_id, p_to, p_delivered_kg, p_note)
$$;

create function public.cancel_shipment(p_shipment_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.cancel_shipment(p_shipment_id, p_reason)
$$;

create function public.set_organization_status(p_org_id uuid, p_status public.org_status)
returns void language sql security invoker set search_path = '' as $$
  select private.set_organization_status(p_org_id, p_status)
$$;
