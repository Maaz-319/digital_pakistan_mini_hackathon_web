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
