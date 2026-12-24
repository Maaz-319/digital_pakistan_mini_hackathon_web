import { expect, test } from "@playwright/test";
import {
  createAccount,
  newEmail,
  password,
  removeAccounts,
  run,
  service,
  signIn,
  waitUntilReady,
} from "../support/accounts";

test.afterAll(removeAccounts);

test("a new buyer signs up and waits for approval (E1, first half)", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/en");
  // The landing page offers it at the top and again at the end.
  await page.getByRole("link", { name: "Create account" }).first().click();
  await waitUntilReady(page);
  const roles = page.getByRole("radio");
  await expect(roles).toHaveCount(4);

  await page.getByRole("button", { name: "Create account" }).click();
  await expect(roles.first()).toBeFocused();

  await page.getByRole("radio", { name: /Buyer/ }).check();
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel("Business name").fill(run);
  await page.getByLabel("Town").selectOption({ label: "Faisalabad" });
  await page.getByLabel("Phone number").fill("0300 1234567");
  await page.getByLabel("Email").fill(newEmail());
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/en/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Waiting for approval",
  );
  await expect(page.getByRole("main")).toContainText(run);
  await expect(page.getByRole("main")).toContainText("Buyer");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("an address that is taken gets the neutral answer", async ({ page }) => {
  const { email } = await createAccount();
  await page.goto("/en/sign-up");
  await waitUntilReady(page);
  await page.getByRole("radio", { name: /Transporter/ }).check();
  await page.getByLabel("Your name").fill("Someone Else");
  await page.getByLabel("Business name").fill(run);
  await page.getByLabel("Town").selectOption("okara");
  await page.getByLabel("Phone number").fill("03001234567");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await page.getByRole("button", { name: "Create account" }).click();

  const answer = page.getByRole("main").getByRole("alert");
  await expect(answer).toContainText("We could not create this account.");
  await expect(answer.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Business name")).toHaveValue(run);
});

test("sign-in returns to the page that was asked for, and signs out", async ({
  page,
}) => {
  const { email } = await createAccount();
  await page.goto("/en/dashboard?from=test");
  await expect(page).toHaveURL("/en/sign-in?next=%2Fdashboard%3Ffrom%3Dtest");

  await signIn(page, email, "not the password");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "The email or password is not correct.",
  );
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/en/dashboard?from=test");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/en");
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL(/\/en\/sign-in/);
});

test("sign-in never leads to another site", async ({ page }) => {
  const { email } = await createAccount();
  await page.goto("/en/sign-in?next=https://evil.example/dashboard");
  await signIn(page, email);
  await expect(page).toHaveURL("/en/dashboard");
});

test("the chosen language is saved and used at the next sign-in", async ({
  page,
  browser,
}) => {
  const { email } = await createAccount();
  await page.goto("/en/sign-in");
  await signIn(page, email);
  await expect(page).toHaveURL("/en/dashboard");
  await page.getByRole("link", { name: "اردو" }).click();
  await expect(page).toHaveURL("/ur/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("منظوری کا انتظار");

  // Another device has no cookies, so the language can only come from the profile.
  const otherDevice = await browser.newContext();
  const otherPage = await otherDevice.newPage();
  await otherPage.goto("/en/sign-in");
  await signIn(otherPage, email);
  await expect(otherPage).toHaveURL("/ur/dashboard");
  await otherDevice.close();
});

test("a used or invalid email link explains itself", async ({ page }) => {
  await page.goto("/auth/confirm?type=recovery&token_hash=invalid&next=/ur/dashboard");
  await expect(page).toHaveURL("/en/link-expired");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This link no longer works",
  );
});

test("a recovery link opens the new password page, and the password works", async ({
  page,
}) => {
  const { email } = await createAccount();
  const link = await service.auth.admin.generateLink({ type: "recovery", email });
  expect(link.error).toBeNull();
  const token = link.data.properties?.hashed_token ?? "";
  await page.goto(
    `/auth/confirm?type=recovery&token_hash=${token}&next=http://localhost:3000/en/update-password`,
  );
  await expect(page).toHaveURL("/en/update-password");

  const newPassword = crypto.randomUUID();
  await waitUntilReady(page);
  await page.getByLabel("New password").fill(newPassword);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL("/en/dashboard");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/en");
  await page.goto("/en/sign-in");
  await signIn(page, email, newPassword);
  await expect(page).toHaveURL("/en/dashboard");
});

test("password recovery says that it is not available yet", async ({ page }) => {
  await page.goto("/en/forgot-password");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Password recovery is not available yet",
  );
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("the health check answers without details", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
