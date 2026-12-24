import type { TestProject } from "vitest/node";
import {
  createAdminClient,
  createUserClient,
  deleteTestUsers,
  type Client,
} from "../support/supabase";

const people = {
  admin: { role: "admin", status: "approved" },
  agent: { role: "agent", status: "approved" },
  otherAgent: { role: "agent", status: "approved" },
  suspendedAgent: { role: "agent", status: "suspended" },
  buyer: { role: "buyer", status: "approved" },
  rivalBuyer: { role: "buyer", status: "approved" },
  pendingBuyer: { role: "buyer", status: "pending" },
  storage: { role: "storage_provider", status: "approved" },
  transport: { role: "transport_provider", status: "approved" },
} as const;

export type PersonName = keyof typeof people;
export type Person = { userId: string; organizationId: string; accessToken: string };
export type People = Record<PersonName, Person>;

declare module "vitest" {
  interface ProvidedContext {
    people: People;
  }
}

type Created = { userId: string; organizationId: string };

async function createPerson(
  admin: Client,
  name: PersonName,
  prefix: string,
  created: Created[],
): Promise<[PersonName, Person]> {
  const { role, status } = people[name];
  const email = `${prefix}-${name.toLowerCase()}@example.com`;
  const password = crypto.randomUUID();
  const user = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      // The sign-up trigger refuses administrators, so that role is set afterwards.
      role: role === "admin" ? "agent" : role,
      full_name: `Test ${name}`,
      organization_name: `${prefix} ${name}`,
      location_code: "okara",
    },
  });
  if (user.error) throw new Error(`Creating ${name} failed: ${user.error.message}`);
  const userId = user.data.user.id;
  const profile = await admin
    .from("profiles")
    .select("organization_id")
    .eq("id", userId)
    .single();
  if (profile.error) throw new Error(`Reading ${name} failed: ${profile.error.message}`);
  const organizationId = profile.data.organization_id;
  created.push({ userId, organizationId });

  const organization = await admin
    .from("organizations")
    .update({ status, kind: role })
    .eq("id", organizationId);
  if (organization.error) throw new Error(organization.error.message);
  if (role === "admin") {
    const { error } = await admin.from("profiles").update({ role }).eq("id", userId);
    if (error) throw new Error(error.message);
  }

  const signedIn = await createUserClient().auth.signInWithPassword({ email, password });
  if (signedIn.error) throw new Error(`Sign-in failed: ${signedIn.error.message}`);
  const accessToken = signedIn.data.session.access_token;
  return [name, { userId, organizationId, accessToken }];
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const admin = createAdminClient();
  const prefix = `dbtest-${crypto.randomUUID().slice(0, 8)}`;
  const created: Created[] = [];
  const names = Object.keys(people) as PersonName[];

  // Wait for all of them, so that a failure still leaves a complete list to remove.
  const results = await Promise.allSettled(
    names.map((name) => createPerson(admin, name, prefix, created)),
  );
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    await deleteTestUsers(admin, created);
    throw failed.reason;
  }
  const entries = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );
  project.provide("people", Object.fromEntries(entries) as People);
  return () => deleteTestUsers(admin, created);
}
