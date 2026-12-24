import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import ErrorPage from "./error";

it("announces the failure, hides its details and offers a retry", async () => {
  const retry = vi.fn();
  const error = Object.assign(new Error("database password"), { digest: "abc123" });
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ErrorPage error={error} retry={retry} />
    </NextIntlClientProvider>,
  );

  expect(screen.getByRole("alert")).toHaveTextContent("Reference: abc123");
  expect(screen.getByRole("alert")).not.toHaveTextContent("database password");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledOnce();
});
