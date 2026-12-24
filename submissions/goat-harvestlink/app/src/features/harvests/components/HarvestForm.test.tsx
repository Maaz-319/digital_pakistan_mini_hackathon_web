import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import en from "../../../../messages/en.json";
import { HarvestForm } from "./HarvestForm";

const { saveHarvest, addFarmer, push } = vi.hoisted(() => ({
  saveHarvest: vi.fn(),
  addFarmer: vi.fn(),
  push: vi.fn(),
}));
vi.mock("../actions", () => ({ saveHarvest }));
vi.mock("@/features/farmers/actions", () => ({ addFarmer }));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push }),
  Link: (props: ComponentProps<"a">) => <a {...props} />,
}));

// jsdom has no layout, which the searchable list needs.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = vi.fn();
});

const farmId = crypto.randomUUID();
const user = userEvent.setup();

beforeEach(() => {
  vi.clearAllMocks();
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <HarvestForm
        farms={[{ value: farmId, label: "Rehmat Bibi · Pakpattan" }]}
        crops={[{ value: "potato", label: "Potato" }]}
        towns={[
          { value: "lahore", label: "Lahore", keywords: ["لاہور"] },
          { value: "okara", label: "Okara", keywords: ["اوکاڑہ"] },
        ]}
        initial={{
          farmId: "",
          cropCode: "",
          quantity: "",
          unit: "maund",
          grade: "",
          harvestDate: new Date().toISOString().slice(0, 10),
          minPrice: "",
          notes: "",
        }}
      />
    </NextIntlClientProvider>,
  );
});

const publish = () =>
  user.click(screen.getByRole("button", { name: en.harvests.register }));

async function fillCrop() {
  await user.selectOptions(screen.getByLabelText("Crop"), "potato");
  await user.type(screen.getByLabelText("Available quantity"), "250");
  await user.selectOptions(screen.getByLabelText("Quality grade"), "B");
}

test("converts while typing, and the price follows the unit", async () => {
  const quantity = screen.getByLabelText("Available quantity");
  await user.type(quantity, "250");
  expect(quantity).toHaveAccessibleDescription("250 maund = 10,000 kg");
  await user.selectOptions(screen.getByLabelText("Unit"), "tonne");
  expect(quantity).toHaveAccessibleDescription("250 tonnes = 250,000 kg");
  expect(screen.getByLabelText(en.harvests.minPrice.tonne)).toBeInTheDocument();
});

test("names every missing field, starting with the farmer", async () => {
  await publish();
  expect(screen.getByRole("combobox", { name: /Farmer and farm/ })).toHaveFocus();
  expect(screen.getAllByText(en.validation.required)).toHaveLength(4);
  expect(saveHarvest).not.toHaveBeenCalled();
});

test("a farmer added on the way is chosen, and nothing typed is lost", async () => {
  await fillCrop();
  await user.click(screen.getByRole("button", { name: en.farmers.add }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByLabelText(en.farmers.name), "Muhammad Aslam");
  await user.click(dialog.getByRole("combobox", { name: /Town/ }));
  // Found by its Urdu name.
  await user.type(screen.getByPlaceholderText(en.filters.search), "اوکا");
  await user.click(await screen.findByRole("option", { name: "Okara" }));

  addFarmer.mockImplementation(({ id, farmId: added }) =>
    Promise.resolve({ ok: true, data: { id, farmId: added } }),
  );
  await user.click(dialog.getByRole("button", { name: en.farmers.saveFarmer }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("combobox", { name: /Farmer and farm/ })).toHaveTextContent(
    "Muhammad Aslam · Okara",
  );
  expect(screen.getByLabelText("Available quantity")).toHaveValue("250");

  saveHarvest.mockResolvedValue({ ok: true, data: { id: "lot-1" } });
  await publish();
  expect(saveHarvest).toHaveBeenCalledWith(
    expect.objectContaining({
      farmId: addFarmer.mock.calls[0]![0].farmId,
      quantity: "250",
      status: "available",
    }),
  );
  await waitFor(() => expect(push).toHaveBeenCalledWith("/harvests/lot-1"));
});

test("a second attempt after a lost connection sends the same id", async () => {
  await user.click(screen.getByRole("combobox", { name: /Farmer and farm/ }));
  await user.click(await screen.findByRole("option", { name: /Rehmat Bibi/ }));
  await fillCrop();

  saveHarvest.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await publish();
  expect(await screen.findByText(en.errors.NO_CONNECTION)).toBeVisible();

  saveHarvest.mockResolvedValue({ ok: false, code: "FORBIDDEN" });
  const saveDraft = screen.getByRole("button", { name: en.harvests.saveDraft });
  await waitFor(() => expect(saveDraft).toBeEnabled());
  await user.click(saveDraft);
  await screen.findByText(en.errors.FORBIDDEN);
  const [first, second] = saveHarvest.mock.calls.map(([values]) => values);
  expect(second.id).toBe(first.id);
  expect([first.status, second.status]).toEqual(["available", "draft"]);
});
