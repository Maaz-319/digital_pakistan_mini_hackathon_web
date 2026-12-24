import { describe, test } from "vitest";
import {
  as,
  buyerDecides,
  call,
  createFarm,
  createLot,
  createProposal,
  createRequirement,
  createSale,
  createShipment,
  createVehicle,
  advance,
  assign,
  day,
  farmerDecides,
  lotArgs,
  newId,
  people,
  service,
  stored,
} from "./fixtures";

// Each test creates its own records, so they can run side by side.
describe.concurrent("save_harvest_lot", () => {
  test("stores the public and private halves together, once", async ({ expect }) => {
    const lot = await createLot();
    const { id, args } = lot;
    expect(await call("agent", "save_harvest_lot", args)).toBeNull();
    expect(await stored("harvest_lots", id)).toMatchObject({
      quantity_total_kg: 1000,
      quantity_available_kg: 1000,
      location_code: "okara",
    });
    expect(await stored("harvest_lot_private", id, "lot_id")).toMatchObject({
      min_price_per_kg: 40,
    });
    const log = await service.from("audit_logs").select("action").eq("entity_id", id);
    expect(log.data?.map(({ action }) => action).sort()).toEqual([
      "lot.created",
      "lot.updated",
    ]);
  });

  test("refuses another role, farm or organization", async ({ expect }) => {
    const lot = await createLot();
    const args = await lotArgs();
    expect(await call("buyer", "save_harvest_lot", args)).toBe("FORBIDDEN");
    expect(await call("suspendedAgent", "save_harvest_lot", args)).toBe("FORBIDDEN");
    expect(await call("otherAgent", "save_harvest_lot", args)).toBe("FARM_NOT_FOUND");
    const p_farm_id = await createFarm("otherAgent");
    expect(
      await call("otherAgent", "save_harvest_lot", {
        ...args,
        p_id: lot.id,
        p_farm_id,
      }),
    ).toBe("FORBIDDEN");
  });

  test("protects sold quantity and agreed quality", async ({ expect }) => {
    const { lot } = await createSale();
    const { args } = lot;
    expect(await call("agent", "save_harvest_lot", { ...args, p_quantity_kg: 999 })).toBe(
      "QUANTITY_BELOW_COMMITTED",
    );
    expect(await call("agent", "save_harvest_lot", { ...args, p_grade: "A" })).toBe(
      "LOT_LOCKED",
    );
  });
});

describe.concurrent("create_match", () => {
  const propose = (
    lotId: string,
    requirementId: string,
    name: "agent" | "buyer" | "otherAgent" | "transport" = "agent",
    kg = 1000,
  ) =>
    call(name, "create_match", {
      p_id: newId(),
      p_lot_id: lotId,
      p_requirement_id: requirementId,
      p_quantity_kg: kg,
      p_price_per_kg: 50,
    });

  test("reserves nothing and tells the other side", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    expect(await stored("matches", id)).toMatchObject({
      status: "proposed",
      initiated_by: "agent",
      farmer_decision: "pending",
      buyer_decision: "pending",
    });
    expect((await stored("harvest_lots", lot.id)).quantity_committed_kg).toBe(0);
    const { data } = await as("buyer")
      .from("notifications")
      .select("code")
      .eq("href", `/matches/${id}`);
    expect(data).toEqual([{ code: "match.proposed" }]);
    expect(await propose(lot.id, requirement)).toBe("MATCH_ALREADY_OPEN");
  });

  test("a buyer who asks has already agreed; the farmer has not", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    expect(await propose(lot.id, requirement, "buyer")).toBeNull();
    expect(await stored("matches", lot.id, "lot_id")).toMatchObject({
      initiated_by: "buyer",
      buyer_decision: "accepted",
      farmer_decision: "pending",
      status: "proposed",
    });
  });

  test("refuses strangers and unknown records", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    expect(await propose(newId(), requirement)).toBe("NOT_FOUND");
    expect(await propose(lot.id, requirement, "otherAgent")).toBe("FORBIDDEN");
    expect(await propose(lot.id, requirement, "transport")).toBe("FORBIDDEN");
  });

  test("refuses a lot of a suspended organization", async ({ expect }) => {
    const id = newId();
    const { error } = await service.from("harvest_lots").insert({
      id,
      organization_id: people.suspendedAgent.organizationId,
      crop_code: "potato",
      location_code: "okara",
      quantity_total_kg: 1000,
      grade: "B",
      harvest_date: day(),
      status: "available",
    });
    expect(error).toBeNull();
    expect(await propose(id, await createRequirement(), "buyer")).toBe(
      "ORG_NOT_APPROVED",
    );
  });

  test("refuses anything that does not fit", async ({ expect }) => {
    const [lot, draft, open, paused, expired, onion, gradeA, small] = await Promise.all([
      createLot(),
      createLot({ p_status: "draft" }),
      createRequirement(),
      createRequirement({ status: "paused" }),
      createRequirement({ needed_from: day(-5), purchase_deadline: day(-1) }),
      createRequirement({ crop_code: "onion" }),
      createRequirement({ min_grade: "A" }),
      createRequirement({ quantity_required_kg: 500 }),
    ]);
    expect(
      await Promise.all([
        propose(draft.id, open),
        propose(lot.id, paused),
        propose(lot.id, expired),
        propose(lot.id, onion),
        propose(lot.id, gradeA),
        propose(lot.id, small),
        propose(lot.id, open, "agent", 1001),
        propose(lot.id, open, "agent", 99),
      ]),
    ).toEqual([
      "LOT_NOT_AVAILABLE",
      "REQUIREMENT_NOT_OPEN",
      "REQUIREMENT_EXPIRED",
      "CROP_MISMATCH",
      "GRADE_TOO_LOW",
      "INSUFFICIENT_QUANTITY",
      "INSUFFICIENT_QUANTITY",
      "BELOW_MINIMUM_LOT",
    ]);
  });
});

describe.concurrent("decisions", () => {
  test("a sale needs both, and then reserves both sides", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    expect(await buyerDecides(id)).toBeNull();
    expect((await stored("matches", id)).status).toBe("proposed");
    expect(await farmerDecides(id)).toBeNull();

    expect((await stored("matches", id)).status).toBe("confirmed");
    expect((await stored("harvest_lots", lot.id)).quantity_available_kg).toBe(0);
    expect((await stored("buyer_requirements", requirement)).quantity_remaining_kg).toBe(
      0,
    );
    expect(await stored("match_private", id, "match_id")).toMatchObject({
      consent_method: "in_person",
      consent_recorded_by: people.agent.userId,
      estimate: { netTotal: 1 },
    });
    const events = await service
      .from("match_events")
      .select("event")
      .eq("match_id", id)
      .order("id");
    expect(events.data?.map(({ event }) => event)).toEqual([
      "proposed",
      "buyer_accepted",
      "farmer_accepted",
      "confirmed",
    ]);
    expect(await farmerDecides(id)).toBe("MATCH_NOT_OPEN");
    expect(await buyerDecides(id)).toBe("MATCH_NOT_OPEN");
  });

  test("even full access cannot confirm a sale without the farmer", async ({
    expect,
  }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    const { error } = await service
      .from("matches")
      .update({ status: "confirmed" })
      .eq("id", id);
    expect(error?.message).toContain("farmer_must_accept_before_sale");
  });

  test("a refusal closes the proposal and reserves nothing", async ({ expect }) => {
    const [lot, first, second] = await Promise.all([
      createLot(),
      createRequirement(),
      createRequirement(),
    ]);
    const [byFarmer, byBuyer] = await Promise.all([
      createProposal(lot.id, first),
      createProposal(lot.id, second),
    ]);
    expect(await farmerDecides(byFarmer, { p_decision: "declined" })).toBeNull();
    expect(await buyerDecides(byBuyer, { p_decision: "declined" })).toBeNull();
    expect((await stored("matches", byFarmer)).status).toBe("declined");
    expect((await stored("matches", byBuyer)).status).toBe("declined");
    expect((await stored("harvest_lots", lot.id)).quantity_committed_kg).toBe(0);
  });

  test("need the right person, a method and the current terms", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    expect(
      await Promise.all([
        farmerDecides(id, {}, "otherAgent"),
        farmerDecides(id, {}, "suspendedAgent"),
        farmerDecides(id, { p_method: null }),
        farmerDecides(id, { p_decision: "pending" }),
        farmerDecides(id, { p_expected_price: 49 }),
        farmerDecides(id, { p_expected_price: null, p_expected_quantity: null }),
        buyerDecides(id, {}, "rivalBuyer"),
        buyerDecides(id, {}, "agent"),
        buyerDecides(id, { p_decision: "pending" }),
        buyerDecides(id, { p_expected_quantity: 999 }),
        buyerDecides(id, { p_expected_price: null }),
      ]),
    ).toEqual([
      "NOT_FOUND",
      "FORBIDDEN",
      "DECISION_REQUIRED",
      "DECISION_REQUIRED",
      "MATCH_CHANGED",
      "MATCH_CHANGED",
      "NOT_FOUND",
      "FORBIDDEN",
      "DECISION_REQUIRED",
      "MATCH_CHANGED",
      "MATCH_CHANGED",
    ]);
    expect(await stored("matches", id)).toMatchObject({
      farmer_decision: "pending",
      buyer_decision: "pending",
    });
  });

  test("the last yes fails when the lot or requirement has changed", async ({
    expect,
  }) => {
    const prepare = async () => {
      const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
      const id = await createProposal(lot.id, requirement);
      expect(await farmerDecides(id)).toBeNull();
      return { lot, requirement, id };
    };
    const [withdrawn, paused, expired, sold] = await Promise.all([
      prepare(),
      prepare(),
      prepare(),
      prepare(),
    ]);
    const { args } = withdrawn.lot;
    const edit = (id: string, changes: object) =>
      as("buyer").from("buyer_requirements").update(changes).eq("id", id);
    const results = await Promise.all([
      call("agent", "save_harvest_lot", { ...args, p_status: "withdrawn" }),
      edit(paused.requirement, { status: "paused" }).then(({ error }) => error),
      edit(expired.requirement, {
        needed_from: day(-3),
        purchase_deadline: day(-1),
      }).then(({ error }) => error),
      edit(sold.requirement, { quantity_required_kg: 999 }).then(({ error }) => error),
    ]);
    expect(results).toEqual([null, null, null, null]);
    expect(
      await Promise.all(
        [withdrawn, paused, expired, sold].map(({ id }) => buyerDecides(id)),
      ),
    ).toEqual([
      "LOT_NOT_AVAILABLE",
      "REQUIREMENT_NOT_OPEN",
      "REQUIREMENT_EXPIRED",
      "INSUFFICIENT_QUANTITY",
    ]);
    expect((await stored("harvest_lots", sold.lot.id)).quantity_committed_kg).toBe(0);
  });
});

describe.concurrent("counter_offer", () => {
  const counter = (
    id: string,
    name: "agent" | "buyer" | "rivalBuyer",
    changes: Partial<Parameters<typeof call<"counter_offer">>[2]> = {},
  ) =>
    call(name, "counter_offer", {
      p_match_id: id,
      p_price_per_kg: 55,
      p_quantity_kg: 800,
      p_method: null,
      p_note: null,
      p_estimate: null,
      p_engine_version: null,
      ...changes,
    });

  test("new terms always reopen the other side's decision", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    expect(await farmerDecides(id)).toBeNull();

    expect(await counter(id, "buyer")).toBeNull();
    expect(await stored("matches", id)).toMatchObject({
      price_per_kg: 55,
      quantity_kg: 800,
      farmer_decision: "pending",
      buyer_decision: "accepted",
      status: "proposed",
    });
    expect((await stored("match_private", id, "match_id")).consent_method).toBeNull();
    // The farmer agreed to the old terms, so that answer cannot be used for the new ones.
    expect(await farmerDecides(id)).toBe("MATCH_CHANGED");

    expect(await counter(id, "agent")).toBe("DECISION_REQUIRED");
    expect(await counter(id, "agent", { p_method: "phone_call" })).toBeNull();
    expect(await stored("matches", id)).toMatchObject({
      farmer_decision: "accepted",
      buyer_decision: "pending",
    });
  });

  test("refuses strangers, wrong quantities and closed proposals", async ({ expect }) => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const id = await createProposal(lot.id, requirement);
    expect(await counter(id, "rivalBuyer")).toBe("NOT_FOUND");
    expect(await counter(id, "buyer", { p_quantity_kg: 1001 })).toBe(
      "INSUFFICIENT_QUANTITY",
    );
    expect(await counter(id, "buyer", { p_quantity_kg: 99 })).toBe("BELOW_MINIMUM_LOT");
    expect(await buyerDecides(id, { p_decision: "declined" })).toBeNull();
    expect(await counter(id, "buyer")).toBe("MATCH_NOT_OPEN");
  });
});

describe.concurrent("cancel_match", () => {
  const cancel = (id: string, name: "agent" | "buyer" | "rivalBuyer" = "buyer") =>
    call(name, "cancel_match", { p_match_id: id, p_reason: "Test" });

  test("returns the quantity and cancels the shipment", async ({ expect }) => {
    const { matchId, lot, requirementId } = await createSale();
    const shipment = await createShipment(matchId);
    expect(await cancel(matchId, "rivalBuyer")).toBe("NOT_FOUND");
    expect(await cancel(matchId)).toBeNull();
    expect((await stored("harvest_lots", lot.id)).quantity_available_kg).toBe(1000);
    expect(
      (await stored("buyer_requirements", requirementId)).quantity_remaining_kg,
    ).toBe(1000);
    expect((await stored("shipments", shipment)).status).toBe("cancelled");
    expect(await cancel(matchId)).toBe("MATCH_NOT_OPEN");
  });

  test("is refused once the goods have left", async ({ expect }) => {
    const [{ matchId }, vehicle] = await Promise.all([createSale(), createVehicle()]);
    const shipment = await createShipment(matchId);
    expect(await assign(shipment, vehicle)).toBeNull();
    expect(await advance(shipment, "in_transit")).toBeNull();
    expect(await cancel(matchId, "agent")).toBe("SHIPMENT_IN_PROGRESS");
  });
});

describe.concurrent("complete_match", () => {
  const complete = (
    id: string,
    collected: number | null = null,
    cost: number | null = 0,
    name: "agent" | "otherAgent" | "buyer" = "agent",
  ) =>
    call(name, "complete_match", {
      p_match_id: id,
      p_transport_cost: cost,
      p_storage_cost: 0,
      p_other_cost: 0,
      p_collected_kg: collected,
    });

  test("stores confirmed costs and returns a shortfall to the buyer", async ({
    expect,
  }) => {
    const { matchId, requirementId } = await createSale({
      delivery_mode: "buyer_pickup",
    });
    expect(await complete(matchId, 900, null)).toBe("COSTS_REQUIRED");
    expect(await complete(matchId, 0)).toBe("NOTHING_DELIVERED");
    expect(await complete(matchId, 1001)).toBe("DELIVERED_MORE_THAN_AGREED");
    expect(await complete(matchId, 900, 0, "buyer")).toBe("FORBIDDEN");
    expect(await complete(matchId, 900, 0, "otherAgent")).toBe("NOT_FOUND");

    expect(await complete(matchId, 900, 1500.5)).toBeNull();
    expect(await stored("matches", matchId)).toMatchObject({
      status: "completed",
      delivered_kg: 900,
    });
    expect(
      (await stored("match_private", matchId, "match_id")).confirmed_transport_cost,
    ).toBe(1500.5);
    expect(
      (await stored("buyer_requirements", requirementId)).quantity_remaining_kg,
    ).toBe(100);
    expect(await complete(matchId, 900)).toBe("MATCH_NOT_CONFIRMED");
  });

  test("waits for every shipment", async ({ expect }) => {
    const { matchId } = await createSale();
    await createShipment(matchId);
    expect(await complete(matchId)).toBe("SHIPMENT_IN_PROGRESS");
  });
});

describe.concurrent("fail_delivery", () => {
  const failDelivery = (
    id: string,
    reason: string | null = "The truck burned",
    name: "agent" | "otherAgent" | "buyer" = "agent",
  ) => call(name, "fail_delivery", { p_match_id: id, p_reason: reason });

  const deliver = async (matchId: string, sentKg: number, deliveredKg: number) => {
    const [shipment, vehicle] = await Promise.all([
      createShipment(matchId, { p_quantity_kg: sentKg }),
      createVehicle(),
    ]);
    return [
      await assign(shipment, vehicle),
      await advance(shipment, "in_transit"),
      await advance(shipment, "delivered", deliveredKg),
    ];
  };

  test("opens the buyer's need, but does not sell the lost crop again", async ({
    expect,
  }) => {
    const { matchId, lot, requirementId } = await createSale();
    expect(await deliver(matchId, 600, 0)).toEqual([null, null, null]);
    expect(await deliver(matchId, 400, 0)).toEqual([null, null, null]);
    expect(await failDelivery(matchId, "  ")).toBe("REASON_REQUIRED");
    expect(await failDelivery(matchId, null)).toBe("REASON_REQUIRED");
    expect(await failDelivery(matchId, "Mine", "buyer")).toBe("FORBIDDEN");
    expect(await failDelivery(matchId, "Mine", "otherAgent")).toBe("NOT_FOUND");

    expect(await failDelivery(matchId)).toBeNull();
    expect(await stored("matches", matchId)).toMatchObject({
      status: "delivery_failed",
      delivered_kg: 0,
      completed_at: null,
    });
    expect((await stored("harvest_lots", lot.id)).quantity_available_kg).toBe(0);
    expect(
      (await stored("buyer_requirements", requirementId)).quantity_remaining_kg,
    ).toBe(1000);
    const seen = await as("buyer")
      .from("match_events")
      .select("reason")
      .eq("match_id", matchId)
      .eq("event", "delivery_failed");
    expect(seen.data).toEqual([{ reason: "The truck burned" }]);
    const told = await as("buyer")
      .from("notifications")
      .select("code")
      .eq("href", `/matches/${matchId}`)
      .eq("code", "match.delivery_failed");
    expect(told.data).toHaveLength(1);
    expect(await failDelivery(matchId)).toBe("MATCH_NOT_CONFIRMED");
  });

  test("is refused while anything arrived, is open or was never sent", async ({
    expect,
  }) => {
    const { matchId } = await createSale();
    expect(await failDelivery(matchId)).toBe("DELIVERY_NOT_FAILED");
    expect(await deliver(matchId, 600, 0)).toEqual([null, null, null]);
    const open = await createShipment(matchId, { p_quantity_kg: 200 });
    expect(await failDelivery(matchId)).toBe("SHIPMENT_IN_PROGRESS");
    const cancelled = await call("agent", "cancel_shipment", {
      p_shipment_id: open,
      p_reason: null,
    });
    expect(cancelled).toBeNull();
    expect(await deliver(matchId, 400, 1)).toEqual([null, null, null]);
    expect(await failDelivery(matchId)).toBe("DELIVERY_NOT_FAILED");
  });
});

test.concurrent("a buyer cannot change what is being discussed", async ({ expect }) => {
  const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
  await createProposal(lot.id, requirement);
  const { error } = await as("buyer")
    .from("buyer_requirements")
    .update({ delivery_location_code: "multan" })
    .eq("id", requirement);
  expect(error?.message).toBe("REQUIREMENT_LOCKED");
});

test.concurrent(
  "a requirement cannot shrink below what is agreed",
  async ({ expect }) => {
    const { requirementId } = await createSale();
    const { error } = await as("buyer")
      .from("buyer_requirements")
      .update({ quantity_required_kg: 999 })
      .eq("id", requirementId);
    expect(error?.message).toContain("requirement_commitment_within_total");
  },
);
