# Database Schema

PostgreSQL on Supabase. 23 tables, all with RLS enabled.

**How this was checked.** The SQL in this document, in [DATABASE_RLS_SECURITY.md](DATABASE_RLS_SECURITY.md) and in [BUSINESS_LOGIC_AND_MATCHING.md](BUSINESS_LOGIC_AND_MATCHING.md) was executed during planning in a throwaway PostgreSQL 16 database with a stand-in for Supabase's `auth` schema. 75 rule and permission checks passed, plus two concurrency checks (simultaneous sales, simultaneous storage approvals). It has not yet run on a real Supabase project. Phase 2 does that. No project database was created.

## 1. Design rules

1. **Kilograms only.** Quantities are `numeric(12,3)` kilograms. `display_unit` remembers how the user entered it.
2. **Money is `numeric`, never floating point.** Prices per kilogram have five decimals, so a price per maund or tonne converts without losing a paisa. Totals have two.
3. **Private data has its own table.** RLS filters rows, not columns.
4. **Counters with constraints.** Committed and reserved quantities are stored on the parent row and protected by check constraints. Available quantity is a generated column and cannot drift.
5. **Protected columns.** Users have no grant to update committed quantities, statuses of matches, roles or `is_sample`.
6. **Codes for shared vocabulary.** Towns and crops use readable text keys such as `okara`.
7. **Soft deletion only where history needs it.** Farmers and farms are archived. Lots are withdrawn, requirements closed, vehicles made unavailable. Users are never given `DELETE`, except to change a facility's supported crops.
8. **Client-generated ids.** Forms create the UUID, so a repeated submission cannot create a second record.
9. **Calendar days are Pakistani.** Deadlines compare with `private.today_pk()`.
10. **No stored "expired" status.** Expiry is a comparison with the deadline, so no scheduled job is needed.

## 2. Changes from the suggested entity list

| Suggested | Here | Reason |
|---|---|---|
| roles | `user_role` enum | Fixed set, no role editor |
| buyers, transport_providers | `organizations.kind` | Same columns, avoids three near-identical tables |
| harvest_lots | plus `harvest_lot_private` | Protects the farmer's minimum price |
| matches | plus `match_private`, `match_events` | Protects net return, keeps negotiation history |
| shipment status history | `shipment_events` | Timestamps for every step |
| not listed | `locations`, `crops`, `storage_facility_crops`, `matching_assumptions` | Reference data for matching and translation |

## 3. Entity relationships

```mermaid
erDiagram
  organizations ||--o{ profiles : employs
  organizations ||--o{ farmers : represents
  farmers ||--o{ farms : owns
  organizations ||--o{ harvest_lots : lists
  harvest_lots ||--|| harvest_lot_private : "private half"
  farms ||--o{ harvest_lot_private : "grown on"
  organizations ||--o{ buyer_requirements : publishes
  harvest_lots ||--o{ matches : "offered in"
  buyer_requirements ||--o{ matches : "answered by"
  matches ||--|| match_private : "private half"
  matches ||--o{ match_events : history
  matches ||--o{ match_feedback : rated
  organizations ||--o{ storage_facilities : operates
  storage_facilities ||--o{ storage_facility_crops : accepts
  crops ||--o{ storage_facility_crops : "accepted by"
  storage_facilities ||--o{ storage_allocations : holds
  harvest_lots ||--o{ storage_allocations : "stored as"
  organizations ||--o{ vehicles : owns
  matches ||--o{ shipments : "moved by"
  storage_allocations ||--o{ shipments : "in or out"
  shipments ||--o{ shipment_assignments : "carried under"
  vehicles ||--o{ shipment_assignments : carries
  shipments ||--o{ shipment_events : history
  profiles ||--o{ notifications : receives
```

`locations` and `crops` are referenced by most tables and omitted for readability.

**Reading the model.** A lot can take part in many matches, and a requirement can be filled by many matches. That many-to-many link is what makes partial quantities work: a buyer needing 500 maund can have three confirmed matches with three farmers. A match can need several shipments when one vehicle is too small. A stored lot has up to two legs: farm to storage, then storage to buyer.

## 4. Enumerated types

```sql
create schema if not exists private;

create type public.user_role as enum ('admin','agent','buyer','storage_provider','transport_provider');
create type public.org_status as enum ('pending','approved','suspended');
create type public.app_locale as enum ('en','ur','ur-Latn');
create type public.quantity_unit as enum ('kg','maund','tonne');
-- Declared worst to best, so "grade >= min_grade" works directly in SQL.
create type public.quality_grade as enum ('C','B','A');
create type public.lot_status as enum ('draft','available','withdrawn');
create type public.requirement_status as enum ('open','paused','closed');
create type public.delivery_mode as enum ('delivered','buyer_pickup');
create type public.match_status as enum ('proposed','confirmed','completed','declined','cancelled','delivery_failed');
create type public.decision as enum ('pending','accepted','declined');
create type public.consent_method as enum ('in_person','phone_call','voice_message');
create type public.storage_type as enum ('ambient','ventilated','cold');
create type public.facility_status as enum ('active','inactive');
create type public.allocation_status as enum ('requested','approved','declined','released','cancelled');
create type public.vehicle_type as enum ('pickup','mini_truck','medium_truck','large_truck','trailer');
create type public.vehicle_status as enum ('available','unavailable');
create type public.shipment_status as enum ('pending','assigned','in_transit','delivered','cancelled');
create type public.shipment_leg as enum ('farm_to_buyer','farm_to_storage','storage_to_buyer');
```

## 5. Table reference

Generated from the executed schema.

### 5.1 `locations`

**Purpose.** Towns the platform knows, with names in three languages and approximate coordinates. Every place in the system points here, so an invalid location cannot be stored.

**Relationships.** Referenced by organizations, farms, lots, requirements, facilities, vehicles and shipments.

| Column | Type | Null | Default |
|---|---|---|---|
| `code` | text | no |  |
| `name_en` | text | no |  |
| `name_ur` | text | no |  |
| `name_roman` | text | no |  |
| `province` | text | no | `'Punjab'` |
| `latitude` | numeric(8,5) | no |  |
| `longitude` | numeric(8,5) | no |  |
| `is_active` | boolean | no | `true` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (code)`
- Check: `CHECK ((code ~ '^[a-z0-9_]+$'))`
- Check: `CHECK (((latitude >= (23)) AND (latitude <= (38))))`
- Check: `CHECK (((longitude >= (60)) AND (longitude <= (78))))`

**Indexes.** Those created by the keys above.

**RLS policies.** insert: admin inserts locations; select: locations are public; update: admin updates locations.

### 5.2 `crops`

**Purpose.** Crops with names in three languages, loss rates and storage needs used by the matching engine.

**Relationships.** Referenced by lots, requirements, facility crops, allocations and shipments.

| Column | Type | Null | Default |
|---|---|---|---|
| `code` | text | no |  |
| `name_en` | text | no |  |
| `name_ur` | text | no |  |
| `name_roman` | text | no |  |
| `transit_loss_pct_per_day` | numeric(5,2) | no |  |
| `storage_loss_pct_per_day` | numeric(5,2) | no |  |
| `max_days_unstored` | smallint | no |  |
| `preferred_storage` | storage_type | no |  |
| `is_active` | boolean | no | `true` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (code)`
- Check: `CHECK ((code ~ '^[a-z0-9_]+$'))`
- Check: `CHECK ((max_days_unstored >= 0))`
- Check: `CHECK (((storage_loss_pct_per_day >= (0)) AND (storage_loss_pct_per_day <= (100))))`
- Check: `CHECK (((transit_loss_pct_per_day >= (0)) AND (transit_loss_pct_per_day <= (100))))`

**Indexes.** Those created by the keys above.

**RLS policies.** insert: admin inserts crops; select: crops are public; update: admin updates crops.

### 5.3 `matching_assumptions`

**Purpose.** One row of cost and distance assumptions. Administrators can change it without a deployment.

**Relationships.** None. Single row, `id = 1`.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | smallint | no | `1` |
| `road_factor` | numeric(4,2) | no | `1.30` |
| `min_haul_km` | numeric(6,1) | no | `10` |
| `average_speed_kmh` | numeric(5,1) | no | `35` |
| `fallback_rate_per_tonne_km` | numeric(10,2) | no | `25` |
| `handling_cost_per_kg` | numeric(10,4) | no | `0.75` |
| `commission_pct` | numeric(5,2) | no | `2.50` |
| `max_loss_pct` | numeric(5,2) | no | `60` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Check: `CHECK ((average_speed_kmh > (0)))`
- Check: `CHECK (((commission_pct >= (0)) AND (commission_pct <= (100))))`
- Check: `CHECK ((fallback_rate_per_tonne_km > (0)))`
- Check: `CHECK ((handling_cost_per_kg >= (0)))`
- Check: `CHECK ((id = 1))`
- Check: `CHECK (((max_loss_pct >= (0)) AND (max_loss_pct <= (100))))`
- Check: `CHECK ((min_haul_km > (0)))`
- Check: `CHECK ((road_factor >= (1)))`

**Indexes.** Those created by the keys above.

**RLS policies.** select: members read assumptions; update: admin updates assumptions.

### 5.4 `organizations`

**Purpose.** A business on the platform. `kind` equals the role of its members. Only approved organizations appear in the market.

**Relationships.** Has many profiles, farmers, lots, requirements, facilities and vehicles.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `name` | text | no |  |
| `kind` | user_role | no |  |
| `status` | org_status | no | `'pending'` |
| `location_code` | text | yes |  |
| `contact_phone` | text | yes |  |
| `is_sample` | boolean | no | `false` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (location_code) REFERENCES locations(code)`
- Check: `CHECK ((contact_phone ~ '^\+?[0-9]{10,15}$'))`
- Check: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120)))`

**Indexes.** `organizations_status_idx` (status, kind)

**RLS policies.** select: read own, approved or all as admin; update: members update own organization.

### 5.5 `profiles`

**Purpose.** One row per signed-in user, created by a trigger at sign-up. Holds the role used for all authorization.

**Relationships.** One to one with `auth.users`, belongs to one organization.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no |  |
| `organization_id` | uuid | no |  |
| `role` | user_role | no |  |
| `full_name` | text | no |  |
| `phone` | text | yes |  |
| `preferred_locale` | app_locale | no | `'en'` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Check: `CHECK (((char_length(full_name) >= 2) AND (char_length(full_name) <= 120)))`
- Check: `CHECK ((phone ~ '^\+?[0-9]{10,15}$'))`

**Indexes.** `profiles_org_idx` (organization_id)

**RLS policies.** select: read own organization's profiles; update: update own profile.

### 5.6 `farmers`

**Purpose.** People an agent represents. No platform account, no login. Archived instead of deleted, because sales refer to them.

**Relationships.** Belongs to an agent organization, has many farms.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `full_name` | text | no |  |
| `phone` | text | yes |  |
| `preferred_locale` | app_locale | no | `'ur'` |
| `notes` | text | yes |  |
| `is_sample` | boolean | no | `false` |
| `archived_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Unique: `UNIQUE (id, organization_id)`
- Check: `CHECK (((char_length(full_name) >= 2) AND (char_length(full_name) <= 120)))`
- Check: `CHECK ((char_length(notes) <= 1000))`
- Check: `CHECK ((phone ~ '^\+?[0-9]{10,15}$'))`

**Indexes.** `farmers_org_idx` (organization_id) WHERE (archived_at IS NULL)

**RLS policies.** insert: agent adds farmers; select: agent reads own farmers; update: agent edits own farmers.

### 5.7 `farms`

**Purpose.** Where a farmer grows. Town-level location in version 1.

**Relationships.** Belongs to a farmer. The composite key guarantees farmer and farm share an organization.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `farmer_id` | uuid | no |  |
| `location_code` | text | no |  |
| `village` | text | yes |  |
| `area_acres` | numeric(8,2) | yes |  |
| `archived_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (farmer_id, organization_id) REFERENCES farmers(id, organization_id)`
- Foreign key: `FOREIGN KEY (location_code) REFERENCES locations(code)`
- Unique: `UNIQUE (id, farmer_id, organization_id)`
- Check: `CHECK ((area_acres > (0)))`
- Check: `CHECK ((char_length(village) <= 120))`

**Indexes.** `farms_farmer_idx` (farmer_id)

**RLS policies.** insert: agent adds farms; select: agent reads own farms; update: agent edits own farms.

### 5.8 `harvest_lots`

**Purpose.** A quantity of one crop that can be sold. Contains only facts buyers may see. Quantity is always kilograms.

**Relationships.** Has one private half, many matches, allocations and shipments.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `crop_code` | text | no |  |
| `location_code` | text | no |  |
| `quantity_total_kg` | numeric(12,3) | no |  |
| `quantity_committed_kg` | numeric(12,3) | no | `0` |
| `quantity_available_kg` | numeric(12,3) | yes | `generated: (quantity_total_kg - quantity_committed_kg)` |
| `display_unit` | quantity_unit | no | `'maund'` |
| `grade` | quality_grade | no |  |
| `harvest_date` | date | no |  |
| `status` | lot_status | no | `'draft'` |
| `is_sample` | boolean | no | `false` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (crop_code) REFERENCES crops(code)`
- Foreign key: `FOREIGN KEY (location_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Unique: `UNIQUE (id, organization_id)`
- Check: `CHECK ((quantity_total_kg > (0)))`
- Check: `CHECK (((quantity_committed_kg >= (0)) AND (quantity_committed_kg <= quantity_total_kg)))` (`lot_commitment_within_total`)

**Indexes.** `lots_org_idx` (organization_id, created_at DESC); `lots_market_idx` (crop_code, grade) WHERE (status = 'available')

**RLS policies.** select: read own, market or matched lots. No direct writes; changes go through functions or the seed script.

### 5.9 `harvest_lot_private`

**Purpose.** The half buyers must never see: farmer, farm, minimum price, notes.

**Relationships.** One to one with `harvest_lots`.

| Column | Type | Null | Default |
|---|---|---|---|
| `lot_id` | uuid | no |  |
| `organization_id` | uuid | no |  |
| `farmer_id` | uuid | no |  |
| `farm_id` | uuid | no |  |
| `min_price_per_kg` | numeric(14,5) | yes |  |
| `notes` | text | yes |  |

**Keys and constraints**

- Primary key: `PRIMARY KEY (lot_id)`
- Foreign key: `FOREIGN KEY (farm_id, farmer_id, organization_id) REFERENCES farms(id, farmer_id, organization_id)`
- Foreign key: `FOREIGN KEY (lot_id, organization_id) REFERENCES harvest_lots(id, organization_id) ON DELETE CASCADE`
- Check: `CHECK ((min_price_per_kg > (0)))`
- Check: `CHECK ((char_length(notes) <= 1000))`

**Indexes.** `lot_private_farmer_idx` (farmer_id)

**RLS policies.** select: agent reads own lot details. No direct writes; changes go through functions or the seed script.

### 5.10 `buyer_requirements`

**Purpose.** What a buyer wants, at what grade, price, place and time.

**Relationships.** Belongs to a buyer organization, has many matches.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `crop_code` | text | no |  |
| `quantity_required_kg` | numeric(12,3) | no |  |
| `quantity_committed_kg` | numeric(12,3) | no | `0` |
| `quantity_remaining_kg` | numeric(12,3) | yes | `generated: (quantity_required_kg - quantity_committed_kg)` |
| `min_lot_kg` | numeric(12,3) | no | `1` |
| `display_unit` | quantity_unit | no | `'maund'` |
| `min_grade` | quality_grade | no |  |
| `offered_price_per_kg` | numeric(14,5) | no |  |
| `delivery_location_code` | text | no |  |
| `delivery_mode` | delivery_mode | no | `'delivered'` |
| `max_distance_km` | numeric(6,1) | yes |  |
| `needed_from` | date | no |  |
| `purchase_deadline` | date | no |  |
| `notes` | text | yes |  |
| `status` | requirement_status | no | `'open'` |
| `is_sample` | boolean | no | `false` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (crop_code) REFERENCES crops(code)`
- Foreign key: `FOREIGN KEY (delivery_location_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Check: `CHECK ((max_distance_km > (0)))`
- Check: `CHECK ((min_lot_kg > (0)))`
- Check: `CHECK ((char_length(notes) <= 1000))`
- Check: `CHECK ((offered_price_per_kg > (0)))`
- Check: `CHECK ((quantity_required_kg > (0)))`
- Check: `CHECK (((quantity_committed_kg >= (0)) AND (quantity_committed_kg <= quantity_required_kg)))` (`requirement_commitment_within_total`)
- Check: `CHECK ((purchase_deadline >= needed_from))` (`requirement_dates`)
- Check: `CHECK ((min_lot_kg <= quantity_required_kg))` (`requirement_min_lot_within_total`)

**Indexes.** `requirements_org_idx` (organization_id, created_at DESC); `requirements_market_idx` (crop_code, purchase_deadline) WHERE (status = 'open')

**RLS policies.** insert: buyer adds requirements; select: read own, market or matched requirements; update: buyer edits own requirements.

### 5.11 `storage_facilities`

**Purpose.** A storage site. Available capacity is total, minus space used outside HarvestLink, minus space reserved here.

**Relationships.** Belongs to a storage provider, has many supported crops and allocations.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `name` | text | no |  |
| `location_code` | text | no |  |
| `storage_type` | storage_type | no |  |
| `capacity_total_kg` | numeric(14,3) | no |  |
| `capacity_external_kg` | numeric(14,3) | no | `0` |
| `capacity_reserved_kg` | numeric(14,3) | no | `0` |
| `capacity_available_kg` | numeric(14,3) | yes | `generated: ((capacity_total_kg - capacity_external_kg) - capacity_reserved_kg)` |
| `rate_per_kg_day` | numeric(12,5) | no |  |
| `contact_phone` | text | yes |  |
| `status` | facility_status | no | `'active'` |
| `is_sample` | boolean | no | `false` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (location_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Check: `CHECK (((capacity_external_kg + capacity_reserved_kg) <= capacity_total_kg))` (`facility_capacity_not_exceeded`)
- Check: `CHECK ((capacity_external_kg >= (0)))`
- Check: `CHECK ((capacity_reserved_kg >= (0)))`
- Check: `CHECK ((capacity_total_kg > (0)))`
- Check: `CHECK ((contact_phone ~ '^\+?[0-9]{10,15}$'))`
- Check: `CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120)))`
- Check: `CHECK ((rate_per_kg_day >= (0)))`

**Indexes.** `facilities_org_idx` (organization_id)

**RLS policies.** insert: provider adds facilities; select: read own, active or used facilities; update: provider edits own facilities.

### 5.12 `storage_facility_crops`

**Purpose.** Which crops a facility accepts.

**Relationships.** Join table between facilities and crops.

| Column | Type | Null | Default |
|---|---|---|---|
| `facility_id` | uuid | no |  |
| `crop_code` | text | no |  |

**Keys and constraints**

- Primary key: `PRIMARY KEY (facility_id, crop_code)`
- Foreign key: `FOREIGN KEY (crop_code) REFERENCES crops(code)`
- Foreign key: `FOREIGN KEY (facility_id) REFERENCES storage_facilities(id) ON DELETE CASCADE`

**Indexes.** `facility_crops_crop_idx` (crop_code)

**RLS policies.** delete: provider removes facility crops; insert: provider adds facility crops; select: facility crops follow facility.

### 5.13 `matches`

**Purpose.** A proposed or agreed sale between one lot and one requirement. Seen by both parties.

**Relationships.** Links a lot and a requirement, has one private half, events, feedback, allocations and shipments.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `lot_id` | uuid | no |  |
| `requirement_id` | uuid | no |  |
| `agent_org_id` | uuid | no |  |
| `buyer_org_id` | uuid | no |  |
| `initiated_by` | user_role | no |  |
| `quantity_kg` | numeric(12,3) | no |  |
| `price_per_kg` | numeric(14,5) | no |  |
| `farmer_decision` | decision | no | `'pending'` |
| `buyer_decision` | decision | no | `'pending'` |
| `status` | match_status | no | `'proposed'` |
| `delivered_kg` | numeric(12,3) | yes |  |
| `confirmed_at` | timestamptz | yes |  |
| `completed_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (agent_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (buyer_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (lot_id) REFERENCES harvest_lots(id)`
- Foreign key: `FOREIGN KEY (requirement_id) REFERENCES buyer_requirements(id)`
- Check: `CHECK (((status <> ALL (ARRAY['confirmed', 'completed'])) OR ((farmer_decision = 'accepted') AND (buyer_decision = 'accepted'))))` (`farmer_must_accept_before_sale`)
- Check: `CHECK ((delivered_kg >= (0)))`
- Check: `CHECK ((initiated_by = ANY (ARRAY['agent', 'buyer'])))`
- Check: `CHECK ((price_per_kg > (0)))`
- Check: `CHECK ((quantity_kg > (0)))`

**Indexes.** `matches_agent_idx` (agent_org_id, status); `matches_buyer_idx` (buyer_org_id, status); `matches_lot_idx` (lot_id); `matches_requirement_idx` (requirement_id); `matches_one_open_pair` unique (lot_id, requirement_id) WHERE (status = 'proposed')

**RLS policies.** select: parties read matches. No direct writes; changes go through functions or the seed script.

### 5.14 `match_private`

**Purpose.** The agent-side half: the estimate shown to the farmer, how consent was given, and confirmed costs. Buyers never see it.

**Relationships.** One to one with `matches`.

| Column | Type | Null | Default |
|---|---|---|---|
| `match_id` | uuid | no |  |
| `agent_org_id` | uuid | no |  |
| `engine_version` | text | yes |  |
| `estimate` | jsonb | yes |  |
| `consent_method` | consent_method | yes |  |
| `consent_note` | text | yes |  |
| `consent_recorded_by` | uuid | yes |  |
| `consent_recorded_at` | timestamptz | yes |  |
| `confirmed_transport_cost` | numeric(14,2) | yes |  |
| `confirmed_storage_cost` | numeric(14,2) | yes |  |
| `confirmed_other_cost` | numeric(14,2) | yes |  |

**Keys and constraints**

- Primary key: `PRIMARY KEY (match_id)`
- Foreign key: `FOREIGN KEY (agent_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (consent_recorded_by) REFERENCES profiles(id)`
- Foreign key: `FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE`
- Check: `CHECK ((confirmed_other_cost >= (0)))`
- Check: `CHECK ((confirmed_storage_cost >= (0)))`
- Check: `CHECK ((confirmed_transport_cost >= (0)))`
- Check: `CHECK ((char_length(consent_note) <= 1000))`

**Indexes.** Those created by the keys above.

**RLS policies.** select: agent reads private match figures. No direct writes; changes go through functions or the seed script.

### 5.15 `match_events`

**Purpose.** Append-only history of a negotiation.

**Relationships.** Belongs to a match.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | bigint | no | `identity` |
| `match_id` | uuid | no |  |
| `event` | text | no |  |
| `actor_id` | uuid | yes |  |
| `actor_role` | user_role | yes |  |
| `price_per_kg` | numeric(14,5) | yes |  |
| `quantity_kg` | numeric(12,3) | yes |  |
| `reason` | text | yes |  |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (actor_id) REFERENCES profiles(id)`
- Foreign key: `FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE`
- Check: `CHECK ((char_length(reason) <= 500))`

**Indexes.** `match_events_match_idx` (match_id, created_at)

**RLS policies.** select: match events follow match. No direct writes; changes go through functions or the seed script.

### 5.16 `match_feedback`

**Purpose.** One rating per party after completion.

**Relationships.** Belongs to a match and an organization.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `match_id` | uuid | no |  |
| `organization_id` | uuid | no |  |
| `rating` | smallint | no |  |
| `comment` | text | yes |  |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Unique: `UNIQUE (match_id, organization_id)`
- Check: `CHECK ((char_length(comment) <= 1000))`
- Check: `CHECK (((rating >= 1) AND (rating <= 5)))`

**Indexes.** Those created by the keys above.

**RLS policies.** insert: parties rate completed matches; select: match feedback follows match.

### 5.17 `storage_allocations`

**Purpose.** Space requested or held for a lot. The charge is copied at request time, so later price changes do not rewrite history.

**Relationships.** Links a facility and a lot, optionally a match.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `facility_id` | uuid | no |  |
| `storage_org_id` | uuid | no |  |
| `agent_org_id` | uuid | no |  |
| `lot_id` | uuid | no |  |
| `match_id` | uuid | yes |  |
| `crop_code` | text | no |  |
| `quantity_kg` | numeric(12,3) | no |  |
| `start_date` | date | no |  |
| `end_date` | date | no |  |
| `rate_per_kg_day` | numeric(12,5) | no |  |
| `status` | allocation_status | no | `'requested'` |
| `decided_at` | timestamptz | yes |  |
| `released_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (agent_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (crop_code) REFERENCES crops(code)`
- Foreign key: `FOREIGN KEY (facility_id) REFERENCES storage_facilities(id)`
- Foreign key: `FOREIGN KEY (lot_id) REFERENCES harvest_lots(id)`
- Foreign key: `FOREIGN KEY (match_id) REFERENCES matches(id)`
- Foreign key: `FOREIGN KEY (storage_org_id) REFERENCES organizations(id)`
- Check: `CHECK ((end_date > start_date))` (`allocation_dates`)
- Check: `CHECK ((quantity_kg > (0)))`
- Check: `CHECK ((rate_per_kg_day >= (0)))`

**Indexes.** `allocations_facility_idx` (facility_id, status); `allocations_agent_idx` (agent_org_id, status); `allocations_storage_org_idx` (storage_org_id, status); `allocations_lot_idx` (lot_id)

**RLS policies.** select: parties read allocations. No direct writes; changes go through functions or the seed script.

### 5.18 `vehicles`

**Purpose.** A vehicle with capacity, rate and base town.

**Relationships.** Belongs to a transport provider, has many assignments.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `organization_id` | uuid | no |  |
| `registration_number` | text | no |  |
| `vehicle_type` | vehicle_type | no |  |
| `capacity_kg` | numeric(12,3) | no |  |
| `base_location_code` | text | no |  |
| `rate_per_km` | numeric(10,2) | no |  |
| `base_charge` | numeric(12,2) | no | `0` |
| `is_refrigerated` | boolean | no | `false` |
| `status` | vehicle_status | no | `'available'` |
| `is_sample` | boolean | no | `false` |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (base_location_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (organization_id) REFERENCES organizations(id)`
- Unique: `UNIQUE (registration_number)`
- Check: `CHECK ((base_charge >= (0)))`
- Check: `CHECK ((capacity_kg > (0)))`
- Check: `CHECK ((rate_per_km > (0)))`
- Check: `CHECK (((char_length(registration_number) >= 3) AND (char_length(registration_number) <= 20)))`

**Indexes.** `vehicles_org_idx` (organization_id); `vehicles_market_idx` (capacity_kg) WHERE (status = 'available')

**RLS policies.** insert: transporter adds vehicles; select: read own, available or used vehicles; update: transporter edits own vehicles.

### 5.19 `shipments`

**Purpose.** One vehicle load on one leg of a journey. A large sale has several shipments.

**Relationships.** Belongs to a lot, and to a match, an allocation or both, depending on the leg.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `leg` | shipment_leg | no | `'farm_to_buyer'` |
| `lot_id` | uuid | no |  |
| `match_id` | uuid | yes |  |
| `allocation_id` | uuid | yes |  |
| `agent_org_id` | uuid | no |  |
| `buyer_org_id` | uuid | yes |  |
| `transport_org_id` | uuid | yes |  |
| `crop_code` | text | no |  |
| `quantity_kg` | numeric(12,3) | no |  |
| `origin_code` | text | no |  |
| `destination_code` | text | no |  |
| `pickup_date` | date | no |  |
| `status` | shipment_status | no | `'pending'` |
| `delivered_kg` | numeric(12,3) | yes |  |
| `assigned_at` | timestamptz | yes |  |
| `departed_at` | timestamptz | yes |  |
| `delivered_at` | timestamptz | yes |  |
| `cancelled_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |
| `updated_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (agent_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (allocation_id) REFERENCES storage_allocations(id)`
- Foreign key: `FOREIGN KEY (buyer_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (crop_code) REFERENCES crops(code)`
- Foreign key: `FOREIGN KEY (destination_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (lot_id) REFERENCES harvest_lots(id)`
- Foreign key: `FOREIGN KEY (match_id) REFERENCES matches(id)`
- Foreign key: `FOREIGN KEY (origin_code) REFERENCES locations(code)`
- Foreign key: `FOREIGN KEY (transport_org_id) REFERENCES organizations(id)`
- Check: `CHECK ((((leg = 'farm_to_buyer') AND (match_id IS NOT NULL) AND (allocation_id IS NULL)) OR ((leg = 'farm_to_storage') AND (allocation_id IS NOT NULL)) OR ((leg = 'storage_to_buyer') AND (match_id IS NOT NULL) AND (allocation_id IS NOT NULL))))` (`shipment_leg_links`)
- Check: `CHECK (((status <> ALL (ARRAY['assigned', 'in_transit', 'delivered'])) OR (transport_org_id IS NOT NULL)))` (`shipment_transporter_present`)
- Check: `CHECK (((delivered_kg >= (0)) AND (delivered_kg <= quantity_kg)))`
- Check: `CHECK ((quantity_kg > (0)))`

**Indexes.** `shipments_agent_idx` (agent_org_id, status); `shipments_buyer_idx` (buyer_org_id, status); `shipments_transport_idx` (transport_org_id, status); `shipments_match_idx` (match_id); `shipments_allocation_idx` (allocation_id)

**RLS policies.** select: parties read shipments. No direct writes; changes go through functions or the seed script.

### 5.20 `shipment_assignments`

**Purpose.** Which vehicle carries a shipment, including past assignments. Two partial unique indexes prevent double booking.

**Relationships.** Links a shipment and a vehicle.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `shipment_id` | uuid | no |  |
| `vehicle_id` | uuid | no |  |
| `transport_org_id` | uuid | no |  |
| `registration_number` | text | no |  |
| `pickup_date` | date | no |  |
| `is_active` | boolean | no | `true` |
| `assigned_by` | uuid | yes |  |
| `ended_reason` | text | yes |  |
| `ended_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (assigned_by) REFERENCES profiles(id)`
- Foreign key: `FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE`
- Foreign key: `FOREIGN KEY (transport_org_id) REFERENCES organizations(id)`
- Foreign key: `FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)`
- Check: `CHECK ((char_length(ended_reason) <= 500))`

**Indexes.** `assignment_one_active_vehicle` unique (shipment_id) WHERE is_active; `assignment_vehicle_day` unique (vehicle_id, pickup_date) WHERE is_active; `assignments_vehicle_idx` (vehicle_id)

**RLS policies.** select: assignments follow shipment. No direct writes; changes go through functions or the seed script.

### 5.21 `shipment_events`

**Purpose.** Append-only status history with time and actor.

**Relationships.** Belongs to a shipment.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | bigint | no | `identity` |
| `shipment_id` | uuid | no |  |
| `from_status` | shipment_status | yes |  |
| `to_status` | shipment_status | no |  |
| `actor_id` | uuid | yes |  |
| `note` | text | yes |  |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (actor_id) REFERENCES profiles(id)`
- Foreign key: `FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE`
- Check: `CHECK ((char_length(note) <= 500))`

**Indexes.** `shipment_events_idx` (shipment_id, created_at)

**RLS policies.** select: shipment events follow shipment. No direct writes; changes go through functions or the seed script.

### 5.22 `notifications`

**Purpose.** Messages for one user. Stores a code and parameters, never translated text.

**Relationships.** Belongs to a profile.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |
| `user_id` | uuid | no |  |
| `code` | text | no |  |
| `params` | jsonb | no | `'{}'` |
| `href` | text | yes |  |
| `read_at` | timestamptz | yes |  |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`
- Foreign key: `FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`

**Indexes.** `notifications_user_idx` (user_id, created_at DESC)

**RLS policies.** select: read own notifications; update: mark own notifications read.

### 5.23 `audit_logs`

**Purpose.** Permanent record of sensitive actions. Written only by database functions.

**Relationships.** No foreign keys, so the record survives deletions.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | bigint | no | `identity` |
| `actor_id` | uuid | yes |  |
| `action` | text | no |  |
| `entity` | text | no |  |
| `entity_id` | uuid | yes |  |
| `details` | jsonb | no | `'{}'` |
| `created_at` | timestamptz | no | `now()` |

**Keys and constraints**

- Primary key: `PRIMARY KEY (id)`

**Indexes.** `audit_entity_idx` (entity, entity_id)

**RLS policies.** select: admin reads audit log. No direct writes; changes go through functions or the seed script.


## 6. Migration strategy

Migrations are ordered SQL files in `supabase/migrations/`, committed to Git, and the only way the schema changes.

| Order | File name suffix | Source |
|---|---|---|
| 1 | `_types.sql` | Section 4 of this document |
| 2 | `_tables.sql` | Appendix A |
| 3 | `_indexes.sql` | Appendix B |
| 4 | `_helpers.sql` | DATABASE_RLS_SECURITY, Appendix A |
| 5 | `_harvest_match_functions.sql` | BUSINESS_LOGIC_AND_MATCHING, Appendix A |
| 6 | `_logistics_functions.sql` | BUSINESS_LOGIC_AND_MATCHING, Appendix B |
| 7 | `_public_functions.sql` | API_AND_SERVER_ACTIONS, Appendix A |
| 8 | `_rls.sql` | DATABASE_RLS_SECURITY, Appendix B |
| 9 | `_grants.sql` | DATABASE_RLS_SECURITY, Appendix C |
| 10 | `_reference_data.sql` | SAMPLE_DATA_AND_DEMO, section 3 |
| 11 | `_realtime.sql` | `alter publication supabase_realtime add table public.notifications;` |

Workflow:

```bash
npx supabase migration new types          # creates a timestamped file
npx supabase db push --remote --dry-run   # review
npx supabase db push --remote             # apply to the linked project
npx supabase gen types --lang typescript --remote > src/lib/supabase/database.types.ts
```

Rules:
1. Never edit a migration after it has been applied to a shared project. Write a new one.
2. Never change the hosted schema in the dashboard. It bypasses history and later pushes fail.
3. One person pushes at a time.
4. A new table needs, in the same migration: RLS enabled, policies, explicit grants, indexes on foreign keys that are queried, and a test.
5. A new function needs `set search_path = ''`, qualified names, and an explicit `grant execute`. New functions are executable by everyone by default in PostgreSQL, so also revoke from `public` and `anon`.
6. Destructive changes (drop, type change, `db reset --remote`) need written approval from a team member and a backup.
7. Adding a value to an enum must be in its own migration before the one that uses it.

Undo is another migration that reverses the change. If the development project becomes unusable, reset it with approval and run the seed again.

## Appendix A: tables

```sql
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
```

## Appendix B: indexes

```sql
create index profiles_org_idx on public.profiles (organization_id);
create index organizations_status_idx on public.organizations (status, kind);
create index farmers_org_idx on public.farmers (organization_id) where archived_at is null;
create index farms_farmer_idx on public.farms (farmer_id);
create index lots_org_idx on public.harvest_lots (organization_id, created_at desc);
create index lots_market_idx on public.harvest_lots (crop_code, grade) where status = 'available';
create index lot_private_farmer_idx on public.harvest_lot_private (farmer_id);
create index requirements_org_idx on public.buyer_requirements (organization_id, created_at desc);
create index requirements_market_idx on public.buyer_requirements (crop_code, purchase_deadline) where status = 'open';
create index facilities_org_idx on public.storage_facilities (organization_id);
create index facility_crops_crop_idx on public.storage_facility_crops (crop_code);
create index matches_agent_idx on public.matches (agent_org_id, status);
create index matches_buyer_idx on public.matches (buyer_org_id, status);
create index matches_lot_idx on public.matches (lot_id);
create index matches_requirement_idx on public.matches (requirement_id);
-- One live conversation per lot and requirement: blocks duplicate proposals.
create unique index matches_one_open_pair on public.matches (lot_id, requirement_id) where status = 'proposed';
create index match_events_match_idx on public.match_events (match_id, created_at);
create index allocations_facility_idx on public.storage_allocations (facility_id, status);
create index allocations_agent_idx on public.storage_allocations (agent_org_id, status);
create index allocations_storage_org_idx on public.storage_allocations (storage_org_id, status);
create index allocations_lot_idx on public.storage_allocations (lot_id);
create index vehicles_org_idx on public.vehicles (organization_id);
create index vehicles_market_idx on public.vehicles (capacity_kg) where status = 'available';
create index shipments_agent_idx on public.shipments (agent_org_id, status);
create index shipments_buyer_idx on public.shipments (buyer_org_id, status);
create index shipments_transport_idx on public.shipments (transport_org_id, status);
create index shipments_match_idx on public.shipments (match_id);
create index shipments_allocation_idx on public.shipments (allocation_id);
-- One active vehicle per shipment, one active shipment per vehicle per day.
create unique index assignment_one_active_vehicle on public.shipment_assignments (shipment_id) where is_active;
create unique index assignment_vehicle_day on public.shipment_assignments (vehicle_id, pickup_date) where is_active;
create index assignments_vehicle_idx on public.shipment_assignments (vehicle_id);
create index shipment_events_idx on public.shipment_events (shipment_id, created_at);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index audit_entity_idx on public.audit_logs (entity, entity_id);
```
