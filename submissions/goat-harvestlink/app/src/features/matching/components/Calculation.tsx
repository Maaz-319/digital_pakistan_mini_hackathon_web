import { useTranslations } from "next-intl";
import { DetailList } from "@/components/shared/DetailList";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { formatQuantity } from "@/lib/units";
import type { Estimate } from "../engine/types";

const parts = [
  { key: "net", color: "bg-primary" },
  { key: "transport", color: "bg-active" },
  { key: "storage", color: "bg-accent-ochre" },
  { key: "other", color: "bg-input" },
] as const;

/** Where the buyer's money goes. The table of the calculation has the same numbers. */
export function CostBar({ estimate }: { estimate: Estimate }) {
  if (estimate.net <= 0) return null;
  return (
    <div aria-hidden className="flex h-3 w-full gap-0.5 overflow-hidden rounded-sm">
      {parts.map(
        ({ key, color }) =>
          estimate[key] > 0 && (
            <span key={key} className={color} style={{ flexGrow: estimate[key] }} />
          ),
      )}
    </div>
  );
}

/** Every step from the buyer's price to what the farmer keeps. */
export function Calculation({ estimate }: { estimate: Estimate }) {
  const t = useTranslations("matching");
  const rows = [
    { key: "revenue", label: t("cost.revenue"), sign: "", color: null },
    { key: "transport", label: t("cost.transport"), sign: "−", color: "bg-active" },
    { key: "storage", label: t("cost.storage"), sign: "−", color: "bg-accent-ochre" },
    { key: "other", label: t("cost.other"), sign: "−", color: "bg-input" },
    { key: "net", label: t("net"), sign: "=", color: "bg-primary" },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <table className="w-full max-w-[480px] text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">{t("cost.item")}</th>
            <th scope="col">{t("cost.amount")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, sign, color }) => (
            <tr key={key} className="border-b last:border-0 last:font-semibold">
              <th scope="row" className="py-2 text-start font-[inherit]">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={`size-3 shrink-0 rounded-sm ${color ?? "border border-input"}`}
                  />
                  <span>
                    {label}
                    {key === "other" && (
                      <span className="block text-xs text-muted-foreground">
                        {t("cost.otherNote")}
                      </span>
                    )}
                  </span>
                </span>
              </th>
              <td className="py-2 text-end whitespace-nowrap">
                {sign && <span aria-hidden>{sign} </span>}
                <Money amount={estimate[key]} showPaisa />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <DetailList
        details={[
          {
            label: t("distance"),
            value: t.rich("kilometres", {
              value: formatQuantity(estimate.distanceKm),
              n: figure,
            }),
          },
          {
            label: t("loss"),
            value: t.rich("percent", { value: estimate.lossPct.toFixed(2), n: figure }),
          },
          {
            label: t("wait"),
            value: t.rich("days", { count: estimate.waitDays, n: figure }),
          },
          ...(estimate.facility
            ? [{ label: t("store"), value: <bdi>{estimate.facility.name}</bdi> }]
            : []),
        ]}
      />
      <p className="text-sm text-muted-foreground">{t("assumptions")}</p>
    </div>
  );
}

/** The amount for the farmer, always larger than any price beside it. */
export function NetFigure({ estimate }: { estimate: Estimate }) {
  const t = useTranslations("matching");
  return (
    <div>
      <p className="text-sm text-muted-foreground">{t("net")}</p>
      <p className="text-figure font-semibold">
        <EstimateLabel kind="estimate">
          <Money amount={estimate.net} />
        </EstimateLabel>
      </p>
    </div>
  );
}
