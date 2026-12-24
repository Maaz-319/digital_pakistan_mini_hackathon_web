import { useTranslations } from "next-intl";
import { DateText } from "@/components/shared/DateText";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import type { QuantityUnit } from "@/lib/units";
import type { MatchEvent } from "../queries";

const events = [
  "proposed",
  "farmer_accepted",
  "farmer_declined",
  "buyer_accepted",
  "buyer_declined",
  "agent_countered",
  "buyer_countered",
  "confirmed",
  "cancelled",
  "completed",
  "delivery_failed",
] as const;

/** Every step with the terms it was about. Both sides see the same list. */
export function MatchHistory({ rows, unit }: { rows: MatchEvent[]; unit: QuantityUnit }) {
  const t = useTranslations("matches.history");
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <ol className="flex flex-col divide-y panel">
        {rows.map(({ id, event, price_per_kg, quantity_kg, reason, created_at }) => (
          <li
            key={id}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3 md:px-6"
          >
            <div>
              <p className="font-medium">
                {t(events.find((known) => known === event) ?? "other")}
              </p>
              {price_per_kg !== null && quantity_kg !== null && (
                <p className="flex flex-wrap gap-x-4 text-sm">
                  <Quantity quantityKg={quantity_kg} unit={unit} />
                  <PriceRate pricePerKg={price_per_kg} unit={unit} />
                </p>
              )}
              {reason && (
                <p dir="auto" className="text-sm break-words">
                  {reason}
                </p>
              )}
            </div>
            <span className="text-sm text-muted-foreground">
              <DateText value={created_at} showTime />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
