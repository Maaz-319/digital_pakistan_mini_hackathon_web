import type { Named } from "@/features/reference/queries";
import type { UserRole } from "@/components/shell/navigation";
import type { StatusKey } from "@/components/shared/status";
import type { Enums } from "@/lib/supabase/database.types";
import type { Place } from "./projection";
import type { NetworkFilters, NodeKind } from "./schema";

// From readable rows to the plain nodes and routes of the network. Nothing here decides who
// may see something: the database already returned only what the user can read.
export const MAX_NODES = 300;

export type PlaceRow = Named & { latitude: number; longitude: number };
type Owner = { name: string } | null;
export type LotRow = {
  id: string;
  quantity_available_kg: number | null;
  is_sample: boolean;
  crop: Named;
  town: PlaceRow;
  owner: Owner;
};
export type RequirementRow = {
  id: string;
  quantity_remaining_kg: number | null;
  is_sample: boolean;
  crop: Named;
  town: PlaceRow;
  owner: Owner;
};
export type FacilityRow = {
  id: string;
  name: string;
  capacity_total_kg: number;
  capacity_available_kg: number | null;
  is_sample: boolean;
  town: PlaceRow;
  crops: { crop_code: string }[];
};
export type VehicleRow = {
  id: string;
  registration_number: string;
  vehicle_type: Enums<"vehicle_type">;
  capacity_kg: number;
  is_sample: boolean;
  base: PlaceRow;
  owner: Owner;
};
export type MatchRow = {
  id: string;
  status: Enums<"match_status">;
  quantity_kg: number;
  lot: LotRow;
  requirement: RequirementRow;
};
export type ShipmentRow = {
  id: string;
  leg: Enums<"shipment_leg">;
  status: Enums<"shipment_status">;
  match_id: string | null;
  quantity_kg: number;
  crop: Named;
  origin: PlaceRow;
  destination: PlaceRow;
  lot: LotRow | null;
  match: { requirement: RequirementRow | null } | null;
  allocation: { facility: FacilityRow | null } | null;
  assignments: { vehicle_id: string; is_active: boolean }[];
};
export type NetworkRows = {
  lots: LotRow[];
  requirements: RequirementRow[];
  facilities: FacilityRow[];
  vehicles: VehicleRow[];
  matches: MatchRow[];
  shipments: ShipmentRow[];
  /** Storage with a request or booking of the reader. */
  bookedFacilityIds: string[];
};

export type NetworkNode = {
  id: string;
  kind: NodeKind;
  title: string;
  /** The business. Never a farmer. */
  owner: string | null;
  vehicleType: Enums<"vehicle_type"> | null;
  town: string;
  townCode: string;
  /** Available, still needed, free or loadable, by kind. */
  amountKg: number;
  /** Only for storage. */
  totalKg: number | null;
  isDeal: boolean;
  isSample: boolean;
  href: string | null;
};

export type RouteLine = "proposed" | "agreed" | "moving" | "delivered";
export type RouteEnd = { nodeId: string | null; town: string; townCode: string };
export type NetworkRoute = {
  id: string;
  line: RouteLine;
  status: StatusKey;
  crop: string;
  quantityKg: number;
  from: RouteEnd;
  to: RouteEnd;
  isSample: boolean;
  href: string | null;
};

export type NetworkTown = Place & { name: string };
export type Network = {
  nodes: NetworkNode[];
  routes: NetworkRoute[];
  /** Every town of a node or an end of a route. */
  towns: NetworkTown[];
  /** Before the limit of 300. */
  nodeCount: number;
};

type Options = {
  role: UserRole;
  filters: NetworkFilters;
  /** Where the reader's business is. */
  home: { latitude: number; longitude: number } | null;
  localize: (item: Named) => string;
};

/** Only pages that this role can open. */
function hrefOf(kind: NodeKind | "match" | "shipment", id: string, role: UserRole) {
  const isTrader = role === "agent" || role === "buyer";
  switch (kind) {
    case "lot":
      return isTrader ? `/harvests/${id}` : null;
    case "requirement":
      return isTrader ? `/requirements/${id}` : null;
    case "match":
      return isTrader ? `/matches/${id}` : null;
    case "shipment":
      return isTrader || role === "transport_provider" ? `/shipments/${id}` : null;
    case "facility":
      if (role === "agent") return "/storage";
      return role === "storage_provider" ? `/storage/facilities/${id}` : null;
    case "vehicle":
      return role === "transport_provider" ? `/vehicles/${id}/edit` : null;
  }
}

const shipmentLines = {
  pending: "agreed",
  assigned: "agreed",
  in_transit: "moving",
  delivered: "delivered",
} as const;

const byId = <Row extends { id: string }>(...lists: (Row | null | undefined)[][]) =>
  new Map(lists.flat().flatMap((row) => (row ? [[row.id, row] as const] : [])));

/** Close enough to put places in order. Real distances come from the engine. */
function farness(town: PlaceRow, home: Options["home"]): number {
  if (!home) return 0;
  const shrink = Math.cos((home.latitude * Math.PI) / 180);
  return Math.hypot(
    town.latitude - home.latitude,
    (town.longitude - home.longitude) * shrink,
  );
}

export function buildNetwork(rows: NetworkRows, options: Options): Network {
  const { role, filters, home, localize } = options;
  const { matches, shipments } = rows;
  const fits = (crop: Named) => !filters.crop || crop.code === filters.crop;
  const places = new Map<string, PlaceRow>();

  // A sold harvest is not on the market any more, but its route still starts there.
  const lots = byId(
    rows.lots,
    matches.map(({ lot }) => lot),
    shipments.map(({ lot }) => lot),
  );
  const requirements = byId(
    rows.requirements,
    matches.map(({ requirement }) => requirement),
    shipments.map(({ match }) => match?.requirement),
  );
  const facilities = byId(
    rows.facilities,
    shipments.map(({ allocation }) => allocation?.facility),
  );

  const end = (nodeId: string | null | undefined, place: PlaceRow): RouteEnd => {
    places.set(place.code, place);
    return { nodeId: nodeId ?? null, town: localize(place), townCode: place.code };
  };
  const isShipped = new Set(shipments.map(({ match_id }) => match_id));
  const allRoutes: NetworkRoute[] = [
    ...matches
      // The loads of a sale show more than the sale itself.
      .filter(({ id, lot }) => !isShipped.has(id) && fits(lot.crop))
      .map(({ id, status, quantity_kg, lot, requirement }): NetworkRoute => ({
        id,
        line: status === "proposed" ? "proposed" : "agreed",
        status: `match.${status}`,
        crop: localize(lot.crop),
        quantityKg: quantity_kg,
        from: end(lot.id, lot.town),
        to: end(requirement.id, requirement.town),
        isSample: lot.is_sample,
        href: hrefOf("match", id, role),
      })),
    ...shipments.flatMap((shipment): NetworkRoute[] => {
      const { id, leg, status, crop, origin, destination, lot, allocation } = shipment;
      if (status === "cancelled" || !fits(crop)) return [];
      const facilityId = allocation?.facility?.id;
      return [
        {
          id,
          line: shipmentLines[status],
          status: `shipment.${status}`,
          crop: localize(crop),
          quantityKg: shipment.quantity_kg,
          from: end(leg === "storage_to_buyer" ? facilityId : lot?.id, origin),
          to: end(
            leg === "farm_to_storage" ? facilityId : shipment.match?.requirement?.id,
            destination,
          ),
          isSample: lot?.is_sample ?? false,
          href: hrefOf("shipment", id, role),
        },
      ];
    }),
  ];

  const deals = new Set([
    ...allRoutes.flatMap(({ from, to }) => [from.nodeId, to.nodeId]),
    // The harvest stays part of a sale while its goods leave from a store.
    ...matches.flatMap(({ lot, requirement }) => [lot.id, requirement.id]),
    ...shipments.map(({ lot }) => lot?.id),
    ...rows.bookedFacilityIds,
    ...shipments.flatMap(({ assignments }) =>
      assignments.filter(({ is_active }) => is_active).map((row) => row.vehicle_id),
    ),
  ]);
  const base = (kind: NodeKind, id: string, place: PlaceRow) => ({
    id,
    kind,
    town: localize(place),
    townCode: place.code,
    vehicleType: null,
    totalKg: null,
    isDeal: deals.has(id),
    href: hrefOf(kind, id, role),
    place,
  });
  const allNodes = [
    ...[...lots.values()]
      .filter(({ crop }) => fits(crop))
      .map((lot) => ({
        ...base("lot", lot.id, lot.town),
        title: localize(lot.crop),
        owner: lot.owner?.name ?? null,
        amountKg: lot.quantity_available_kg ?? 0,
        isSample: lot.is_sample,
      })),
    ...[...requirements.values()]
      .filter(({ crop }) => fits(crop))
      .map((requirement) => ({
        ...base("requirement", requirement.id, requirement.town),
        title: localize(requirement.crop),
        owner: requirement.owner?.name ?? null,
        amountKg: requirement.quantity_remaining_kg ?? 0,
        isSample: requirement.is_sample,
      })),
    ...[...facilities.values()]
      .filter(
        ({ crops }) =>
          !filters.crop || crops.some(({ crop_code }) => crop_code === filters.crop),
      )
      .map((facility) => ({
        ...base("facility", facility.id, facility.town),
        title: facility.name,
        owner: null,
        amountKg: facility.capacity_available_kg ?? 0,
        totalKg: facility.capacity_total_kg,
        isSample: facility.is_sample,
      })),
    // A vehicle carries every crop.
    ...rows.vehicles.map((vehicle) => ({
      ...base("vehicle", vehicle.id, vehicle.base),
      title: vehicle.registration_number,
      owner: vehicle.owner?.name ?? null,
      vehicleType: vehicle.vehicle_type,
      amountKg: vehicle.capacity_kg,
      isSample: vehicle.is_sample,
    })),
  ].filter(
    ({ kind, isDeal }) =>
      (!filters.kind || filters.kind === kind) && (!filters.mine || isDeal),
  );

  const nodes = allNodes
    .map((node) => ({ node, distance: farness(node.place, home) }))
    .sort(
      (a, b) =>
        Number(b.node.isDeal) - Number(a.node.isDeal) ||
        a.distance - b.distance ||
        (a.node.id < b.node.id ? -1 : 1),
    )
    .slice(0, MAX_NODES)
    .map(({ node: { place, ...node } }): NetworkNode => {
      places.set(place.code, place);
      return node;
    });
  const routes = filters.kind === "" || filters.kind === "route" ? allRoutes : [];
  const usedTowns = new Set([
    ...nodes.map(({ townCode }) => townCode),
    ...routes.flatMap(({ from, to }) => [from.townCode, to.townCode]),
  ]);
  return {
    nodes,
    routes,
    nodeCount: allNodes.length,
    towns: [...places.values()]
      .filter(({ code }) => usedTowns.has(code))
      .map((place) => ({
        code: place.code,
        name: localize(place),
        latitude: place.latitude,
        longitude: place.longitude,
      })),
  };
}
