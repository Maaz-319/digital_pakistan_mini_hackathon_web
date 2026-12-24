// @vitest-environment node
import { describe, expect, test } from "vitest";
import {
  accounts,
  facilities,
  harvests,
  requirements,
  sampleId,
  vehicles,
} from "./sample-data";
import { readSettings, SeedError, sortActivity } from "./seed";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://devproject.supabase.co",
  SUPABASE_SECRET_KEY: "test-secret",
  DEMO_USER_PASSWORD: "test-password",
  SEED_CONFIRM: "devproject",
};

describe("the target", () => {
  test("is accepted when it is confirmed", () => {
    expect(readSettings(env).url).toBe(env.NEXT_PUBLIC_SUPABASE_URL);
  });

  test.each([
    { SEED_CONFIRM: "otherproject" },
    { SEED_CONFIRM: "" },
    { NEXT_PUBLIC_SUPABASE_URL: "https://devproject.example.com" },
    { DEMO_USER_PASSWORD: "short" },
    { SUPABASE_SECRET_KEY: undefined },
  ])("is refused with %j, without printing a value", (change) => {
    const attempt = () => readSettings({ ...env, ...change });
    expect(attempt).toThrow(SeedError);
    expect(attempt).not.toThrow(/test-secret|test-password/);
  });
});

test("the sample data is complete and refers to its own accounts", () => {
  expect(
    [harvests, requirements, facilities, vehicles].map((rows) => rows.length),
  ).toEqual([8, 13, 3, 4]);
  const roles = new Map(accounts.map(({ key, role }) => [key, role]));
  expect(harvests.every(({ agent }) => roles.get(agent) === "agent")).toBe(true);
  expect(requirements.every(({ buyer }) => roles.get(buyer) === "buyer")).toBe(true);
  expect(sampleId("lot", 1)).toBe(sampleId("lot", 1));
  expect(sampleId("lot", 1)).not.toBe(sampleId("farm", 1));
});

describe("resetting", () => {
  const sample = {
    lots: new Set(["lot"]),
    requirements: new Set(["requirement"]),
    facilities: new Set(["facility"]),
    vehicles: new Set(["vehicle"]),
  };

  test("removes activity between sample records and ignores the rest", () => {
    const result = sortActivity(
      {
        matches: [
          { id: "m1", lot_id: "lot", requirement_id: "requirement" },
          { id: "m2", lot_id: "real", requirement_id: "real" },
        ],
        allocations: [{ id: "a1", lot_id: "lot", facility_id: "facility" }],
        shipments: [
          { id: "s1", lot_id: "lot", vehicleIds: ["vehicle"] },
          { id: "s2", lot_id: "lot", vehicleIds: [] },
          { id: "s3", lot_id: "real", vehicleIds: ["real"] },
        ],
      },
      sample,
    );
    expect(result).toEqual({
      remove: { matches: ["m1"], allocations: ["a1"], shipments: ["s1", "s2"] },
      conflicts: [],
    });
  });

  test("reports activity that also uses a real record", () => {
    const { conflicts } = sortActivity(
      {
        matches: [{ id: "m1", lot_id: "real", requirement_id: "requirement" }],
        allocations: [{ id: "a1", lot_id: "lot", facility_id: "real" }],
        shipments: [{ id: "s1", lot_id: "lot", vehicleIds: ["vehicle", "real"] }],
      },
      sample,
    );
    expect(conflicts).toEqual(["matches m1", "allocations a1", "shipments s1"]);
  });
});
