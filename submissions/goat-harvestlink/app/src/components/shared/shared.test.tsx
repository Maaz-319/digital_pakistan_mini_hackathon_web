import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { AppLocale } from "@/i18n/routing";
import en from "../../../messages/en.json";
import urLatn from "../../../messages/ur-Latn.json";
import ur from "../../../messages/ur.json";
import { EstimateLabel } from "./EstimateLabel";
import { Money } from "./Money";
import { Quantity } from "./Quantity";
import { StatusBadge } from "./StatusBadge";
import { statusTones, type StatusKey } from "./status";

const messages = { en, ur, "ur-Latn": urLatn };

function renderIn(locale: AppLocale, children: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {children}
    </NextIntlClientProvider>,
  );
}

describe("StatusBadge", () => {
  it("shows the translated status with an icon, not colour alone", () => {
    const { container } = renderIn("ur", <StatusBadge status="shipment.in_transit" />);

    expect(screen.getByText("راستے میں")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("covers every status message, and nothing else", () => {
    const keys = Object.entries(en.status).flatMap(([domain, statuses]) =>
      Object.keys(statuses).map((status) => `${domain}.${status}`),
    );
    expect(Object.keys(statusTones).sort()).toEqual(keys.sort());
  });

  it("gives opposite outcomes different icons", () => {
    const iconOf = (status: StatusKey) =>
      renderIn("en", <StatusBadge status={status} />).container.querySelector("svg")
        ?.innerHTML;

    expect(iconOf("match.confirmed")).not.toBe(iconOf("match.cancelled"));
  });
});

describe("Money and Quantity", () => {
  it.each([
    ["en", "Rs 2,130 per maund", "250 maund"],
    ["ur", "2,130 روپے فی من", "250 من"],
    ["ur-Latn", "Rs 2,130 fi mann", "250 mann"],
  ] as const)("puts the words in the right order in %s", (locale, price, quantity) => {
    const { container } = renderIn(
      locale,
      <>
        <p>
          <Money amount={2130} per="maund" />
        </p>
        <p>
          <Quantity quantityKg={10_000} unit="maund" />
        </p>
      </>,
    );
    const [priceText, quantityText] = container.querySelectorAll("p");

    expect(priceText).toHaveTextContent(price);
    expect(quantityText).toHaveTextContent(quantity);
  });

  it("uses the singular for one tonne", () => {
    const { container } = renderIn("en", <Quantity quantityKg={1000} unit="tonne" />);
    expect(container).toHaveTextContent(/^1 tonne$/);
  });
});

describe("EstimateLabel", () => {
  it("names estimates and confirmed figures differently", () => {
    renderIn("en", <EstimateLabel kind="estimate">1</EstimateLabel>);
    expect(screen.getByText("Estimate")).toBeInTheDocument();
    expect(screen.queryByText("Confirmed")).not.toBeInTheDocument();
  });
});
