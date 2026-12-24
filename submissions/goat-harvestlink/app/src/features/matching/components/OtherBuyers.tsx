import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { PriceRate } from "@/components/shared/PriceRate";
import { localizeName } from "@/features/reference/queries";
import type { QuantityUnit } from "@/lib/units";
import type { RankResult, RejectionCode } from "../engine/types";
import type { BuyerSummary } from "../queries";

/** Only what an agent could still change is worth showing. */
const nearMisses = ["GRADE", "MIN_LOT", "TOO_FAR", "NO_STORAGE"] as const;
type NearMiss = (typeof nearMisses)[number];

function toNearMiss(code: RejectionCode): NearMiss | undefined {
  return nearMisses.find((candidate) => candidate === code);
}

type OtherBuyersProps = {
  result: RankResult;
  buyers: Map<string, BuyerSummary>;
  unit: QuantityUnit;
};

/** Buyers of the same crop that are not in the ranking, with the reason. */
export function OtherBuyers({ result, buyers, unit }: OtherBuyersProps) {
  const t = useTranslations();
  const locale = useLocale();
  const rejected = result.rejected.flatMap(({ requirementId, reason }) => {
    const buyer = buyers.get(requirementId);
    const nearMiss = toNearMiss(reason);
    return buyer && nearMiss
      ? [{ buyer, reason: t(`matching.rejected.${nearMiss}`) }]
      : [];
  });
  const losing = result.notWorthwhile.flatMap(({ requirementId }) => {
    const buyer = buyers.get(requirementId);
    return buyer ? [{ buyer, reason: t("matching.notWorthwhile.intro") }] : [];
  });

  return [
    { key: "notWorthwhile", rows: losing },
    { key: "rejected", rows: rejected },
  ].map(({ key, rows }) => {
    if (rows.length === 0) return null;
    const title = t(
      key === "rejected" ? "matching.rejected.title" : "matching.notWorthwhile.title",
    );
    return (
      <section key={key} className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {key === "rejected" && (
            <p className="text-sm text-muted-foreground">
              {t("matching.rejected.intro")}
            </p>
          )}
        </div>
        <DataTable
          label={title}
          rows={rows}
          rowKey={({ buyer }) => buyer.requirementId}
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
              header: t("matching.offer"),
              isNumber: true,
              cell: ({ buyer }) => (
                <PriceRate pricePerKg={buyer.pricePerKg} unit={unit} />
              ),
            },
            { header: t("matching.rejected.reason"), cell: ({ reason }) => reason },
          ]}
        />
      </section>
    );
  });
}
