import { describe, expect, it } from "vitest";
import {
  buildNetwork,
  MAX_NODES,
  type LotRow,
  type MatchRow,
  type NetworkRows,
  type ShipmentRow,
} from "./nodes";
import { networkFilterSchema } from "./schema";

const named = (code: string) => ({
  code,
  name_en: code.toUpperCase(),
  name_ur: code,
  name_roman: code,
});
const town = (code: string, latitude: number, longitude: number) => ({
  ...named(code),
  latitude,
  longitude,
});
const okara = town("okara", 30.81, 73.45);
const faisalabad = town("faisalabad", 31.42, 73.09);
const lahore = town("lahore", 31.55, 74.34);
const potato = named("potato");
const wheat = named("wheat");

const lot = (changes: Partial<LotRow> = {}): LotRow => ({
  id: "lot",
  quantity_available_kg: 0,
  is_sample: true,
  crop: potato,
  town: okara,
  owner: { name: "Okara Kisan Dost" },
  ...changes,
});
const requirement = {
  id: "need",
  quantity_remaining_kg: 10_000,
  is_sample: true,
  crop: potato,
  town: faisalabad,
  owner: { name: "Lyall Foods" },
};
const facility = {
  id: "store",
  name: "Okara Cold Store",
  capacity_total_kg: 60_000,
  capacity_available_kg: 50_000,
  is_sample: true,
  town: okara,
  crops: [{ crop_code: "potato" }],
};
const vehicle = {
  id: "truck",
  registration_number: "SAMPLE-1",
  vehicle_type: "medium_truck" as const,
  capacity_kg: 10_000,
  is_sample: true,
  base: okara,
  owner: { name: "Sutlej Goods" },
};
const match: MatchRow = {
  id: "sale",
  status: "confirmed",
  quantity_kg: 10_000,
  lot: lot(),
  requirement,
};
const shipment: ShipmentRow = {
  id: "load",
  leg: "storage_to_buyer",
  status: "in_transit",
  match_id: "sale",
  quantity_kg: 10_000,
  crop: potato,
  origin: okara,
  destination: faisalabad,
  lot: lot(),
  match: { requirement },
  allocation: { facility },
  assignments: [{ vehicle_id: "truck", is_active: true }],
};
const empty: NetworkRows = {
  lots: [],
  requirements: [],
  facilities: [],
  vehicles: [],
  matches: [],
  shipments: [],
  bookedFacilityIds: [],
};
const build = (
  rows: Partial<NetworkRows>,
  filters: Record<string, string> = {},
  role: "agent" | "admin" | "transport_provider" = "agent",
) =>
  buildNetwork(
    { ...empty, ...rows },
    {
      role,
      filters: networkFilterSchema.parse(filters),
      home: okara,
      localize: ({ name_en }) => name_en,
    },
  );
const full = {
  lots: [lot({ id: "wheat", crop: wheat, quantity_available_kg: 500, town: lahore })],
  facilities: [facility],
  vehicles: [vehicle],
  matches: [match],
  shipments: [shipment],
};

describe("buildNetwork", () => {
  it("connects the store with the buyer when the goods leave the store", () => {
    const { routes, nodes } = build(full);
    expect(routes).toEqual([
      {
        id: "load",
        line: "moving",
        status: "shipment.in_transit",
        crop: "POTATO",
        quantityKg: 10_000,
        from: { nodeId: "store", town: "OKARA", townCode: "okara" },
        to: { nodeId: "need", town: "FAISALABAD", townCode: "faisalabad" },
        isSample: true,
        href: "/shipments/load",
      },
    ]);
    expect(nodes.map(({ id }) => id).sort()).toEqual([
      "lot",
      "need",
      "store",
      "truck",
      "wheat",
    ]);
  });

  it("shows a sale without loads itself, dashed while it is only offered", () => {
    const line = (status: MatchRow["status"]) =>
      build({ matches: [{ ...match, status }] }).routes.map((route) => route.line);
    expect(line("proposed")).toEqual(["proposed"]);
    expect(line("confirmed")).toEqual(["agreed"]);
  });

  it("leaves out cancelled loads", () => {
    const { routes } = build({ shipments: [{ ...shipment, status: "cancelled" }] });
    expect(routes).toEqual([]);
  });

  it("still draws a route when the reader cannot read its ends", () => {
    const hidden = { ...shipment, lot: null, match: null, allocation: null };
    const { routes, nodes, towns } = build(
      { shipments: [hidden] },
      {},
      "transport_provider",
    );
    expect(nodes).toEqual([]);
    expect(routes[0]?.from).toEqual({ nodeId: null, town: "OKARA", townCode: "okara" });
    expect(towns.map(({ code }) => code)).toEqual(["okara", "faisalabad"]);
  });

  it("filters by crop, by kind and by the reader's own deals", () => {
    const ids = (filters: Record<string, string>) =>
      build(full, filters)
        .nodes.map(({ id }) => id)
        .sort();
    // A vehicle carries every crop. The store does not take wheat.
    expect(ids({ crop: "wheat" })).toEqual(["truck", "wheat"]);
    expect(build(full, { crop: "wheat" }).routes).toEqual([]);
    expect(ids({ kind: "facility" })).toEqual(["store"]);
    expect(build(full, { kind: "facility" }).routes).toEqual([]);
    expect(ids({ kind: "route" })).toEqual([]);
    expect(build(full, { kind: "route" }).routes).toHaveLength(1);
    expect(ids({ mine: "on" })).toEqual(["lot", "need", "store", "truck"]);
  });

  it("links only to pages that the role can open", () => {
    const links = (role: "agent" | "admin" | "transport_provider") =>
      Object.fromEntries(build(full, {}, role).nodes.map(({ id, href }) => [id, href]));
    expect(links("agent")).toMatchObject({
      need: "/requirements/need",
      store: "/storage",
      truck: null,
    });
    expect(links("transport_provider")).toMatchObject({
      truck: "/vehicles/truck/edit",
      lot: null,
    });
    expect(new Set(Object.values(links("admin")))).toEqual(new Set([null]));
  });

  it("shows at most 300, with own deals and then the nearest first", () => {
    const many = Array.from({ length: 400 }, (_, index) =>
      lot({
        id: `lot-${String(index).padStart(3, "0")}`,
        quantity_available_kg: 100,
        town: index < 200 ? lahore : okara,
      }),
    );
    const { nodes, nodeCount } = build({ lots: many, matches: [match] });
    expect(nodeCount).toBe(402);
    expect(nodes).toHaveLength(MAX_NODES);
    expect(nodes.slice(0, 2).every(({ isDeal }) => isDeal)).toBe(true);
    expect(nodes.filter(({ townCode }) => townCode === "okara")).toHaveLength(201);
  });
});
