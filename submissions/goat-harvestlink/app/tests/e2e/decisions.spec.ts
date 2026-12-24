import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  openAs,
  removeAccounts,
  run,
  service,
  waitUntilReady,
  type Account,
} from "../support/accounts";
import { addHarvest, addRequirement, addVehicle } from "../support/market";
import {
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  expectText,
  field,
  phone,
} from "../support/page-checks";

let agent: Account;
let first: Account;
let second: Account;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  agent = await createAccount({ status: "approved" });
  first = await createAccount({
    role: "buyer",
    status: "approved",
    organizationName: `First ${run}`,
  });
  second = await createAccount({
    role: "buyer",
    status: "approved",
    organizationName: `Second ${run}`,
  });
  const transport = await createAccount({
    role: "transport_provider",
    status: "approved",
  });
  await addVehicle(transport.organizationId);
});
test.afterAll(removeAccounts);

async function readMatch(id: string) {
  const { data, error } = await service
    .from("matches")
    .select(
      "status, farmer_decision, buyer_decision, price_per_kg, private:match_private(estimate, consent_method)",
    )
    .eq("id", id)
    .single();
  expect(error).toBeNull();
  return data!;
}
async function available(lotId: string) {
  const { data } = await service
    .from("harvest_lots")
    .select("quantity_available_kg")
    .eq("id", lotId)
    .single();
  return data!.quantity_available_kg;
}

/** On the agent's page of an offer. */
async function saveDecision(page: Page, answer: "accepts" | "declines") {
  await waitUntilReady(page, "method");
  await field(page, `Farmer ${answer}`).check();
  await field(page, "How did you ask the farmer?").selectOption("phone_call");
  await page.getByRole("button", { name: "Save the farmer's decision" }).click();
}

test("a sale needs both decisions, and the same produce is not sold twice", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const lotId = await addHarvest(agent.organizationId);
  await addRequirement(first.organizationId, "lahore", 2130);
  await addRequirement(second.organizationId, "sahiwal", 2080);

  const agentPage = await (await browser.newContext({ viewport: phone })).newPage();
  const firstPage = await (await browser.newContext()).newPage();
  const secondPage = await (await browser.newContext({ viewport: phone })).newPage();

  // The second buyer asks first. Nothing is reserved by that.
  await openAs(secondPage, second.email, `/harvests/${lotId}`);
  await waitUntilReady(secondPage, "price");
  await secondPage.getByRole("button", { name: "Send request" }).dblclick();
  await expect(secondPage).toHaveURL(/\/en\/matches\/[0-9a-f-]{36}$/);
  await expectText(secondPage, "Waiting for the farmer's decision.");
  const secondMatch = secondPage.url().split("/").at(-1)!;
  expect(await available(lotId)).toBe(10_000);

  // The agent proposes to the first buyer and shows the offer to the farmer.
  await openAs(agentPage, agent.email, `/harvests/${lotId}/matches`);
  const main = agentPage.getByRole("main");
  await main.getByRole("button", { name: `Propose to buyer: First ${run}` }).click();
  await expect(agentPage).toHaveURL(/\/en\/matches\/[0-9a-f-]{36}$/);
  const firstMatch = agentPage.url().split("/").at(-1)!;
  await expectNoAccessibilityViolations(agentPage);

  await waitUntilReady(agentPage, "method");
  await agentPage.getByRole("button", { name: "Save the farmer's decision" }).click();
  await expectText(agentPage, "Choose what the farmer said.");
  expect((await readMatch(firstMatch)).farmer_decision).toBe("pending");

  await main.getByRole("link", { name: "Show to farmer" }).click();
  await expect(agentPage).toHaveURL(/\/ur\/matches\/.*\/farmer/);
  await expectNoClippedUrdu(agentPage);
  await expectNoAccessibilityViolations(agentPage);
  const accept = main.getByRole("link", { name: "کسان راضی ہے" });
  const decline = main.getByRole("link", { name: "کسان راضی نہیں" });
  const look = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    const { backgroundColor, color, fontWeight } = getComputedStyle(element);
    return { width, height, backgroundColor, color, fontWeight };
  };
  expect(await accept.evaluate(look)).toEqual(await decline.evaluate(look));
  const shown = await main.locator(".text-figure bdi").first().innerText();
  await accept.click();
  await expect(agentPage).toHaveURL(/\/en\/matches\/.*farmer=accepted/);
  await waitUntilReady(agentPage, "method");
  await expect(field(agentPage, "Farmer accepts")).toBeChecked();
  await field(agentPage, "How did you ask the farmer?").selectOption("in_person");
  await agentPage.getByRole("button", { name: "Save the farmer's decision" }).click();
  await expectText(agentPage, "Waiting for the buyer's answer.");

  // Accepted by one side only: still no sale.
  const half = await readMatch(firstMatch);
  expect(half).toMatchObject({ status: "proposed", farmer_decision: "accepted" });
  const stored = [half.private].flat()[0]!;
  expect(stored.consent_method).toBe("in_person");
  const net = (stored.estimate as { net: number }).net;
  expect(shown).toContain(Math.round(net).toLocaleString("en-US"));
  expect(await available(lotId)).toBe(10_000);

  await openAs(firstPage, first.email, "/matches");
  await firstPage.getByRole("main").getByRole("link", { name: "Potato" }).click();
  const answer = firstPage.getByRole("button", { name: "Accept", exact: true });
  await expect(answer).toBeVisible();
  // The label is in every page's texts, so the page is searched for the amount itself.
  await expect(firstPage.getByRole("main")).not.toContainText("Net to farmer");
  const html = (await firstPage.content()) + (await (await firstPage.reload())!.text());
  expect(html).toContain("53.25");
  for (const secret of [String(net), Math.round(net).toLocaleString("en-US")]) {
    expect(html).not.toContain(secret);
  }
  await answer.click();
  await expectText(firstPage, "Both sides agreed.");
  await expectNoAccessibilityViolations(firstPage);
  expect((await readMatch(firstMatch)).status).toBe("confirmed");
  expect(await available(lotId)).toBe(0);

  // The second sale of the same produce is refused and changes nothing.
  await agentPage.goto(`/en/matches/${secondMatch}`);
  await saveDecision(agentPage, "accepts");
  await expectText(agentPage, "There is not enough");
  expect(await readMatch(secondMatch)).toMatchObject({
    status: "proposed",
    farmer_decision: "pending",
  });
  await saveDecision(agentPage, "declines");
  await expect(main.getByText("Declined", { exact: true }).first()).toBeVisible();
  expect((await readMatch(secondMatch)).status).toBe("declined");

  for (const path of [`matches/${firstMatch}`, "matches"]) {
    await agentPage.goto(`/ur/${path}`);
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoClippedUrdu(agentPage);
  }
});

test("new terms always need a new decision", async ({ browser }) => {
  test.setTimeout(240_000);
  const lotId = await addHarvest(agent.organizationId);
  const requirementId = await addRequirement(first.organizationId, "lahore", 2130);
  const matchId = crypto.randomUUID();
  const { error } = await service.from("matches").insert({
    id: matchId,
    lot_id: lotId,
    requirement_id: requirementId,
    agent_org_id: agent.organizationId,
    buyer_org_id: first.organizationId,
    initiated_by: "agent",
    quantity_kg: 10_000,
    price_per_kg: 53.25,
  });
  expect(error).toBeNull();
  await service
    .from("match_private")
    .insert({ match_id: matchId, agent_org_id: agent.organizationId });

  const agentPage = await (await browser.newContext({ viewport: phone })).newPage();
  const buyerPage = await (await browser.newContext({ viewport: phone })).newPage();
  await openAs(agentPage, agent.email, `/matches/${matchId}`);
  await waitUntilReady(agentPage, "method");

  // The buyer changes the price while the agent still sees the old one.
  await openAs(buyerPage, first.email, `/matches/${matchId}`);
  await waitUntilReady(buyerPage, "price");
  await field(buyerPage, "Price per maund, in rupees").fill("2000");
  await buyerPage.getByRole("button", { name: "Send new offer" }).click();
  await expectText(buyerPage, "Waiting for the farmer's decision.");

  await saveDecision(agentPage, "accepts");
  await expectText(agentPage, "Rs 2,000 per maund");
  await expect(field(agentPage, "Farmer accepts")).not.toBeChecked();
  expect((await readMatch(matchId)).farmer_decision).toBe("pending");

  // The agent answers with another price, after seeing what the farmer would keep.
  await waitUntilReady(agentPage, "price");
  await field(agentPage, "Price per maund, in rupees").fill("2100");
  await agentPage.getByRole("button", { name: "See what the farmer would keep" }).click();
  await expectText(agentPage, "The farmer agrees to this price and quantity.");
  const counter = agentPage.locator("form").filter({
    has: agentPage.getByRole("button", { name: "Send new offer" }),
  });
  await counter.getByRole("button", { name: "Send new offer" }).click();
  await expect(counter.getByText("Please fill this in.")).toBeVisible();
  await counter.getByLabel("How did you ask the farmer?").selectOption("voice_message");
  await counter.getByRole("button", { name: "Send new offer" }).click();
  await expectText(agentPage, "Waiting for the buyer's answer.");
  const countered = await readMatch(matchId);
  expect(countered).toMatchObject({
    price_per_kg: 52.5,
    farmer_decision: "accepted",
    buyer_decision: "pending",
  });

  await buyerPage.reload();
  await buyerPage.getByRole("button", { name: "Decline", exact: true }).click();
  const question = buyerPage.getByRole("dialog", { name: "Decline this offer?" });
  await question.getByRole("button", { name: "Decline" }).click();
  await expect.poll(async () => (await readMatch(matchId)).status).toBe("declined");
  await expectText(buyerPage, "The buyer declined");
});
