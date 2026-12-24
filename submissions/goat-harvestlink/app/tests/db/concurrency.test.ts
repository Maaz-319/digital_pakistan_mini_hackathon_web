import { expect, test } from "vitest";
import {
  assign,
  buyerDecides,
  call,
  createFacility,
  createLot,
  createProposal,
  createRequirement,
  createSale,
  createShipment,
  createStorageRequest,
  createVehicle,
  farmerDecides,
  newId,
  service,
  stored,
} from "./fixtures";

/** One request wins and the other gets this answer, whichever was first. */
function expectOneWinner(results: (string | null)[], refusal: string): void {
  expect(results.filter((result) => result === null)).toHaveLength(1);
  expect(results.filter((result) => result !== null)).toEqual([refusal]);
}

test("two confirmations at once cannot sell the same produce twice", async () => {
  const [lot, first, second] = await Promise.all([
    createLot(),
    createRequirement(),
    createRequirement(),
  ]);
  const matches = await Promise.all([
    createProposal(lot.id, first),
    createProposal(lot.id, second),
  ]);
  for (const id of matches) expect(await farmerDecides(id)).toBeNull();

  const results = await Promise.all(matches.map((id) => buyerDecides(id)));

  expectOneWinner(results, "INSUFFICIENT_QUANTITY");
  expect((await stored("harvest_lots", lot.id)).quantity_committed_kg).toBe(1000);
  const { data } = await service.from("matches").select("status").in("id", matches);
  expect(data?.map(({ status }) => status).sort()).toEqual(["confirmed", "proposed"]);
});

test("two approvals at once cannot fill the same storage space", async () => {
  const [facility, first, second] = await Promise.all([
    createFacility(1000),
    createLot(),
    createLot(),
  ]);
  const requests = await Promise.all([
    createStorageRequest(facility, first.id, 700),
    createStorageRequest(facility, second.id, 700),
  ]);

  const results = await Promise.all(
    requests.map((id) =>
      call("storage", "respond_to_storage", {
        p_allocation_id: id,
        p_decision: "accepted",
      }),
    ),
  );

  expectOneWinner(results, "INSUFFICIENT_CAPACITY");
  expect((await stored("storage_facilities", facility)).capacity_reserved_kg).toBe(700);
});

test("two assignments at once cannot book a vehicle twice for one day", async () => {
  const [first, second, vehicle] = await Promise.all([
    createSale(),
    createSale(),
    createVehicle(),
  ]);
  const shipments = await Promise.all([
    createShipment(first.matchId),
    createShipment(second.matchId),
  ]);

  const results = await Promise.all(shipments.map((id) => assign(id, vehicle)));

  expectOneWinner(results, "VEHICLE_BUSY");
});

test("the same proposal sent twice at once creates one match", async () => {
  const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
  const args = {
    p_id: newId(),
    p_lot_id: lot.id,
    p_requirement_id: requirement,
    p_quantity_kg: 1000,
    p_price_per_kg: 50,
  };

  const results = await Promise.all([
    call("agent", "create_match", args),
    call("agent", "create_match", args),
  ]);

  // The later request finds the finished one, or meets it while it is being saved.
  expect(results).toContain(null);
  expect([null, "MATCH_ALREADY_OPEN"]).toEqual(expect.arrayContaining(results));
  expect(await call("agent", "create_match", args)).toBeNull();
  const { data } = await service.from("matches").select("id").eq("lot_id", lot.id);
  expect(data).toEqual([{ id: args.p_id }]);
});
