-- Reference data ------------------------------------------------------------
create table public.locations (
  code text primary key check (code ~ '^[a-z0-9_]+$'),
  name_en text not null,
  name_ur text not null,
  name_roman text not null,
  province text not null default 'Punjab',
  latitude numeric(8,5) not null check (latitude between 23 and 38),
  longitude numeric(8,5) not null check (longitude between 60 and 78),
  is_active boolean not null default true
);

create table public.crops (
  code text primary key check (code ~ '^[a-z0-9_]+$'),
  name_en text not null,
  name_ur text not null,
  name_roman text not null,
  transit_loss_pct_per_day numeric(5,2) not null check (transit_loss_pct_per_day between 0 and 100),
  storage_loss_pct_per_day numeric(5,2) not null check (storage_loss_pct_per_day between 0 and 100),
  max_days_unstored smallint not null check (max_days_unstored >= 0),
  preferred_storage public.storage_type not null,
  is_active boolean not null default true
);

create table public.matching_assumptions (
  id smallint primary key default 1 check (id = 1),
  road_factor numeric(4,2) not null default 1.30 check (road_factor >= 1),
  min_haul_km numeric(6,1) not null default 10 check (min_haul_km > 0),
  average_speed_kmh numeric(5,1) not null default 35 check (average_speed_kmh > 0),
  fallback_rate_per_tonne_km numeric(10,2) not null default 25 check (fallback_rate_per_tonne_km > 0),
  handling_cost_per_kg numeric(10,4) not null default 0.75 check (handling_cost_per_kg >= 0),
  commission_pct numeric(5,2) not null default 2.50 check (commission_pct between 0 and 100),
  max_loss_pct numeric(5,2) not null default 60 check (max_loss_pct between 0 and 100),
  updated_at timestamptz not null default now()
);

-- Identity ------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  kind public.user_role not null,
  status public.org_status not null default 'pending',
  location_code text references public.locations(code),
  contact_phone text check (contact_phone ~ '^\+?[0-9]{10,15}$'),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id),
  role public.user_role not null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text check (phone ~ '^\+?[0-9]{10,15}$'),
  preferred_locale public.app_locale not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Farmers and harvest -------------------------------------------------------
create table public.farmers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text check (phone ~ '^\+?[0-9]{10,15}$'),
  preferred_locale public.app_locale not null default 'ur',
  notes text check (char_length(notes) <= 1000),
  is_sample boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  farmer_id uuid not null,
  location_code text not null references public.locations(code),
  village text check (char_length(village) <= 120),
  area_acres numeric(8,2) check (area_acres > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (farmer_id, organization_id) references public.farmers(id, organization_id),
  unique (id, farmer_id, organization_id)
);

-- Market-visible facts only. Farmer identity and floor price live next door.
create table public.harvest_lots (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  crop_code text not null references public.crops(code),
  location_code text not null references public.locations(code),
  quantity_total_kg numeric(12,3) not null check (quantity_total_kg > 0),
  quantity_committed_kg numeric(12,3) not null default 0,
  quantity_available_kg numeric(12,3) generated always as (quantity_total_kg - quantity_committed_kg) stored,
  display_unit public.quantity_unit not null default 'maund',
  grade public.quality_grade not null,
  harvest_date date not null,
  status public.lot_status not null default 'draft',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lot_commitment_within_total check (quantity_committed_kg between 0 and quantity_total_kg),
  unique (id, organization_id)
);

create table public.harvest_lot_private (
  lot_id uuid primary key,
  organization_id uuid not null,
  farmer_id uuid not null,
  farm_id uuid not null,
  min_price_per_kg numeric(14,5) check (min_price_per_kg > 0),
  notes text check (char_length(notes) <= 1000),
  foreign key (lot_id, organization_id) references public.harvest_lots(id, organization_id) on delete cascade,
  foreign key (farm_id, farmer_id, organization_id) references public.farms(id, farmer_id, organization_id)
);

-- Demand --------------------------------------------------------------------
create table public.buyer_requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  crop_code text not null references public.crops(code),
  quantity_required_kg numeric(12,3) not null check (quantity_required_kg > 0),
  quantity_committed_kg numeric(12,3) not null default 0,
  quantity_remaining_kg numeric(12,3) generated always as (quantity_required_kg - quantity_committed_kg) stored,
  min_lot_kg numeric(12,3) not null default 1 check (min_lot_kg > 0),
  display_unit public.quantity_unit not null default 'maund',
  min_grade public.quality_grade not null,
  offered_price_per_kg numeric(14,5) not null check (offered_price_per_kg > 0),
  delivery_location_code text not null references public.locations(code),
  delivery_mode public.delivery_mode not null default 'delivered',
  max_distance_km numeric(6,1) check (max_distance_km > 0),
  needed_from date not null,
  purchase_deadline date not null,
  notes text check (char_length(notes) <= 1000),
  status public.requirement_status not null default 'open',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requirement_commitment_within_total check (quantity_committed_kg between 0 and quantity_required_kg),
  constraint requirement_min_lot_within_total check (min_lot_kg <= quantity_required_kg),
  constraint requirement_dates check (purchase_deadline >= needed_from)
);

-- Storage -------------------------------------------------------------------
create table public.storage_facilities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null check (char_length(name) between 2 and 120),
  location_code text not null references public.locations(code),
  storage_type public.storage_type not null,
  capacity_total_kg numeric(14,3) not null check (capacity_total_kg > 0),
  capacity_external_kg numeric(14,3) not null default 0 check (capacity_external_kg >= 0),
  capacity_reserved_kg numeric(14,3) not null default 0 check (capacity_reserved_kg >= 0),
  capacity_available_kg numeric(14,3) generated always as
    (capacity_total_kg - capacity_external_kg - capacity_reserved_kg) stored,
  rate_per_kg_day numeric(12,5) not null check (rate_per_kg_day >= 0),
  contact_phone text check (contact_phone ~ '^\+?[0-9]{10,15}$'),
  status public.facility_status not null default 'active',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint facility_capacity_not_exceeded
    check (capacity_external_kg + capacity_reserved_kg <= capacity_total_kg)
);

create table public.storage_facility_crops (
  facility_id uuid not null references public.storage_facilities(id) on delete cascade,
  crop_code text not null references public.crops(code),
  primary key (facility_id, crop_code)
);

-- Matches -------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.harvest_lots(id),
  requirement_id uuid not null references public.buyer_requirements(id),
  agent_org_id uuid not null references public.organizations(id),
  buyer_org_id uuid not null references public.organizations(id),
  initiated_by public.user_role not null check (initiated_by in ('agent','buyer')),
  quantity_kg numeric(12,3) not null check (quantity_kg > 0),
  price_per_kg numeric(14,5) not null check (price_per_kg > 0),
  farmer_decision public.decision not null default 'pending',
  buyer_decision public.decision not null default 'pending',
  status public.match_status not null default 'proposed',
  delivered_kg numeric(12,3) check (delivered_kg >= 0),
  confirmed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The product principle, enforced by the database.
  constraint farmer_must_accept_before_sale check (
    status not in ('confirmed','completed')
    or (farmer_decision = 'accepted' and buyer_decision = 'accepted')
  )
);

create table public.match_private (
  match_id uuid primary key references public.matches(id) on delete cascade,
  agent_org_id uuid not null references public.organizations(id),
  engine_version text,
  estimate jsonb,
  consent_method public.consent_method,
  consent_note text check (char_length(consent_note) <= 1000),
  consent_recorded_by uuid references public.profiles(id),
  consent_recorded_at timestamptz,
  confirmed_transport_cost numeric(14,2) check (confirmed_transport_cost >= 0),
  confirmed_storage_cost numeric(14,2) check (confirmed_storage_cost >= 0),
  confirmed_other_cost numeric(14,2) check (confirmed_other_cost >= 0)
);

create table public.match_events (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  event text not null,
  actor_id uuid references public.profiles(id),
  actor_role public.user_role,
  price_per_kg numeric(14,5),
  quantity_kg numeric(12,3),
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

create table public.match_feedback (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  organization_id uuid not null references public.organizations(id),
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (match_id, organization_id)
);

create table public.storage_allocations (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.storage_facilities(id),
  storage_org_id uuid not null references public.organizations(id),
  agent_org_id uuid not null references public.organizations(id),
  lot_id uuid not null references public.harvest_lots(id),
  match_id uuid references public.matches(id),
  crop_code text not null references public.crops(code),
  quantity_kg numeric(12,3) not null check (quantity_kg > 0),
  start_date date not null,
  end_date date not null,
  rate_per_kg_day numeric(12,5) not null check (rate_per_kg_day >= 0),
  status public.allocation_status not null default 'requested',
  decided_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint allocation_dates check (end_date > start_date)
);

-- Transport -----------------------------------------------------------------
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  registration_number text not null check (char_length(registration_number) between 3 and 20),
  vehicle_type public.vehicle_type not null,
  capacity_kg numeric(12,3) not null check (capacity_kg > 0),
  base_location_code text not null references public.locations(code),
  rate_per_km numeric(10,2) not null check (rate_per_km > 0),
  base_charge numeric(12,2) not null default 0 check (base_charge >= 0),
  is_refrigerated boolean not null default false,
  status public.vehicle_status not null default 'available',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (registration_number)
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  leg public.shipment_leg not null default 'farm_to_buyer',
  lot_id uuid not null references public.harvest_lots(id),
  match_id uuid references public.matches(id),
  allocation_id uuid references public.storage_allocations(id),
  agent_org_id uuid not null references public.organizations(id),
  buyer_org_id uuid references public.organizations(id),
  transport_org_id uuid references public.organizations(id),
  crop_code text not null references public.crops(code),
  quantity_kg numeric(12,3) not null check (quantity_kg > 0),
  origin_code text not null references public.locations(code),
  destination_code text not null references public.locations(code),
  pickup_date date not null,
  status public.shipment_status not null default 'pending',
  delivered_kg numeric(12,3) check (delivered_kg >= 0 and delivered_kg <= quantity_kg),
  assigned_at timestamptz,
  departed_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shipment_leg_links check (
    (leg = 'farm_to_buyer' and match_id is not null and allocation_id is null)
    or (leg = 'farm_to_storage' and allocation_id is not null)
    or (leg = 'storage_to_buyer' and match_id is not null and allocation_id is not null)
  ),
  constraint shipment_transporter_present check (
    status not in ('assigned','in_transit','delivered') or transport_org_id is not null
  )
);

create table public.shipment_assignments (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id),
  transport_org_id uuid not null references public.organizations(id),
  registration_number text not null,
  pickup_date date not null,
  is_active boolean not null default true,
  assigned_by uuid references public.profiles(id),
  ended_reason text check (char_length(ended_reason) <= 500),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.shipment_events (
  id bigint generated always as identity primary key,
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  from_status public.shipment_status,
  to_status public.shipment_status not null,
  actor_id uuid references public.profiles(id),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

-- Cross-cutting -------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  params jsonb not null default '{}'::jsonb,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
