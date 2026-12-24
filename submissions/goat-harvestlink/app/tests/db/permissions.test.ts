import { execFileSync } from "node:child_process";
import { beforeAll, describe, expect, test } from "vitest";
import type { PersonName } from "./global-setup";
import {
  as,
  call,
  createFacility,
  createFarm,
  createLot,
  createProposal,
  createRequirement,
  createSale,
  createShipment,
  createVehicle,
  day,
  farmerDecides,
  newId,
  people,
  service,
  signedOut,
  stored,
  withoutTypes,
  type TableName,
} from "./fixtures";
import { publishableKey, supabaseUrl } from "../support/supabase";

const DENIED = "42501";
const everyone = Object.keys(people) as PersonName[];

type Sale = Awaited<ReturnType<typeof createSale>>;
let sale: Sale;
let draftLot: string;
let facility: string;
let vehicle: string;
let shipment: string;

beforeAll(async () => {
  [sale, draftLot, facility, vehicle] = await Promise.all([
    createSale(),
    createLot({ p_status: "draft" }).then((lot) => lot.id),
    createFacility(),
    createVehicle(),
  ]);
  shipment = await createShipment(sale.matchId);
});

/** Who sees this row when they ask the Data API for it by id? */
async function readers(table: TableName, id: string, key = "id"): Promise<PersonName[]> {
  const visible = await Promise.all(
    everyone.map(async (name) => {
      const { data, error } = await withoutTypes(as(name))
        .from(table)
        .select(key)
        .eq(key, id);
      expect(error).toBeNull();
      return data?.length === 1;
    }),
  );
  return everyone.filter((_, index) => visible[index]);
}

test("every table in public has RLS enabled", () => {
  const sql =
    "select count(*)::int as tables, (count(*) filter (where not relrowsecurity))::int as open " +
    "from pg_class c join pg_namespace n on n.oid = c.relnamespace " +
    "where n.nspname = 'public' and c.relkind = 'r'";
  // The Data API cannot read the catalogue, so this uses the linked CLI, read-only.
  const output = execFileSync(
    process.execPath,
    [
      "node_modules/supabase/dist/supabase.js",
      "db",
      "query",
      "--remote",
      "--read-only",
      sql,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  expect(output).toMatch(/"tables":\s*23\b/);
  expect(output).toMatch(/"open":\s*0\b/);
});

describe("reading", () => {
  test("the farmer behind a lot and the minimum price: only the agent", async () => {
    expect(await readers("harvest_lot_private", sale.lot.id, "lot_id")).toEqual([
      "agent",
    ]);
  });

  test("consent, estimate and confirmed costs: only the agent", async () => {
    expect(await readers("match_private", sale.matchId, "match_id")).toEqual(["agent"]);
  });

  test("farmers and farms: only their agent, not even the administrator", async () => {
    const farmId = await createFarm();
    const { farmer_id } = await stored("farms", farmId);
    expect(await readers("farms", farmId)).toEqual(["agent"]);
    expect(await readers("farmers", farmer_id)).toEqual(["agent"]);
  });

  test("an available lot: approved buyers, but not another agent", async () => {
    expect(await readers("harvest_lots", sale.lot.id)).toEqual([
      "admin",
      "agent",
      "buyer",
      "rivalBuyer",
    ]);
  });

  test("a draft lot: only its agent and the administrator", async () => {
    expect(await readers("harvest_lots", draftLot)).toEqual(["admin", "agent"]);
  });

  test("a requirement: approved agents, but not a rival buyer", async () => {
    expect(await readers("buyer_requirements", sale.requirementId)).toEqual([
      "admin",
      "agent",
      "otherAgent",
      "buyer",
    ]);
  });

  test("a match and its history: the two parties and the administrator", async () => {
    const parties = ["admin", "agent", "buyer"];
    expect(await readers("matches", sale.matchId)).toEqual(parties);
    const { data } = await as("rivalBuyer")
      .from("match_events")
      .select("id")
      .eq("match_id", sale.matchId);
    expect(data).toEqual([]);
  });

  test("facilities and vehicles: their owner, approved agents, administrator", async () => {
    const agents = ["admin", "agent", "otherAgent"];
    expect(await readers("storage_facilities", facility)).toEqual([...agents, "storage"]);
    expect(await readers("vehicles", vehicle)).toEqual([...agents, "transport"]);
  });

  test("a shipment without a vehicle: agent, buyer and administrator", async () => {
    expect(await readers("shipments", shipment)).toEqual(["admin", "agent", "buyer"]);
  });

  test("an unapproved organization: only its own member and the administrator", async () => {
    const { organizationId } = people.pendingBuyer;
    expect(await readers("organizations", organizationId)).toEqual([
      "admin",
      "pendingBuyer",
    ]);
  });

  test("notifications: only the person they are for", async () => {
    const { data } = await service
      .from("notifications")
      .select("id")
      .eq("user_id", people.buyer.userId)
      .limit(1)
      .single();
    expect(await readers("notifications", data!.id)).toEqual(["buyer"]);
  });

  test("the audit log: only the administrator", async () => {
    const { data } = await service
      .from("audit_logs")
      .select("id")
      .eq("entity_id", sale.matchId)
      .limit(1)
      .single();
    const visible = await Promise.all(
      everyone.map(async (name) => {
        const rows = await as(name).from("audit_logs").select("id").eq("id", data!.id);
        return rows.data?.length === 1;
      }),
    );
    expect(everyone.filter((_, index) => visible[index])).toEqual(["admin"]);
  });
});

describe("signed out", () => {
  test("towns and crops can be read", async () => {
    const [towns, crops] = await Promise.all([
      signedOut.from("locations").select("code"),
      signedOut.from("crops").select("code"),
    ]);
    expect(towns.data?.length).toBeGreaterThanOrEqual(12);
    expect(crops.data?.length).toBeGreaterThanOrEqual(6);
  });

  test("nothing else can be read", async () => {
    const tables = [
      "matching_assumptions",
      "organizations",
      "profiles",
      "farmers",
      "farms",
      "harvest_lots",
      "harvest_lot_private",
      "buyer_requirements",
      "storage_facilities",
      "storage_facility_crops",
      "matches",
      "match_private",
      "match_events",
      "match_feedback",
      "storage_allocations",
      "vehicles",
      "shipments",
      "shipment_assignments",
      "shipment_events",
      "notifications",
      "audit_logs",
    ] as const;
    const codes = await Promise.all(
      tables.map(async (table) => (await signedOut.from(table).select("*")).error?.code),
    );
    expect(codes).toEqual(tables.map(() => DENIED));
  });

  test("functions cannot be called", async () => {
    const { error } = await signedOut.rpc("cancel_match", {
      p_match_id: sale.matchId,
      p_reason: "",
    });
    expect(error?.code).toBe(DENIED);
  });
});

describe("protected columns", () => {
  test("nobody changes a role, a status, a counter or the sample flag", async () => {
    const own = people.agent.organizationId;
    const attempts = await Promise.all([
      as("agent")
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", people.agent.userId),
      as("pendingBuyer")
        .from("organizations")
        .update({ status: "approved" })
        .eq("id", people.pendingBuyer.organizationId),
      as("agent").from("organizations").update({ is_sample: true }).eq("id", own),
      as("agent")
        .from("harvest_lots")
        .update({ quantity_committed_kg: 0 })
        .eq("id", sale.lot.id),
      as("buyer")
        .from("buyer_requirements")
        .update({ quantity_committed_kg: 0 })
        .eq("id", sale.requirementId),
      as("storage")
        .from("storage_facilities")
        .update({ capacity_reserved_kg: 0 })
        .eq("id", facility),
      as("agent").from("matches").update({ status: "completed" }).eq("id", sale.matchId),
      as("transport")
        .from("shipments")
        .update({ status: "delivered" })
        .eq("id", shipment),
      as("admin")
        .from("organizations")
        .update({ status: "approved" })
        .eq("id", people.pendingBuyer.organizationId),
    ]);
    expect(attempts.map(({ error }) => error?.code)).toEqual(attempts.map(() => DENIED));
  });

  test("lots and matches cannot be inserted directly", async () => {
    const lot = await as("agent").from("harvest_lots").insert({
      organization_id: people.agent.organizationId,
      crop_code: "potato",
      location_code: "okara",
      quantity_total_kg: 1,
      grade: "A",
      harvest_date: day(),
    });
    const match = await as("agent").from("matches").insert({
      lot_id: sale.lot.id,
      requirement_id: sale.requirementId,
      agent_org_id: people.agent.organizationId,
      buyer_org_id: people.buyer.organizationId,
      initiated_by: "agent",
      quantity_kg: 1,
      price_per_kg: 1,
    });
    expect([lot.error?.code, match.error?.code]).toEqual([DENIED, DENIED]);
  });

  test("nobody deletes a record", async () => {
    const { error } = await as("agent").from("farmers").delete().eq("id", newId());
    expect(error?.code).toBe(DENIED);
  });
});

describe("writing", () => {
  test("each role changes its own records", async () => {
    const name = `Renamed ${newId().slice(0, 8)}`;
    const results = await Promise.all([
      as("agent")
        .from("organizations")
        .update({ contact_phone: "+923001234567" })
        .eq("id", people.agent.organizationId)
        .select("id"),
      as("storage")
        .from("storage_facilities")
        .update({ name })
        .eq("id", facility)
        .select("id"),
      as("transport")
        .from("vehicles")
        .update({ rate_per_km: 90 })
        .eq("id", vehicle)
        .select("id"),
      as("pendingBuyer")
        .from("profiles")
        .update({ preferred_locale: "ur" })
        .eq("id", people.pendingBuyer.userId)
        .select("id"),
    ]);
    expect(results.map(({ data }) => data?.length)).toEqual([1, 1, 1, 1]);
  });

  test("another organization's records do not change", async () => {
    const results = await Promise.all([
      as("rivalBuyer")
        .from("buyer_requirements")
        .update({ notes: "x" })
        .eq("id", sale.requirementId)
        .select("id"),
      as("agent")
        .from("vehicles")
        .update({ rate_per_km: 1 })
        .eq("id", vehicle)
        .select("id"),
      as("agent")
        .from("storage_facilities")
        .update({ name: "Mine now" })
        .eq("id", facility)
        .select("id"),
      as("agent")
        .from("profiles")
        .update({ full_name: "Someone else" })
        .eq("id", people.buyer.userId)
        .select("id"),
    ]);
    expect(results.map(({ data }) => data)).toEqual([[], [], [], []]);
  });

  test("a farmer cannot be added to another organization", async () => {
    const { error } = await as("agent").from("farmers").insert({
      organization_id: people.otherAgent.organizationId,
      full_name: "Test Farmer",
    });
    expect(error?.code).toBe(DENIED);
  });

  test("a pending or suspended organization publishes nothing", async () => {
    const farmer = await as("suspendedAgent").from("farmers").insert({
      organization_id: people.suspendedAgent.organizationId,
      full_name: "Test Farmer",
    });
    const requirement = await as("pendingBuyer")
      .from("buyer_requirements")
      .insert({
        organization_id: people.pendingBuyer.organizationId,
        crop_code: "potato",
        quantity_required_kg: 1,
        min_grade: "C",
        offered_price_per_kg: 1,
        delivery_location_code: "lahore",
        needed_from: day(),
        purchase_deadline: day(1),
      });
    expect([farmer.error?.code, requirement.error?.code]).toEqual([DENIED, DENIED]);
  });

  test("only the administrator edits crops, towns and cost assumptions", async () => {
    const asAgent = await as("agent")
      .from("matching_assumptions")
      .update({ road_factor: 9 })
      .eq("id", 1)
      .select("id");
    expect(asAgent.data).toEqual([]);

    const { road_factor } = await stored("matching_assumptions", "1");
    const asAdmin = await as("admin")
      .from("matching_assumptions")
      .update({ road_factor })
      .eq("id", 1)
      .select("id");
    expect(asAdmin.data).toHaveLength(1);

    const town = await as("agent").from("locations").insert({
      code: "test_town",
      name_en: "Test",
      name_ur: "Test",
      name_roman: "Test",
      latitude: 31,
      longitude: 73,
    });
    expect(town.error?.code).toBe(DENIED);
  });

  test("a suspended buyer cannot rate a completed sale", async () => {
    const { matchId } = await createSale({ delivery_mode: "buyer_pickup" });
    const completed = await call("agent", "complete_match", {
      p_match_id: matchId,
      p_transport_cost: 0,
      p_storage_cost: 0,
      p_other_cost: 0,
      p_collected_kg: 1000,
    });
    expect(completed).toBeNull();
    const rate = () =>
      as("buyer").from("match_feedback").insert({
        match_id: matchId,
        organization_id: people.buyer.organizationId,
        rating: 5,
      });
    const setStatus = (status: "approved" | "suspended") =>
      service
        .from("organizations")
        .update({ status })
        .eq("id", people.buyer.organizationId);

    await setStatus("suspended");
    try {
      expect((await rate()).error?.code).toBe(DENIED);
    } finally {
      await setStatus("approved");
    }
    expect((await rate()).error).toBeNull();
  });
});

describe("functions", () => {
  test("a buyer cannot record the farmer's decision", async () => {
    const [lot, requirement] = await Promise.all([createLot(), createRequirement()]);
    const matchId = await createProposal(lot.id, requirement);
    expect(await farmerDecides(matchId, {}, "buyer")).toBe("FORBIDDEN");
    expect(await stored("matches", matchId)).toMatchObject({
      farmer_decision: "pending",
      status: "proposed",
    });
  });

  test("the private schema cannot be reached", async () => {
    const request = (path: string, profile?: string) =>
      fetch(`${supabaseUrl}/rest/v1/rpc/${path}`, {
        method: "POST",
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${people.agent.accessToken}`,
          "Content-Type": "application/json",
          ...(profile && { "Content-Profile": profile }),
        },
        body: JSON.stringify({ p_match_id: sale.matchId }),
      });
    expect((await request("confirm_match", "private")).status).toBe(406);
    expect((await request("confirm_match")).status).toBe(404);
  });

  test("only the administrator approves an organization", async () => {
    const approve = (name: PersonName, id: string) =>
      call(name, "set_organization_status", { p_org_id: id, p_status: "pending" });
    const { organizationId } = people.pendingBuyer;
    expect(await approve("pendingBuyer", organizationId)).toBe("FORBIDDEN");
    expect(await approve("admin", newId())).toBe("NOT_FOUND");
    expect(await approve("admin", organizationId)).toBeNull();
  });

  test("approval and suspension count at once, with the same session", async () => {
    const { organizationId: p_org_id } = people.pendingBuyer;
    const setStatus = (p_status: "approved" | "suspended" | "pending") =>
      call("admin", "set_organization_status", { p_org_id, p_status });
    const publish = () => createRequirement({}, "pendingBuyer");
    const marketRow = async (id: string) =>
      (await as("agent").from("buyer_requirements").select("id").eq("id", id)).data;
    try {
      expect(await setStatus("approved")).toBeNull();
      const id = await publish();
      expect(await marketRow(id)).toHaveLength(1);

      expect(await setStatus("suspended")).toBeNull();
      expect(await marketRow(id)).toHaveLength(0);
      const refused = await as("pendingBuyer")
        .from("buyer_requirements")
        .update({ status: "paused" })
        .eq("id", id)
        .select("id");
      expect(refused.data).toEqual([]);
    } finally {
      expect(await setStatus("pending")).toBeNull();
    }
    const log = await as("admin")
      .from("audit_logs")
      .select("action")
      .eq("entity_id", p_org_id)
      .in("action", ["organization.approved", "organization.suspended"]);
    expect(log.data).toHaveLength(2);
  });
});

describe("sign-up", () => {
  const signUp = (role?: string) =>
    service.auth.admin.createUser({
      email: `dbtest-${newId()}@example.com`,
      password: newId(),
      user_metadata: { role, full_name: "Test Person" },
    });

  test("the administrator role and a missing role are refused", async () => {
    const results = await Promise.all([signUp("admin"), signUp()]);
    expect(results.map(({ data }) => data.user)).toEqual([null, null]);
    expect(results.every(({ error }) => error !== null)).toBe(true);
  });
});
