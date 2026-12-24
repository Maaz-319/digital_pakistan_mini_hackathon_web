import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import type { Estimate } from "@/features/matching/engine/types";
import type { ConfirmedResult } from "../result";

const costs = ["transport", "storage", "other"] as const;

/** What the farmer was told, beside what really happened. Only for the agent, US-53. */
export function ResultComparison({
  estimate,
  result,
}: {
  /** Null when no estimate was stored with the decision. */
  estimate: Estimate | null;
  result: ConfirmedResult;
}) {
  const t = useTranslations();
  const soldKg = estimate && estimate.quantityKg * (1 - estimate.lossPct / 100);
  const rows = [
    {
      key: "quantity",
      label: t("matches.result.quantity"),
      estimated: soldKg !== null && <Quantity quantityKg={soldKg} unit="maund" />,
      confirmed: <Quantity quantityKg={result.deliveredKg} unit="maund" />,
    },
    {
      key: "revenue",
      label: t("matching.cost.revenue"),
      estimated: estimate && <Money amount={estimate.revenue} />,
      confirmed: <Money amount={result.revenue} />,
    },
    ...costs.map((key) => ({
      key,
      label: t(`matching.cost.${key}`),
      estimated: estimate && <Money amount={estimate[key]} />,
      confirmed: <Money amount={result[key]} />,
    })),
    {
      key: "net",
      label: t("matching.net"),
      estimated: estimate && <Money amount={estimate.net} />,
      confirmed: <Money amount={result.net} />,
    },
  ];
  const difference = estimate && result.net - estimate.net;

  return (
    <section className="flex flex-col gap-4 panel p-4 md:p-6">
      <div>
        <h2 className="text-lg font-semibold">{t("matches.result.title")}</h2>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Lock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
          {t("matches.estimate.private")}
        </p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{t("matching.net")}</p>
        <p className="text-figure font-semibold">
          <EstimateLabel kind="confirmed">
            <Money amount={result.net} />
          </EstimateLabel>
        </p>
        {difference !== null && Math.round(difference) !== 0 && (
          <p>
            {t.rich(difference > 0 ? "matches.result.more" : "matches.result.less", {
              amount: () => <Money amount={Math.abs(difference)} />,
            })}
          </p>
        )}
      </div>
      <table className="w-full max-w-[640px] text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="sr-only">
              {t("matching.cost.item")}
            </th>
            <th scope="col" className="py-2 text-end font-medium">
              {t("common.estimate")}
            </th>
            <th scope="col" className="py-2 ps-3 text-end font-medium">
              {t("common.confirmed")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, estimated, confirmed }) => (
            <tr key={key} className="border-b last:border-0 last:font-semibold">
              <th scope="row" className="py-2 text-start font-[inherit]">
                {label}
              </th>
              <td className="py-2 text-end">{estimated || "–"}</td>
              <td className="py-2 ps-3 text-end">{confirmed}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!estimate && <p className="text-sm">{t("matches.result.noEstimate")}</p>}
    </section>
  );
}
