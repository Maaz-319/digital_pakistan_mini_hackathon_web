import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, expect, test, vi } from "vitest";
import en from "../../../../messages/en.json";
import { SignInForm } from "./SignInForm";

const { signIn, replace } = vi.hoisted(() => ({ signIn: vi.fn(), replace: vi.fn() }));
vi.mock("../actions", () => ({ signIn }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ replace }) }));

beforeEach(() => {
  vi.clearAllMocks();
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SignInForm next="/harvests" />
    </NextIntlClientProvider>,
  );
});

async function submit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

test("shows field problems, focuses the first one and sends nothing", async () => {
  await submit("not-an-address", "");

  const email = screen.getByLabelText("Email");
  expect(email).toHaveAccessibleDescription(en.validation.email);
  expect(email).toBeInvalid();
  expect(email).toHaveFocus();
  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
    en.validation.required,
  );
  expect(signIn).not.toHaveBeenCalled();
});

test("announces a refusal and keeps what was typed", async () => {
  signIn.mockResolvedValue({ ok: false, code: "INVALID_CREDENTIALS" });
  await submit("sana@example.com", "wrong password");

  expect(await screen.findByText(en.errors.INVALID_CREDENTIALS)).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent(en.errors.INVALID_CREDENTIALS);
  expect(screen.getByLabelText("Email")).toHaveValue("sana@example.com");
  expect(replace).not.toHaveBeenCalled();
});

test("opens the requested page in the saved language", async () => {
  signIn.mockResolvedValue({ ok: true, data: { locale: "ur" } });
  await submit("sana@example.com", "right password");

  await vi.waitFor(() =>
    expect(replace).toHaveBeenCalledWith("/harvests", { locale: "ur" }),
  );
});
