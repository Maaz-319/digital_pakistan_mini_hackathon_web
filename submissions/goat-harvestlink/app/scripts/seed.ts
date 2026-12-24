import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { pakistanDay } from "@/lib/dates";
import { toPricePerKg } from "@/lib/money";
import type { Database } from "@/lib/supabase/database.types";
import { toKilograms } from "@/lib/units";
import {
  accountEmail,
  accounts,
  facilities,
  harvests,
  MIN_LOT_MAUND,
  requirements,
  sampleId,
  vehicles,
  type SampleAccount,
} from "./sample-data";

// Loads the sample data, docs/SAMPLE_DATA_AND_DEMO.md section 2.
//   npm run seed                     adds it, or puts it back as it was
//   npm run seed -- --reset-sample   also removes offers, storage and loads on sample records
//   npm run seed -- --check          only says what would happen

type Client = SupabaseClient<Database>;
type Settings = { url: string; secretKey: string; password: string };

/** A problem the person at the keyboard can solve. */
export class SeedError extends Error {}

const say = (text: string) => process.stdout.write(`${text}\n`);

/** Refuses any project other than the one named in SEED_CONFIRM. Never prints a value. */
export function readSettings(env: Record<string, string | undefined>): Settings {
  const read = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new SeedError(`${name} is missing in .env.local (task M4).`);
    return value;
  };
  const url = read("NEXT_PUBLIC_SUPABASE_URL");
  const secretKey = read("SUPABASE_SECRET_KEY");
  const password = read("DEMO_USER_PASSWORD");
  const confirmed = read("SEED_CONFIRM");
  if (!URL.canParse(url) || new URL(url).hostname !== `${confirmed}.supabase.co`) {
    throw new SeedError(
      "SEED_CONFIRM is not the reference of the project in NEXT_PUBLIC_SUPABASE_URL.",
    );
  }
  if (password.length < 10) {
    throw new SeedError("DEMO_USER_PASSWORD needs at least 10 characters.");
  }
  return { url, secretKey, password };
}

type Result<Data> = { data: Data; error: { message: string } | null };

async function must<Data>(
  what: string,
  request: PromiseLike<Result<Data>>,
): Promise<Data> {
  const { data, error } = await request;
  if (error) throw new SeedError(`${what} failed: ${error.message}`);
  return data;
}

// Accounts --------------------------------------------------------------------

const PAGE = 1000;

async function findUsers(supabase: Client): Promise<Map<string, User>> {
  const wanted = new Set(accounts.map(accountEmail));
  const found = new Map<string, User>();
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) throw new SeedError(`Reading accounts failed: ${error.message}`);
    for (const user of data.users) {
      if (user.email && wanted.has(user.email)) found.set(user.email, user);
    }
    if (data.users.length < PAGE) return found;
  }
}

/** Users cannot change app_metadata, so this proves that the seed made the account. */
function checkOwnership(users: Map<string, User>): void {
  for (const [email, user] of users) {
    if (user.app_metadata.is_sample !== true) {
      throw new SeedError(`${email} exists, but this script did not create it.`);
    }
  }
}

/** Returns the id of the account's organization. */
async function saveAccount(
  supabase: Client,
  account: SampleAccount,
  existing: User | undefined,
  password: string,
): Promise<string> {
  const email = accountEmail(account);
  const { data, error } = existing
    ? await supabase.auth.admin.updateUserById(existing.id, { password })
    : await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { is_sample: true },
        user_metadata: {
          // The sign-up trigger refuses administrators, so that role is set below.
          role: account.role === "admin" ? "agent" : account.role,
          full_name: account.name,
          organization_name: account.organization,
          location_code: account.town,
          locale: "en",
        },
      });
  if (error) throw new SeedError(`Saving ${email} failed: ${error.message}`);

  const profile = await must(
    `The profile of ${email}`,
    supabase
      .from("profiles")
      .update({ role: account.role, full_name: account.name })
      .eq("id", data.user.id)
      .select("organization_id")
      .single(),
  );
  if (!profile) throw new SeedError(`${email} has no profile.`);
  await must(
    `The organization of ${email}`,
    supabase
      .from("organizations")
      .update({
        name: account.organization,
        kind: account.role,
        status: account.isWaiting ? "pending" : "approved",
        location_code: account.town,
        is_sample: true,
      })
      .eq("id", profile.organization_id),
  );
  return profile.organization_id;
}

// Records ---------------------------------------------------------------------

async function saveRecords(
  supabase: Client,
  organizationOf: (key: SampleAccount["key"]) => string,
): Promise<void> {
  const number = (index: number) => index + 1;
  const sample = { is_sample: true };

  await must(
    "Saving farmers",
    supabase.from("farmers").upsert(
      harvests.map(({ agent, farmer }, index) => ({
        id: sampleId("farmer", number(index)),
        organization_id: organizationOf(agent),
        full_name: farmer,
        archived_at: null,
        ...sample,
      })),
    ),
  );
  await must(
    "Saving farms",
    supabase.from("farms").upsert(
      harvests.map(({ agent, town }, index) => ({
        id: sampleId("farm", number(index)),
        organization_id: organizationOf(agent),
        farmer_id: sampleId("farmer", number(index)),
        location_code: town,
        archived_at: null,
      })),
    ),
  );
  // Committed quantities are left alone here. Only --reset-sample returns them.
  await must(
    "Saving harvests",
    supabase.from("harvest_lots").upsert(
      harvests.map(({ agent, crop, town, quantity, grade }, index) => ({
        id: sampleId("lot", number(index)),
        organization_id: organizationOf(agent),
        crop_code: crop,
        location_code: town,
        quantity_total_kg: toKilograms(quantity, "maund"),
        display_unit: "maund" as const,
        grade,
        harvest_date: pakistanDay(),
        status: "available" as const,
        ...sample,
      })),
    ),
  );
  await must(
    "Saving private harvest details",
    supabase.from("harvest_lot_private").upsert(
      harvests.map(({ agent }, index) => ({
        lot_id: sampleId("lot", number(index)),
        organization_id: organizationOf(agent),
        farmer_id: sampleId("farmer", number(index)),
        farm_id: sampleId("farm", number(index)),
        min_price_per_kg: null,
        notes: null,
      })),
    ),
  );
  await must(
    "Saving requirements",
    supabase.from("buyer_requirements").upsert(
      requirements.map((requirement, index) => ({
        id: sampleId("requirement", number(index)),
        organization_id: organizationOf(requirement.buyer),
        crop_code: requirement.crop,
        quantity_required_kg: toKilograms(requirement.quantity, "maund"),
        min_lot_kg: toKilograms(MIN_LOT_MAUND, "maund"),
        display_unit: "maund" as const,
        min_grade: requirement.minGrade,
        offered_price_per_kg: toPricePerKg(requirement.price, "maund"),
        delivery_location_code: requirement.town,
        delivery_mode: "delivered" as const,
        max_distance_km: null,
        needed_from: pakistanDay(requirement.neededFrom),
        purchase_deadline: pakistanDay(requirement.deadline),
        notes: null,
        status: "open" as const,
        ...sample,
      })),
    ),
  );
  await must(
    "Saving storage",
    supabase.from("storage_facilities").upsert(
      facilities.map((facility, index) => ({
        id: sampleId("facility", number(index)),
        organization_id: organizationOf("storage"),
        name: facility.name,
        location_code: facility.town,
        storage_type: facility.type,
        capacity_total_kg: facility.capacityKg,
        capacity_external_kg: 0,
        rate_per_kg_day: facility.rate,
        status: "active" as const,
        ...sample,
      })),
    ),
  );
  await must(
    "Saving storage crops",
    supabase.from("storage_facility_crops").upsert(
      facilities.flatMap(({ crops }, index) =>
        crops.map((crop_code) => ({
          facility_id: sampleId("facility", number(index)),
          crop_code,
        })),
      ),
    ),
  );
  await must(
    "Saving vehicles",
    supabase.from("vehicles").upsert(
      vehicles.map((vehicle, index) => ({
        id: sampleId("vehicle", number(index)),
        organization_id: organizationOf("transport"),
        registration_number: `SAMPLE-${number(index)}`,
        vehicle_type: vehicle.type,
        capacity_kg: vehicle.capacityKg,
        base_location_code: vehicle.town,
        rate_per_km: vehicle.ratePerKm,
        base_charge: vehicle.baseCharge,
        status: "available" as const,
        ...sample,
      })),
    ),
  );
}

// Reset -----------------------------------------------------------------------

type Activity = {
  matches: { id: string; lot_id: string; requirement_id: string }[];
  allocations: { id: string; lot_id: string; facility_id: string }[];
  shipments: { id: string; lot_id: string; vehicleIds: string[] }[];
};
type SampleIds = Record<"lots" | "requirements" | "facilities" | "vehicles", Set<string>>;

/**
 * Splits the activity that touches a sample record. An entry that also uses a real record
 * is a conflict, because removing it would change that record.
 */
export function sortActivity(
  { matches, allocations, shipments }: Activity,
  sample: SampleIds,
): { remove: Record<keyof Activity, string[]>; conflicts: string[] } {
  const remove = {
    matches: [] as string[],
    allocations: [] as string[],
    shipments: [] as string[],
  };
  const conflicts: string[] = [];
  const sort = (kind: keyof Activity, id: string, isSample: boolean[]) => {
    if (isSample.every(Boolean)) remove[kind].push(id);
    else if (isSample.some(Boolean)) conflicts.push(`${kind} ${id}`);
  };
  for (const { id, lot_id, requirement_id } of matches) {
    sort("matches", id, [
      sample.lots.has(lot_id),
      sample.requirements.has(requirement_id),
    ]);
  }
  for (const { id, lot_id, facility_id } of allocations) {
    sort("allocations", id, [
      sample.lots.has(lot_id),
      sample.facilities.has(facility_id),
    ]);
  }
  for (const { id, lot_id, vehicleIds } of shipments) {
    sort("shipments", id, [
      sample.lots.has(lot_id),
      ...vehicleIds.map((vehicleId) => sample.vehicles.has(vehicleId)),
    ]);
  }
  return { remove, conflicts };
}

/** PostgREST returns 1,000 rows at most, so larger tables are read in parts. */
async function readAll<Row>(
  what: string,
  read: (from: number, to: number) => PromiseLike<Result<Row[] | null>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const part = (await must(what, read(rows.length, rows.length + PAGE - 1))) ?? [];
    rows.push(...part);
    if (part.length < PAGE) return rows;
  }
}

async function readSampleIds(supabase: Client): Promise<SampleIds> {
  const read = async (
    table: "harvest_lots" | "buyer_requirements" | "storage_facilities" | "vehicles",
  ) =>
    new Set(
      (
        await readAll(`Reading ${table}`, (from, to) =>
          supabase
            .from(table)
            .select("id")
            .eq("is_sample", true)
            .order("id")
            .range(from, to),
        )
      ).map(({ id }) => id),
    );
  return {
    lots: await read("harvest_lots"),
    requirements: await read("buyer_requirements"),
    facilities: await read("storage_facilities"),
    vehicles: await read("vehicles"),
  };
}

async function readActivity(supabase: Client): Promise<Activity> {
  const shipments = await readAll("Reading loads", (from, to) =>
    supabase
      .from("shipments")
      .select("id, lot_id, shipment_assignments(vehicle_id)")
      .order("id")
      .range(from, to),
  );
  return {
    matches: await readAll("Reading offers", (from, to) =>
      supabase
        .from("matches")
        .select("id, lot_id, requirement_id")
        .order("id")
        .range(from, to),
    ),
    allocations: await readAll("Reading storage bookings", (from, to) =>
      supabase
        .from("storage_allocations")
        .select("id, lot_id, facility_id")
        .order("id")
        .range(from, to),
    ),
    shipments: shipments.map(({ id, lot_id, shipment_assignments }) => ({
      id,
      lot_id,
      vehicleIds: shipment_assignments.map(({ vehicle_id }) => vehicle_id),
    })),
  };
}

const IDS_PER_REQUEST = 100;

async function removeActivity(supabase: Client): Promise<void> {
  const { remove, conflicts } = sortActivity(
    await readActivity(supabase),
    await readSampleIds(supabase),
  );
  if (conflicts.length > 0) {
    throw new SeedError(
      `Nothing was changed. These records join sample data to real data:\n${conflicts.join("\n")}`,
    );
  }

  const inParts = async (ids: string[], run: (part: string[]) => Promise<unknown>) => {
    for (let start = 0; start < ids.length; start += IDS_PER_REQUEST) {
      await run(ids.slice(start, start + IDS_PER_REQUEST));
    }
  };
  // Loads first, because they refer to the other two.
  await inParts(remove.shipments, (ids) =>
    must("Removing loads", supabase.from("shipments").delete().in("id", ids)),
  );
  await inParts(remove.allocations, (ids) =>
    must(
      "Removing storage bookings",
      supabase.from("storage_allocations").delete().in("id", ids),
    ),
  );
  await inParts(remove.matches, (ids) =>
    must("Removing offers", supabase.from("matches").delete().in("id", ids)),
  );
  // Messages about them would open a missing page.
  const links = [
    ...remove.matches.map((id) => `/matches/${id}`),
    ...remove.shipments.map((id) => `/shipments/${id}`),
  ];
  await inParts(links, (hrefs) =>
    must("Removing messages", supabase.from("notifications").delete().in("href", hrefs)),
  );

  await must(
    "Restoring harvests",
    supabase
      .from("harvest_lots")
      .update({ quantity_committed_kg: 0 })
      .eq("is_sample", true),
  );
  await must(
    "Restoring requirements",
    supabase
      .from("buyer_requirements")
      .update({ quantity_committed_kg: 0 })
      .eq("is_sample", true),
  );
  await must(
    "Restoring storage",
    supabase
      .from("storage_facilities")
      .update({ capacity_reserved_kg: 0 })
      .eq("is_sample", true),
  );
  say(
    `Removed ${remove.matches.length} offers, ${remove.allocations.length} storage bookings and ${remove.shipments.length} loads.`,
  );
}

// Command ---------------------------------------------------------------------

const options = ["--check", "--reset-sample"];

async function main(args: string[]): Promise<void> {
  const unknown = args.find((argument) => !options.includes(argument));
  if (unknown)
    throw new SeedError(`Unknown option ${unknown}. Use ${options.join(" or ")}.`);
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const { url, secretKey, password } = readSettings(process.env);
  const supabase = createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const records = `${harvests.length} farmers with farms and harvests, ${requirements.length} requirements, ${facilities.length} storage places, ${vehicles.length} vehicles`;

  const users = await findUsers(supabase);
  checkOwnership(users);
  if (args.includes("--check")) {
    say("SEED_CONFIRM matches the project. Nothing was changed.");
    say(
      `Accounts to create: ${accounts.length - users.size}, to refresh: ${users.size}.`,
    );
    say(`Records to save: ${records}.`);
    return;
  }

  if (args.includes("--reset-sample")) await removeActivity(supabase);
  const organizations = new Map<string, string>();
  for (const account of accounts) {
    const existing = users.get(accountEmail(account));
    const id = await saveAccount(supabase, account, existing, password);
    organizations.set(account.key, id);
  }
  await saveRecords(supabase, (key) => {
    const id = organizations.get(key);
    if (!id) throw new SeedError(`The account ${key} is missing.`);
    return id;
  });
  say(`Sample data is ready: ${accounts.length} accounts, ${records}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    const text = error instanceof SeedError ? error.message : "The seed stopped.";
    process.stderr.write(`${text}\n`);
    if (!(error instanceof SeedError)) process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  });
}
