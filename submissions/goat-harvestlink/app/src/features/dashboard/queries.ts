import "server-only";
import { getNetComparison } from "@/features/matches/queries";
import { pakistanDay } from "@/lib/dates";
import type { Session } from "@/lib/auth/session";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type TaskKey =
  | "farmerDecisions"
  | "shipmentsWithoutVehicle"
  | "buyerDecisions"
  | "expiringRequirements"
  | "storageRequests"
  | "assignedLoads"
  | "loadsToDeliver"
  | "confirmedSales"
  | "loadsOnTheWay"
  | "goodsInStorage";

export type Task = { key: TaskKey; count: number; href: string };

export type Figure =
  | { type: "quantity"; key: QuantityKey; quantityKg: number; href: string }
  | { type: "count"; key: CountKey; count: number; href: string }
  | { type: "comparison"; key: "netComparison"; estimated: number; confirmed: number }
  | { type: "capacity"; id: string; name: string; usedKg: number; totalKg: number };

type QuantityKey =
  | "available"
  | "required"
  | "confirmed"
  | "delivered"
  | "freeStorage"
  | "ownFreeStorage"
  | "totalStorage";
type CountKey =
  | "vehiclesToday"
  | "vehicles"
  | "activeLots"
  | "openRequirements"
  | "loadsDelivered"
  | "storagePlaces"
  | "ownVehicles";

export type RoleCount = { role: Enums<"user_role">; count: number };

export type Dashboard = {
  waiting: Task[];
  inProgress: Task[];
  /** At most four that lead to their records, then a comparison or the storage. */
  figures: Figure[];
};

const EXPIRES_WITHIN_DAYS = 3;
const tradingRoles = [
  "agent",
  "buyer",
  "storage_provider",
  "transport_provider",
] as const;

type CountResult = { count: number | null; error: unknown; status: number };

async function count(request: PromiseLike<CountResult>): Promise<number> {
  const result = await request;
  if (result.error) throw new Error(`Could not count records (${result.status})`);
  return result.count ?? 0;
}

type RowsResult<Row> = { data: Row[] | null; error: { code: string } | null };

async function rows<Row>(request: PromiseLike<RowsResult<Row>>): Promise<Row[]> {
  const { data, error } = await request;
  if (error) throw new Error(`Could not read records (${error.code})`);
  return data ?? [];
}

const sum = (values: (number | null)[]): number =>
  values.reduce<number>((total, value) => total + (value ?? 0), 0);

const onlyCount = { count: "exact", head: true } as const;

type Client = Awaited<ReturnType<typeof createClient>>;

/** Requirements that can still be filled, as far as RLS shows them to the reader. */
const countOpenRequirements = (supabase: Client) =>
  count(
    supabase
      .from("buyer_requirements")
      .select("id", onlyCount)
      .eq("status", "open")
      .gt("quantity_remaining_kg", 0)
      .gte("purchase_deadline", pakistanDay()),
  );

const countMarketLots = (supabase: Client) =>
  count(
    supabase
      .from("harvest_lots")
      .select("id", onlyCount)
      .eq("status", "available")
      .gt("quantity_available_kg", 0),
  );

async function getAgentDashboard(organizationId: string): Promise<Dashboard> {
  const supabase = await createClient();
  const matches = () =>
    supabase.from("matches").select("id", onlyCount).eq("agent_org_id", organizationId);
  const shipments = () =>
    supabase.from("shipments").select("id", onlyCount).eq("agent_org_id", organizationId);
  const [
    decisions,
    withoutVehicle,
    confirmed,
    onTheWay,
    nets,
    lots,
    openRequirements,
    stores,
    vehicles,
  ] = await Promise.all([
    count(matches().eq("status", "proposed").eq("farmer_decision", "pending")),
    count(shipments().eq("status", "pending")),
    count(matches().eq("status", "confirmed")),
    count(shipments().eq("status", "in_transit")),
    getNetComparison(organizationId),
    rows(
      supabase
        .from("harvest_lots")
        .select("quantity_available_kg")
        .eq("organization_id", organizationId)
        .eq("status", "available"),
    ),
    countOpenRequirements(supabase),
    rows(
      supabase
        .from("storage_facilities")
        .select("capacity_available_kg")
        .eq("status", "active"),
    ),
    count(supabase.from("vehicles").select("id", onlyCount).eq("status", "available")),
  ]);
  const available = sum(lots.map((lot) => lot.quantity_available_kg));
  return {
    waiting: [
      { key: "farmerDecisions", count: decisions, href: "/matches" },
      { key: "shipmentsWithoutVehicle", count: withoutVehicle, href: "/shipments" },
    ],
    inProgress: [
      { key: "confirmedSales", count: confirmed, href: "/matches" },
      { key: "loadsOnTheWay", count: onTheWay, href: "/shipments" },
    ],
    figures: [
      { type: "quantity", key: "available", quantityKg: available, href: "/harvests" },
      {
        type: "count",
        key: "openRequirements",
        count: openRequirements,
        href: "/requirements",
      },
      {
        type: "quantity",
        key: "freeStorage",
        quantityKg: sum(stores.map((store) => store.capacity_available_kg)),
        href: "/storage",
      },
      { type: "count", key: "vehicles", count: vehicles, href: "/network" },
      // Without a completed sale there is nothing to compare.
      ...(nets.sales > 0
        ? [{ type: "comparison" as const, key: "netComparison" as const, ...nets }]
        : []),
    ],
  };
}

async function getBuyerDashboard(organizationId: string): Promise<Dashboard> {
  const supabase = await createClient();
  const matches = () =>
    supabase.from("matches").select("id", onlyCount).eq("buyer_org_id", organizationId);
  const [decisions, expiring, confirmed, onTheWay, requirements, delivered, lots] =
    await Promise.all([
      count(matches().eq("status", "proposed").eq("buyer_decision", "pending")),
      count(
        supabase
          .from("buyer_requirements")
          .select("id", onlyCount)
          .eq("organization_id", organizationId)
          .eq("status", "open")
          .gt("quantity_remaining_kg", 0)
          .gte("purchase_deadline", pakistanDay())
          .lte("purchase_deadline", pakistanDay(EXPIRES_WITHIN_DAYS)),
      ),
      count(matches().eq("status", "confirmed")),
      count(
        supabase
          .from("shipments")
          .select("id", onlyCount)
          .eq("buyer_org_id", organizationId)
          .eq("status", "in_transit"),
      ),
      rows(
        supabase
          .from("buyer_requirements")
          .select("quantity_required_kg, quantity_committed_kg")
          .eq("organization_id", organizationId)
          .eq("status", "open"),
      ),
      rows(
        supabase
          .from("matches")
          .select("delivered_kg")
          .eq("buyer_org_id", organizationId)
          .not("delivered_kg", "is", null),
      ),
      countMarketLots(supabase),
    ]);
  return {
    waiting: [
      { key: "buyerDecisions", count: decisions, href: "/matches" },
      { key: "expiringRequirements", count: expiring, href: "/requirements" },
    ],
    inProgress: [
      { key: "confirmedSales", count: confirmed, href: "/matches" },
      { key: "loadsOnTheWay", count: onTheWay, href: "/shipments" },
    ],
    figures: [
      { type: "count", key: "activeLots", count: lots, href: "/harvests" },
      {
        type: "quantity",
        href: "/requirements",
        key: "required",
        quantityKg: sum(requirements.map((row) => row.quantity_required_kg)),
      },
      {
        type: "quantity",
        href: "/matches",
        key: "confirmed",
        quantityKg: sum(requirements.map((row) => row.quantity_committed_kg)),
      },
      {
        type: "quantity",
        href: "/shipments",
        key: "delivered",
        quantityKg: sum(delivered.map((row) => row.delivered_kg)),
      },
    ],
  };
}

async function getStorageDashboard(organizationId: string): Promise<Dashboard> {
  const supabase = await createClient();
  const allocations = () =>
    supabase
      .from("storage_allocations")
      .select("id", onlyCount)
      .eq("storage_org_id", organizationId);
  const [requested, approved, facilities] = await Promise.all([
    count(allocations().eq("status", "requested")),
    count(allocations().eq("status", "approved")),
    rows(
      supabase
        .from("storage_facilities")
        .select(
          "id, name, capacity_total_kg, capacity_external_kg, capacity_reserved_kg, capacity_available_kg",
        )
        .eq("organization_id", organizationId)
        .eq("status", "active")
        .order("capacity_available_kg"),
    ),
  ]);
  return {
    waiting: [{ key: "storageRequests", count: requested, href: "/storage/requests" }],
    inProgress: [{ key: "goodsInStorage", count: approved, href: "/storage/requests" }],
    figures: [
      {
        type: "quantity",
        key: "ownFreeStorage",
        quantityKg: sum(facilities.map((facility) => facility.capacity_available_kg)),
        href: "/storage",
      },
      {
        type: "quantity",
        key: "totalStorage",
        quantityKg: sum(facilities.map((facility) => facility.capacity_total_kg)),
        href: "/storage",
      },
      { type: "count", key: "storagePlaces", count: facilities.length, href: "/storage" },
      // The fullest first.
      ...facilities.slice(0, 3).map((facility) => ({
        type: "capacity" as const,
        id: facility.id,
        name: facility.name,
        usedKg: facility.capacity_external_kg + facility.capacity_reserved_kg,
        totalKg: facility.capacity_total_kg,
      })),
    ],
  };
}

async function getTransportDashboard(organizationId: string): Promise<Dashboard> {
  const supabase = await createClient();
  const shipments = () =>
    supabase
      .from("shipments")
      .select("id", onlyCount)
      .eq("transport_org_id", organizationId);
  const [assigned, inTransit, delivered, vehicles, bookedToday] = await Promise.all([
    count(shipments().eq("status", "assigned")),
    count(shipments().eq("status", "in_transit")),
    count(shipments().eq("status", "delivered")),
    rows(
      supabase
        .from("vehicles")
        .select("id, status")
        .eq("organization_id", organizationId),
    ),
    rows(
      supabase
        .from("shipment_assignments")
        .select("vehicle_id")
        .eq("transport_org_id", organizationId)
        .eq("is_active", true)
        .eq("pickup_date", pakistanDay()),
    ),
  ]);
  const booked = new Set(bookedToday.map((assignment) => assignment.vehicle_id));
  return {
    waiting: [
      { key: "assignedLoads", count: assigned, href: "/shipments" },
      { key: "loadsToDeliver", count: inTransit, href: "/shipments" },
    ],
    inProgress: [],
    figures: [
      {
        type: "count",
        key: "vehiclesToday",
        count: vehicles.filter(
          ({ id, status }) => status === "available" && !booked.has(id),
        ).length,
        href: "/vehicles",
      },
      { type: "count", key: "ownVehicles", count: vehicles.length, href: "/vehicles" },
      {
        type: "count",
        key: "loadsDelivered",
        count: delivered,
        href: "/shipments",
      },
    ],
  };
}

type DashboardRole = Exclude<Session["role"], "admin">;

/** Only what this role's dashboard shows. RLS limits every request to the caller. */
export function getDashboard(
  role: DashboardRole,
  organizationId: string,
): Promise<Dashboard> {
  switch (role) {
    case "agent":
      return getAgentDashboard(organizationId);
    case "buyer":
      return getBuyerDashboard(organizationId);
    case "storage_provider":
      return getStorageDashboard(organizationId);
    case "transport_provider":
      return getTransportDashboard(organizationId);
  }
}

/** Approved organizations by role, and what is on the market now. */
export async function getAdminFigures(): Promise<{
  organizations: RoleCount[];
  figures: Figure[];
}> {
  const supabase = await createClient();
  const [organizations, activeLots, openRequirements] = await Promise.all([
    Promise.all(
      tradingRoles.map(async (role) => ({
        role,
        count: await count(
          supabase
            .from("organizations")
            .select("id", onlyCount)
            .eq("kind", role)
            .eq("status", "approved"),
        ),
      })),
    ),
    countMarketLots(supabase),
    countOpenRequirements(supabase),
  ]);
  return {
    organizations,
    figures: [
      { type: "count", key: "activeLots", count: activeLots, href: "/network" },
      {
        type: "count",
        key: "openRequirements",
        count: openRequirements,
        href: "/network",
      },
    ],
  };
}
