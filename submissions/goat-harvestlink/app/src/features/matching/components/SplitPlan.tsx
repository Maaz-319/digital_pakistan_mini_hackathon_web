import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import { localizeName } from "@/features/reference/queries";
import type { QuantityUnit } from "@/lib/units";
import type { SplitPlan as Plan } from "../engine/types";
import type { BuyerSummary } from "../queries";

type SplitPlanProps = {
  plan: Plan;
  buyers: Map<string, BuyerSummary>;
  unit: QuantityUnit;
};

/** Several buyers together. A suggestion only, it creates nothing. */
export function SplitPlan({ plan, buyers, unit }: SplitPlanProps) {
  const t = useTranslations();
  const locale = useLocale();
  const rows = plan.parts.flatMap((part) => {
    const buyer = buyers.get(part.requirementId);
    return buyer ? [{ ...part, buyer }] : [];
  });
  // One buyer is already the first option of the list.
  if (rows.length < 2) return null;

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("matching.split.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("matching.split.intro")}</p>
      </div>
      <DataTable
        label={t("matching.split.title")}
        rows={rows}
        rowKey={({ requirementId }) => requirementId}
        columns={[
          {
            header: t("matching.rejected.buyer"),
            cell: ({ buyer }) => (
              <span>
                <bdi>{buyer.name}</bdi>
                <span className="block text-sm text-muted-foreground">
                  {localizeName(buyer.town, locale)}
                </span>
              </span>
            ),
          },
          {
            header: t("matches.quantity"),
            isNumber: true,
            cell: ({ estimate }) => (
              <Quantity quantityKg={estimate.quantityKg} unit={unit} />
            ),
          },
          {
            header: t("matching.offer"),
            isNumber: true,
            cell: ({ estimate }) => (
              <PriceRate pricePerKg={estimate.pricePerKg} unit={unit} />
            ),
          },
          {
            header: t("matching.net"),
            isNumber: true,
            cell: ({ estimate }) => <Money amount={estimate.net} />,
          },
        ]}
      />
      <div>
        <p className="text-sm text-muted-foreground">{t("matching.split.total")}</p>
        <p className="text-lg font-semibold">
          <EstimateLabel kind="estimate">
            <Money amount={plan.totalNet} />
          </EstimateLabel>
        </p>
        {plan.leftKg > 0 && (
          <p className="text-sm">
            {t.rich("matching.split.left", {
              q: () => <Quantity quantityKg={plan.leftKg} unit={unit} />,
            })}
          </p>
        )}
      </div>
    </section>
  );
}
