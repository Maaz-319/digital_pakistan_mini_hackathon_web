import { describe, test } from "vitest";
import {
  advance,
  as,
  assign,
  call,
  createFacility,
  createLot,
  createProposal,
  createRequirement,
  createSale,
  createShipment,
  createStorageRequest,
  createVehicle,
  day,
  newId,
  service,
  shipmentArgs,
  storageArgs,
  stored,
} from "./fixtures";

type StorageAnswer = "accepted" | "declined" | "pending";
const respond = (
  id: string,
  decision: StorageAnswer = "accepted",
  name: "storage" | "agent" = "storage",
) => call(name, "respond_to_storage", { p_allocation_id: id, p_decision: decision });
const release = (id: string, name: "agent" | "storage" | "buyer" = "agent") =>
  call(name, "release_storage", { p_allocation_id: id });
const unassign = (id: string, name: "agent" | "transport" | "buyer" = "transport") =>
  call(name, "unassign_vehicle", { p_shipment_id: id, p_reason: "Test" });

describe.concurrent("storage", () => {
  test("space is taken on approval and returned on release", async ({ expect }) => {
    const [facility, lot] = await Promise.all([createFacility(), createLot()]);
    const id = await createStorageRequest(facility, lot.id, 600);
    const free = async () =>
      (await stored("storage_facilities", facility)).capacity_available_kg;
    expect(await free()).toBe(1000);
    expect(await respond(id, "pending")).toBe("DECISION_REQUIRED");
    expect(await respond(id, "accepted", "agent")).toBe("FORBIDDEN");
    expect(await respond(newId())).toBe("NOT_FOUND");
    expect(await respond(id)).toBeNull();
    expect(await free()).toBe(400);
    expect(await respond(id)).toBe("ALLOCATION_NOT_OPEN");

    const shrink = await as("storage")
      .from("storage_facilities")
      .update({ capacity_total_kg: 500 })
      .eq("id", facility);
    expect(shrink.error?.message).toContain("facility_capacity_not_exceeded");

    expect(await release(id, "buyer")).toBe("NOT_FOUND");
    expect(await release(id, "storage")).toBeNull();
    expect(await free()).toBe(1000);
    expect(await release(id)).toBe("ALLOCATION_NOT_OPEN");
    const log = await service
      .from("audit_logs")
      .select("action")
      .eq("entity_id", id)
      .order("id");
    expect(log.data?.map(({ action }) => action)).toEqual([
      "storage.accepted",
      "storage.released",
    ]);
  });

  test("a request must fit the lot, the crop and the space", async ({ expect }) => {
    const [facility, small, closed, lot, onion, unsold, requirement] = await Promise.all([
      createFacility(),
      createFacility(500),
      createFacility(),
      createLot(),
      createLot({ p_crop_code: "onion" }),
      createLot(),
      createRequirement(),
    ]);
    const proposal = await createProposal(unsold.id, requirement);
    const closing = await as("storage")
      .from("storage_facilities")
      .update({ status: "inactive" })
      .eq("id", closed);
    expect(closing.error).toBeNull();
    const request = (...[facilityId, lotId, changes]: Parameters<typeof storageArgs>) =>
      call("agent", "request_storage", storageArgs(facilityId, lotId, changes));

    expect(
      await Promise.all([
        request(facility, newId()),
        request(closed, lot.id),
        request(facility, onion.id),
        request(facility, unsold.id, { p_match_id: proposal }),
        request(facility, lot.id, { p_quantity_kg: 1001 }),
        request(small, lot.id),
        call("buyer", "request_storage", storageArgs(facility, lot.id)),
      ]),
    ).toEqual([
      "NOT_FOUND",
      "FACILITY_NOT_AVAILABLE",
      "CROP_NOT_SUPPORTED",
      "MATCH_NOT_CONFIRMED",
      "INSUFFICIENT_QUANTITY",
      "INSUFFICIENT_CAPACITY",
      "FORBIDDEN",
    ]);
  });

  test("a load on its way keeps the space", async ({ expect }) => {
    const [facility, lot] = await Promise.all([createFacility(), createLot()]);
    const id = await createStorageRequest(facility, lot.id);
    const leg = { p_leg: "farm_to_storage", p_allocation_id: id } as const;
    expect(await call("agent", "create_shipment", shipmentArgs(null, leg))).toBe(
      "ALLOCATION_NOT_OPEN",
    );
    expect(await respond(id)).toBeNull();
    const shipment = await createShipment(null, leg);
    expect(await stored("shipments", shipment)).toMatchObject({
      origin_code: "okara",
      destination_code: "okara",
      buyer_org_id: null,
    });
    expect(await release(id)).toBe("SHIPMENT_IN_PROGRESS");
  });
});

describe.concurrent("shipments", () => {
  test("move one step at a time, with a history", async ({ expect }) => {
    const [{ matchId }, vehicle] = await Promise.all([createSale(), createVehicle()]);
    const id = await createShipment(matchId);
    expect(await advance(id, "in_transit", null, "agent")).toBe("INVALID_TRANSITION");
    expect(await advance(id, "in_transit")).toBe("NOT_FOUND");
    expect(await assign(id, vehicle)).toBeNull();
    expect(await advance(id, "delivered", 1000)).toBe("INVALID_TRANSITION");
    expect(await advance(id, "in_transit")).toBeNull();
    expect(await advance(id, "delivered")).toBe("INVALID_DELIVERED_QUANTITY");
    expect(await advance(id, "delivered", 1001)).toBe("INVALID_DELIVERED_QUANTITY");
    expect(await advance(id, "delivered", 950)).toBeNull();

    expect(await stored("shipments", id)).toMatchObject({
      status: "delivered",
      delivered_kg: 950,
    });
    const events = await as("buyer")
      .from("shipment_events")
      .select("to_status")
      .eq("shipment_id", id)
      .order("id");
    expect(events.data?.map((event) => event.to_status)).toEqual([
      "pending",
      "assigned",
      "in_transit",
      "delivered",
    ]);
    const cancel = { p_shipment_id: id, p_reason: "Test" };
    expect(await call("agent", "cancel_shipment", cancel)).toBe("INVALID_TRANSITION");
  });

  test("must belong to a confirmed sale and fit it", async ({ expect }) => {
    const [{ matchId }, lot, requirement] = await Promise.all([
      createSale(),
      createLot(),
      createRequirement(),
    ]);
    const proposal = await createProposal(lot.id, requirement);
    const create = (...args: Parameters<typeof shipmentArgs>) =>
      call("agent", "create_shipment", shipmentArgs(...args));
    expect(
      await Promise.all([
        create(newId()),
        create(proposal),
        create(matchId, { p_leg: "storage_to_buyer" }),
        create(matchId, { p_pickup_date: day(-1) }),
        create(matchId, { p_quantity_kg: 1001 }),
        call("buyer", "create_shipment", shipmentArgs(matchId)),
      ]),
    ).toEqual([
      "NOT_FOUND",
      "MATCH_NOT_CONFIRMED",
      "INVALID_LEG",
      "PICKUP_IN_PAST",
      "INSUFFICIENT_QUANTITY",
      "FORBIDDEN",
    ]);
  });

  test("a vehicle must be free and large enough", async ({ expect }) => {
    const [first, second, exact, small, off] = await Promise.all([
      createSale(),
      createSale(),
      createVehicle(1000),
      createVehicle(999),
      createVehicle(),
    ]);
    const switchOff = (id: string) =>
      as("transport").from("vehicles").update({ status: "unavailable" }).eq("id", id);
    expect((await switchOff(off)).error).toBeNull();
    const [a, b] = await Promise.all([
      createShipment(first.matchId),
      createShipment(second.matchId),
    ]);
    expect(await assign(newId(), exact)).toBe("NOT_FOUND");
    expect(await assign(a, off)).toBe("VEHICLE_NOT_AVAILABLE");
    expect(await assign(a, small)).toBe("VEHICLE_CAPACITY_EXCEEDED");
    expect(await assign(a, exact)).toBeNull();
    expect(await assign(a, exact)).toBe("INVALID_TRANSITION");
    expect(await assign(b, exact)).toBe("VEHICLE_BUSY");
    expect((await switchOff(exact)).error?.message).toBe("VEHICLE_HAS_ACTIVE_SHIPMENT");
  });

  test("a transporter who declines loses access", async ({ expect }) => {
    const [{ matchId }, vehicle] = await Promise.all([createSale(), createVehicle()]);
    const id = await createShipment(matchId);
    const canSee = async () => {
      const { data } = await as("transport").from("shipments").select("id").eq("id", id);
      return data?.length === 1;
    };
    expect(await unassign(id, "agent")).toBe("INVALID_TRANSITION");
    expect(await assign(id, vehicle)).toBeNull();
    expect(await canSee()).toBe(true);
    expect(await unassign(id, "buyer")).toBe("NOT_FOUND");
    expect(await unassign(id)).toBeNull();
    expect(await canSee()).toBe(false);
    expect((await stored("shipments", id)).status).toBe("pending");

    const cancel = { p_shipment_id: id, p_reason: "Test" };
    expect(await call("otherAgent", "cancel_shipment", cancel)).toBe("NOT_FOUND");
    expect(await call("agent", "cancel_shipment", cancel)).toBeNull();
    expect((await stored("shipments", id)).status).toBe("cancelled");
  });
});
