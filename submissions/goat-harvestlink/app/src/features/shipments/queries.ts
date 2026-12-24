import "server-only";
import { z } from "zod";
import { createDistance } from "@/features/matching/engine/distance";
import { vehicleCost } from "@/features/matching/engine/costs";
import { getAssumptions } from "@/features/matching/queries";
import type { Named } from "@/features/reference/queries";
import {
  listAvailableVehicles,
  type AvailableVehicle,
} from "@/features/vehicles/queries";
import { pakistanDay } from "@/lib/dates";
import { roundRupees } from "@/lib/money";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { planRoutes, type Leg, type RoutePlan } from "./plan";
import type { ShipmentView } from "./schema";

const names = "code, name_en, name_ur, name_roman";
const place = `${names}, latitude, longitude` as const;
type Place = Named & { latitude: number; longitude: number };

const columns =
  `id, leg, match_id, allocation_id, quantity_kg, delivered_kg, pickup_date, status, created_at, crop:crops(${names}), origin:locations!shipments_origin_code_fkey(${place}), destination:locations!shipments_destination_code_fkey(${place}), agent:organizations!shipments_agent_org_id_fkey(name, contact_phone), carrier:organizations!shipments_transport_org_id_fkey(name, contact_phone), lot:harvest_lots(is_sample, display_unit), booking:storage_allocations(facility:storage_facilities(name)), assignments:shipment_assignments(registration_number, is_active, ended_reason, vehicle:vehicles(is_sample))` as const;

type Contact = { name: string; contact_phone: string | null };
export type Shipment = {
  id: string;
  leg: Leg;
  match_id: string | null;
  allocation_id: string | null;
  quantity_kg: number;
  delivered_kg: number | null;
  pickup_date: string;
  status: Enums<"shipment_status">;
  created_at: string;
  crop: Named;
  origin: Place;
  destination: Place;
  agent: Contact | null;
  /** Null without a vehicle, or when that business was suspended. */
  carrier: Contact | null;
  /** A transporter cannot read the harvest. */
  lot: { is_sample: boolean; display_unit: Enums<"quantity_unit"> } | null;
  /** Only the agent can read the store. */
  booking: { facility: { name: string } | null } | null;
  assignments: {
    registration_number: string;
    is_active: boolean;
    ended_reason: string | null;
    vehicle: { is_sample: boolean } | null;
  }[];
};

/** The vehicle that carries or carried the load. */
export function getRegistration({ assignments }: Shipment): string | null {
  const used = assignments.find(
    ({ is_active, ended_reason }) => is_active || ended_reason === "delivered",
  );
  return used?.registration_number ?? null;
}

export function isSampleShipment({ lot, assignments }: Shipment): boolean {
  return Boolean(lot?.is_sample || assignments.some(({ vehicle }) => vehicle?.is_sample));
}

export type ShipmentReader = {
  role: "agent" | "buyer" | "transport_provider";
  organizationId: string;
};
const ownColumn = {
  agent: "agent_org_id",
  buyer: "buyer_org_id",
  transport_provider: "transport_org_id",
} as const;

export async function listShipments(
  { role, organizationId }: ShipmentReader,
  view: ShipmentView,
  page: number,
): Promise<Page<Shipment>> {
  const supabase = await createClient();
  let request = supabase
    .from("shipments")
    .select(columns, { count: "exact" })
    .eq(ownColumn[role], organizationId);
  if (view === "planned") request = request.in("status", ["pending", "assigned"]);
  else if (view !== "all") request = request.eq("status", view);
  return readPage<Shipment>(
    await request
      .order("status")
      .order("pickup_date")
      .order("id")
      .range(...pageRange(page)),
  );
}

export async function listSaleShipments(matchId: string): Promise<Shipment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shipments")
    .select(columns)
    .eq("match_id", matchId)
    .order("created_at");
  if (error) throw new Error(`Could not read the loads (${error.code})`);
  return data;
}

/** Null when it does not exist or belongs to others. */
export async function getShipment(
  { role, organizationId }: ShipmentReader,
  id: string,
): Promise<Shipment | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shipments")
    .select(columns)
    .eq(ownColumn[role], organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the load (${error.code})`);
  return data;
}

/** A transporter keeps old messages about loads that went to someone else. */
export async function wasOwnShipment(
  organizationId: string,
  id: string,
): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("shipment_assignments")
    .select("id", { count: "exact", head: true })
    .eq("transport_org_id", organizationId)
    .eq("shipment_id", id);
  if (error) throw new Error("Could not read the assignments");
  return (count ?? 0) > 0;
}

export type ShipmentEvent = {
  id: number;
  from_status: Enums<"shipment_status"> | null;
  to_status: Enums<"shipment_status">;
  note: string | null;
  created_at: string;
  /** Null when the person was removed. */
  actor_id: string | null;
  /** Only people of the reader's own organization have a name here. */
  actor: { full_name: string } | null;
};

export async function listShipmentEvents(id: string): Promise<ShipmentEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shipment_events")
    .select(
      "id, from_status, to_status, note, created_at, actor_id, actor:profiles(full_name)",
    )
    .eq("shipment_id", id)
    .order("id");
  if (error) throw new Error(`Could not read the history (${error.code})`);
  return data;
}

export type VehicleOption = AvailableVehicle & { cost: number };

/** Vehicles for one load, cheapest first. Those that are too small come separately. */
export async function listVehicleOptions(
  shipment: Pick<Shipment, "origin" | "destination" | "quantity_kg" | "pickup_date">,
): Promise<{ fitting: VehicleOption[]; tooSmall: VehicleOption[] }> {
  const supabase = await createClient();
  const [vehicles, assumptions, busy] = await Promise.all([
    listAvailableVehicles(),
    getAssumptions(),
    // Only the agent's own bookings are visible. The database knows the others.
    supabase
      .from("shipment_assignments")
      .select("vehicle_id")
      .eq("is_active", true)
      .eq("pickup_date", shipment.pickup_date),
  ]);
  if (busy.error) throw new Error(`Could not read the assignments (${busy.error.code})`);
  const busyIds = new Set(busy.data.map(({ vehicle_id }) => vehicle_id));
  const { origin, destination, quantity_kg } = shipment;
  const distanceKm = createDistance(
    [origin, destination, ...vehicles.map(({ base }) => base)],
    assumptions,
  );
  const options = vehicles
    .filter(({ id }) => !busyIds.has(id))
    .map((vehicle) => ({
      ...vehicle,
      cost: roundRupees(
        vehicleCost(
          { ratePerKm: vehicle.rate_per_km, baseCharge: vehicle.base_charge },
          {
            trips: 1,
            repositionKm:
              vehicle.base.code === origin.code
                ? 0
                : distanceKm(vehicle.base.code, origin.code),
            roadKm: distanceKm(origin.code, destination.code),
          },
        ),
      ),
    }))
    .sort((a, b) => a.cost - b.cost || (a.id < b.id ? -1 : 1));
  return {
    fitting: options.filter(({ capacity_kg }) => capacity_kg >= quantity_kg),
    tooSmall: options.filter(({ capacity_kg }) => capacity_kg < quantity_kg),
  };
}

export type PlannedRoute = RoutePlan & {
  from: Named;
  to: Named;
  /** The store at one end of the road. */
  store: string | null;
  pickupDate: string;
};

export type ShipmentPlan = {
  crop: Named;
  unit: Enums<"quantity_unit">;
  isSample: boolean;
  buyer: string | null;
  routes: PlannedRoute[];
  largestVehicleKg: number;
};

const laterOf = (day: string, other: string) => (day > other ? day : other);

/** What a sale, or a booking without a sale, still needs. Null when it is not the agent's. */
export async function getShipmentPlan(
  organizationId: string,
  source: { matchId: string } | { allocationId: string },
): Promise<ShipmentPlan | null> {
  const supabase = await createClient();
  const [matchResult, bookingResult] = await Promise.all([
    "matchId" in source
      ? supabase
          .from("matches")
          .select(
            `id, lot_id, quantity_kg, requirement:buyer_requirements!inner(delivery_mode, needed_from, town:locations!inner(${names})), buyer:organizations!matches_buyer_org_id_fkey(name)`,
          )
          .eq("agent_org_id", organizationId)
          .eq("status", "confirmed")
          .eq("id", source.matchId)
          .maybeSingle()
      : null,
    "allocationId" in source
      ? supabase
          .from("storage_allocations")
          .select("lot_id")
          .eq("agent_org_id", organizationId)
          .eq("status", "approved")
          .eq("id", source.allocationId)
          .maybeSingle()
      : null,
  ]);
  if (matchResult?.error) {
    throw new Error(`Could not read the sale (${matchResult.error.code})`);
  }
  if (bookingResult?.error) {
    throw new Error(`Could not read the booking (${bookingResult.error.code})`);
  }
  const match = matchResult?.data;
  const lotId = match?.lot_id ?? bookingResult?.data?.lot_id;
  if (!lotId) return null;

  const [lot, bookings, shipments, vehicles] = await Promise.all([
    supabase
      .from("harvest_lots")
      .select(`display_unit, is_sample, crop:crops(${names}), town:locations(${names})`)
      .eq("id", lotId)
      .single(),
    supabase
      .from("storage_allocations")
      .select(
        `id, match_id, quantity_kg, start_date, match:matches(status), facility:storage_facilities!inner(name, town:locations!inner(${names}))`,
      )
      .eq("lot_id", lotId)
      .eq("status", "approved")
      .order("created_at"),
    supabase
      .from("shipments")
      .select("leg, match_id, allocation_id, quantity_kg, status")
      .eq("lot_id", lotId),
    listAvailableVehicles(),
  ]);
  if (lot.error) throw new Error(`Could not read the harvest (${lot.error.code})`);
  if (bookings.error) {
    throw new Error(`Could not read the bookings (${bookings.error.code})`);
  }
  if (shipments.error) {
    throw new Error(`Could not read the loads (${shipments.error.code})`);
  }
  const chosen =
    "allocationId" in source
      ? bookings.data.filter(({ id }) => id === source.allocationId)
      : bookings.data;
  const stores = new Map(chosen.map((booking) => [booking.id, booking]));
  const today = pakistanDay();
  const routes = planRoutes({
    sale: match
      ? {
          id: match.id,
          quantityKg: match.quantity_kg,
          isPickup: match.requirement.delivery_mode === "buyer_pickup",
        }
      : null,
    bookings: chosen.map(({ id, match_id, match: bookedFor, quantity_kg }) => ({
      id,
      // After a cancelled sale the goods in the store are free for another one.
      matchId: bookedFor?.status === "confirmed" ? match_id : null,
      quantityKg: quantity_kg,
    })),
    shipments: shipments.data.map((shipment) => ({
      leg: shipment.leg,
      matchId: shipment.match_id,
      allocationId: shipment.allocation_id,
      quantityKg: shipment.quantity_kg,
      isCancelled: shipment.status === "cancelled",
    })),
  });
  const farm = lot.data.town;
  return {
    crop: lot.data.crop,
    unit: lot.data.display_unit,
    isSample: lot.data.is_sample,
    buyer: match?.buyer?.name ?? null,
    largestVehicleKg: Math.max(0, ...vehicles.map(({ capacity_kg }) => capacity_kg)),
    routes: routes.flatMap((route): PlannedRoute[] => {
      const booking = route.allocationId ? stores.get(route.allocationId) : undefined;
      const from = route.leg === "storage_to_buyer" ? booking?.facility.town : farm;
      const to =
        route.leg === "farm_to_storage"
          ? booking?.facility.town
          : match?.requirement.town;
      if (!from || !to) return [];
      return [
        {
          ...route,
          from,
          to,
          store: booking?.facility.name ?? null,
          pickupDate: laterOf(
            today,
            route.leg === "farm_to_storage"
              ? (booking?.start_date ?? today)
              : (match?.requirement.needed_from ?? today),
          ),
        },
      ];
    }),
  };
}
