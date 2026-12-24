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
create type public.match_status as enum ('proposed','confirmed','completed','declined','cancelled');
create type public.decision as enum ('pending','accepted','declined');
create type public.consent_method as enum ('in_person','phone_call','voice_message');
create type public.storage_type as enum ('ambient','ventilated','cold');
create type public.facility_status as enum ('active','inactive');
create type public.allocation_status as enum ('requested','approved','declined','released','cancelled');
create type public.vehicle_type as enum ('pickup','mini_truck','medium_truck','large_truck','trailer');
create type public.vehicle_status as enum ('available','unavailable');
create type public.shipment_status as enum ('pending','assigned','in_transit','delivered','cancelled');
create type public.shipment_leg as enum ('farm_to_buyer','farm_to_storage','storage_to_buyer');
