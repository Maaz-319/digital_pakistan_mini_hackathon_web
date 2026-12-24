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
