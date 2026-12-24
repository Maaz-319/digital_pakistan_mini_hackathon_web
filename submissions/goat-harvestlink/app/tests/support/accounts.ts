import { expect, test, type Page } from "@playwright/test";
import type { Enums } from "@/lib/supabase/database.types";
import { createAdminClient, deleteTestUsers } from "./supabase";

export const service = createAdminClient();
/** Marks the records of this worker, so that it removes only its own. */
export const run = `e2e-${crypto.randomUUID().slice(0, 8)}`;
export const password = crypto.randomUUID();
const emails: string[] = [];

/** Every account with such an address is removed by `removeAccounts`. */
export function newEmail(): string {
  const email = `${run}-${emails.length}-${test.info().workerIndex}@example.com`;
  emails.push(email);
  return email;
}

export async function removeAccounts(): Promise<void> {
  const { data, error } = await service.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const users = data.users.filter(({ email }) => email && emails.includes(email));
  const { data: profiles } = await service
    .from("profiles")
    .select("id, organization_id")
    .in(
      "id",
      users.map(({ id }) => id),
    );
  await deleteTestUsers(
    service,
    (profiles ?? []).map(({ id, organization_id }) => ({
      userId: id,
      organizationId: organization_id,
    })),
  );
}

type AccountOptions = {
  role?: Enums<"user_role">;
  status?: Enums<"org_status">;
  locale?: Enums<"app_locale">;
  organizationName?: string;
};

export type Account = {
  email: string;
  userId: string;
  organizationId: string;
  organizationName: string;
};

/** Prepares an account without the sign-up page. */
export async function createAccount({
  role = "agent",
  status = "pending",
  locale = "en",
  organizationName = run,
}: AccountOptions = {}): Promise<Account> {
  const email = newEmail();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      // The sign-up trigger refuses administrators, so that role is set afterwards.
      role: role === "admin" ? "agent" : role,
      full_name: `Test ${role}`,
      organization_name: organizationName,
      location_code: "okara",
      phone: "+923001234567",
      locale,
    },
  });
  expect(error).toBeNull();
  const userId = data.user!.id;
  const profile = await service
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("organization_id")
    .single();
  expect(profile.error).toBeNull();
  const organizationId = profile.data!.organization_id;
  const organization = await service
    .from("organizations")
    .update({ status, kind: role })
    .eq("id", organizationId);
  expect(organization.error).toBeNull();
  return { email, userId, organizationId, organizationName };
}

/** A press does nothing until React has taken over the server-rendered form. */
export async function waitUntilReady(page: Page, field = "password"): Promise<void> {
  // Next.js keeps the pages visited before in the document, hidden.
  const input = page.locator(`[name=${field}]:visible`).first();
  await expect(async () => {
    expect(
      await input.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    ).toBe(true);
  }).toPass({ timeout: 45_000 });
}

/** On the English sign-in page. */
export async function signIn(page: Page, email: string, secret = password) {
  await waitUntilReady(page);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
}

export async function openAs(page: Page, email: string, path = "/dashboard") {
  await page.goto(`/en/sign-in?next=${encodeURIComponent(path)}`);
  await signIn(page, email);
  await expect(page).toHaveURL(`/en${path}`);
}
