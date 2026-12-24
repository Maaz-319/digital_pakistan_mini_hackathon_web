import { expect, test, type Page } from "@playwright/test";
import { pakistanDay } from "@/lib/dates";
import {
  createAccount,
  password,
  removeAccounts,
  run,
  waitUntilReady,
} from "../support/accounts";
import {
  currentStep,
  expectNoClippedUrdu,
  pageOverflow,
  phone,
} from "../support/page-checks";
import en from "../../messages/en.json";
import ur from "../../messages/ur.json";

const desktop = { width: 1440, height: 900 };
const journeys = [
  { locale: "en", messages: en, viewport: desktop, name: "in English on a desktop" },
  // Contains journey E8: a farmer, a harvest and its buyers, in Urdu on a phone.
  { locale: "ur", messages: ur, viewport: phone, name: "in Urdu on a phone (E8)" },
] as const;

test.afterEach(removeAccounts);

for (const { locale, messages, viewport, name } of journeys) {
  /** The text of a message, so one journey runs in both languages. */
  const say = (key: string, values: Record<string, string> = {}): string => {
    const text = key
      .split(".")
      .reduce<unknown>((tree, part) => (tree as Record<string, unknown>)[part], messages);
    expect(typeof text, key).toBe("string");
    return Object.entries(values).reduce(
      (result, [placeholder, value]) => result.replaceAll(`{${placeholder}}`, value),
      text as string,
    );
  };

  // Every page after the sign-in is reached with a link or a button.
  test(`a whole sale without the address bar, ${name}`, async ({ browser }, testInfo) => {
    test.setTimeout(600_000);
    const problems: string[] = [];
    const tag = run.slice(4);
    const names = {
      buyer: `Buyer ${tag}`,
      store: `Store ${tag}`,
      farmer: locale === "en" ? "Muhammad Aslam" : "محمد اسلم",
      plate: `J-${tag.toUpperCase()}`,
    };

    const shown = (page: Page, role: "button" | "link", label: string | RegExp) =>
      page
        .getByRole("main")
        .getByRole(role, { name: label, exact: true })
        .filter({ visible: true })
        .first();
    const press = (page: Page, key: string) => shown(page, "button", say(key)).click();
    const follow = (page: Page, key: string) => shown(page, "link", say(key)).click();
    const input = (page: Page, key: string) =>
      page.getByLabel(say(key), { exact: true }).filter({ visible: true }).first();
    const expectSaid = (page: Page, key: string) =>
      expect(
        page.getByRole("main").getByText(say(key)).filter({ visible: true }).first(),
      ).toBeVisible();
    const choose = async (page: Page, label: string, search: string) => {
      await page
        .getByRole("combobox", { name: new RegExp(`^${label}`) })
        .filter({ visible: true })
        .click();
      await page.getByPlaceholder(say("filters.search")).fill(search);
      await page.getByRole("option").filter({ visible: true }).first().click();
    };
    const arriveAt = async (page: Page, path: string) => {
      await expect(page).toHaveURL(new RegExp(`/${locale}/${path}(\\?.*)?$`));
      const title = page.getByRole("main").getByRole("heading", { level: 1 });
      await expect(title.filter({ visible: true })).toBeVisible();
      expect(await pageOverflow(page)).toBe(0);
    };
    const uuid = "[0-9a-f-]{36}";
    /** With the side navigation, or on a phone with the bottom bar and its menu. */
    const open = async (page: Page, item: string, path: string) => {
      const link = () =>
        page
          .getByRole("link", { name: say(`nav.${item}`), exact: true })
          .and(page.locator("nav a, [role=dialog] a"))
          .filter({ visible: true })
          .first();
      if (!(await link().isVisible())) {
        await page
          .getByRole("button", { name: say("common.more"), exact: true })
          .filter({ visible: true })
          .click();
      }
      await link().click();
      await arriveAt(page, path);
    };
    const signIn = async (
      role: "agent" | "buyer" | "storage_provider" | "transport_provider",
      organizationName: string,
    ) => {
      const account = await createAccount({
        role,
        status: "approved",
        locale,
        organizationName,
      });
      const context = await browser.newContext({
        viewport,
        recordVideo: process.env.RECORD
          ? { dir: testInfo.outputPath(role), size: viewport }
          : undefined,
      });
      const page = await context.newPage();
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(`${role}: ${message.text()}`);
      });
      page.on("pageerror", (error) => problems.push(`${role}: ${error.message}`));
      await page.goto(`/${locale}/sign-in`);
      await waitUntilReady(page);
      await page.locator("[name=email]:visible").fill(account.email);
      await page.locator("[name=password]:visible").fill(password);
      await press(page, "auth.signIn.submit");
      await arriveAt(page, "dashboard");
      return page;
    };

    const buyer = await signIn("buyer", names.buyer);
    await follow(buyer, "requirements.new");
    await arriveAt(buyer, "requirements/new");
    await waitUntilReady(buyer, "quantity");
    await input(buyer, "trade.crop").selectOption("potato");
    await input(buyer, "requirements.quantity").fill("250");
    await input(buyer, "requirements.minGrade").selectOption("B");
    await input(buyer, "requirements.price.maund").fill("2190");
    await choose(buyer, say("requirements.town"), "fais");
    await input(buyer, "requirements.neededFrom").fill(pakistanDay(9));
    await input(buyer, "requirements.deadline").fill(pakistanDay(16));
    await press(buyer, "requirements.publish");
    await arriveAt(buyer, `requirements/${uuid}`);

    const owner = await signIn("storage_provider", names.store);
    await open(owner, "storage", "storage");
    await follow(owner, "storage.facilities.new");
    await arriveAt(owner, "storage/facilities/new");
    await waitUntilReady(owner, "name");
    await input(owner, "storage.form.name").fill(names.store);
    await choose(owner, say("auth.fields.town"), "okara");
    await input(owner, "storage.facilities.type").selectOption("cold");
    await input(owner, "storage.form.total").fill("60");
    await input(owner, "storage.form.charge").fill("2");
    const potato = locale === "en" ? "Potato" : "آلو";
    await owner.getByLabel(potato, { exact: true }).filter({ visible: true }).check();
    await press(owner, "common.save");
    await arriveAt(owner, `storage/facilities/${uuid}`);

    const carrier = await signIn("transport_provider", `Carrier ${tag}`);
    await open(carrier, "vehicles", "vehicles");
    await follow(carrier, "vehicles.new");
    await arriveAt(carrier, "vehicles/new");
    await waitUntilReady(carrier, "registration");
    await input(carrier, "vehicles.registration").fill(names.plate);
    await input(carrier, "vehicles.type").selectOption("medium_truck");
    await input(carrier, "vehicles.form.capacity").fill("10");
    await choose(carrier, say("vehicles.base"), "okara");
    await input(carrier, "vehicles.form.rate").fill("190");
    await input(carrier, "vehicles.form.baseCharge").fill("4000");
    await press(carrier, "common.save");
    await arriveAt(carrier, "vehicles");

    // The agent registers a farmer and a harvest, and sees who pays the farmer most.
    const agent = await signIn("agent", `Agent ${tag}`);
    await follow(agent, "harvests.new");
    await arriveAt(agent, "harvests/new");
    await waitUntilReady(agent, "quantity");
    await press(agent, "farmers.add");
    const dialog = agent.getByRole("dialog");
    await dialog.getByLabel(say("farmers.name")).fill(names.farmer);
    await choose(agent, say("auth.fields.town"), "okara");
    await dialog.getByRole("button", { name: say("farmers.saveFarmer") }).click();
    await expect(dialog).toHaveCount(0);
    await input(agent, "trade.crop").selectOption("potato");
    await input(agent, "trade.quantity").fill("250");
    await input(agent, "trade.grade").selectOption("B");
    await press(agent, "harvests.register");
    await expect(agent.getByText(say("harvests.published"))).toBeVisible();
    await arriveAt(agent, `harvests/${uuid}`);
    await follow(agent, "matching.find");
    await arriveAt(agent, `harvests/${uuid}/matches`);
    const agentMain = agent.getByRole("main");
    const option = agentMain.getByRole("listitem").filter({ hasText: names.buyer });
    await expect(option.getByRole("heading", { level: 3 })).toHaveText(names.buyer);
    await expect(
      option.getByRole("list", { name: say("matching.reasons.label") }),
    ).toBeVisible();
    if (locale === "ur") await expectNoClippedUrdu(agent);
    const propose = say("matching.proposeTo", { buyer: names.buyer });
    await shown(agent, "button", propose).click();
    await arriveAt(agent, `matches/${uuid}`);

    // The farmer reads the offer in Urdu and answers.
    await follow(agent, "matching.showFarmer");
    await expect(agent).toHaveURL(/\/ur\/matches\/.*\/farmer/);
    await shown(agent, "link", ur.farmerView.accept).click();
    await arriveAt(agent, `matches/${uuid}`);
    await waitUntilReady(agent, "method");
    await input(agent, "matches.decision.method").selectOption("in_person");
    await press(agent, "matches.decision.save");
    await expectSaid(agent, "matches.next.waitBuyer");

    // The notification brings the buyer to the offer.
    const bell = new RegExp(say("common.notifications"));
    await buyer.getByRole("button", { name: bell }).filter({ visible: true }).click();
    await buyer
      .locator("[data-radix-popper-content-wrapper]")
      .getByRole("link")
      .first()
      .click();
    await arriveAt(buyer, `matches/${uuid}`);
    await press(buyer, "matches.answer.accept");
    await expectSaid(buyer, "matches.next.confirmed");

    // Nine days in the store.
    const openSale = async () => {
      await open(agent, "matches", "matches");
      await shown(agent, "link", potato).click();
      await arriveAt(agent, `matches/${uuid}`);
    };
    await openSale();
    await expectSaid(agent, "matches.next.deliver");
    await follow(agent, "storage.tabs.find");
    await arriveAt(agent, "storage");
    await shown(
      agent,
      "button",
      say("storage.find.requestOf", { name: names.store }),
    ).click();
    await arriveAt(agent, "storage/allocations");
    await open(owner, "dashboard", "dashboard");
    await owner
      .getByRole("main")
      .locator('a[href$="/storage/requests"]:visible')
      .first()
      .click();
    await arriveAt(owner, "storage/requests");
    const answer = (key: string) =>
      owner
        .getByRole("main")
        .getByRole("button", { name: new RegExp(`^${say(key)}`) })
        .filter({ visible: true })
        .first();
    await answer("storage.bookings.approve").click();
    await expect(answer("storage.bookings.release")).toBeVisible();

    for (const leg of ["farm_to_storage", "storage_to_buyer"]) {
      await openSale();
      await follow(agent, "shipments.sale.plan");
      await arriveAt(agent, "shipments/new");
      await waitUntilReady(agent, "pickupDate");
      await agentMain
        .getByRole("form", { name: new RegExp(`^${say(`shipments.legs.${leg}`)}`) })
        .getByRole("button", { name: say("shipments.plan.save") })
        .click();
      await arriveAt(agent, `shipments/${uuid}`);
      await shown(
        agent,
        "button",
        say("shipments.assign.chooseOf", { registration: names.plate }),
      ).click();
      await expect(currentStep(agent)).toContainText(say("status.shipment.assigned"));

      await open(carrier, "shipments", "shipments");
      await carrier
        .getByRole("main")
        .getByRole("row")
        .filter({ hasText: say("status.shipment.assigned"), visible: true })
        .getByRole("link")
        .first()
        .click();
      await arriveAt(carrier, `shipments/${uuid}`);
      await press(carrier, "shipments.start.button");
      await input(carrier, "shipments.deliver.quantity").fill("250");
      await press(carrier, "shipments.deliver.button");
      await expectSaid(carrier, "shipments.delivered");
    }

    // Nothing is left to arrange, so the page only asks for the costs.
    await openSale();
    await expectSaid(agent, "matches.next.complete");
    await expect(shown(agent, "link", say("shipments.sale.plan"))).toHaveCount(0);
    await expect(shown(agent, "link", say("storage.tabs.find"))).toHaveCount(0);
    await waitUntilReady(agent, "transport");
    await input(agent, "matches.completion.transport").fill("50000");
    await input(agent, "matches.completion.storage").fill("4500");
    await input(agent, "matches.completion.other").fill("20000");
    await press(agent, "matches.completion.submit");
    await expectSaid(agent, "matches.result.title");
    // 250 maund at Rs 2,190, minus the three costs.
    await expect(agentMain).toContainText("473,000");

    await open(buyer, "matches", "matches");
    await shown(buyer, "link", potato).click();
    await arriveAt(buyer, `matches/${uuid}`);
    await waitUntilReady(buyer, "comment");
    await buyer.getByRole("main").getByRole("radio", { name: "4" }).check();
    await press(buyer, "matches.feedback.save");
    await expect(shown(buyer, "button", say("matches.feedback.save"))).toHaveCount(0);

    // The harvest leads back to its sale, and is not offered any more.
    await open(agent, "harvests", "harvests");
    await expectSaid(agent, "status.lot.sold");
    await shown(agent, "link", potato).click();
    await arriveAt(agent, `harvests/${uuid}`);
    await expect(
      agentMain.getByRole("heading", { name: say("matches.dealsOf") }),
    ).toBeVisible();
    await expect(shown(agent, "link", say("matching.find"))).toHaveCount(0);
    await shown(agent, "link", potato).click();
    await arriveAt(agent, `matches/${uuid}`);

    expect(problems).toEqual([]);
    for (const context of browser.contexts()) await context.close();
  });
}
