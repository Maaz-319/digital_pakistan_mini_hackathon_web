import { Check, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { DateText } from "@/components/shared/DateText";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { localizeName, type Named } from "@/features/reference/queries";
import { formatQuantity, type QuantityUnit } from "@/lib/units";
import { isCaution } from "../engine/reasons";
import type { Reason } from "../engine/types";

type ReasonListProps = {
  reasons: Reason[];
  unit: QuantityUnit;
  /** Names of the towns that a reason can mention. */
  towns: Map<string, Named>;
};

/** Short sentences that explain the position. An icon and a word mark each caution. */
export function ReasonList({ reasons, unit, towns }: ReasonListProps) {
  const t = useTranslations("matching.reasons");
  const locale = useLocale();

  function text(reason: Reason) {
    switch (reason.code) {
      case "HIGHEST_PRICE_NOT_BEST":
        return t.rich(reason.code, { cost: () => <Money amount={reason.cost} /> });
      case "LOWER_PRICE_BETTER_NET": {
        const town = towns.get(reason.townCode);
        return t.rich(reason.code, {
          town: town ? localizeName(town, locale) : reason.townCode,
          amount: () => <Money amount={reason.amount} />,
        });
      }
      case "PARTIAL_QUANTITY":
        return t.rich(reason.code, {
          quantity: () => <Quantity quantityKg={reason.quantityKg} unit={unit} />,
          rest: () => <Quantity quantityKg={reason.restKg} unit={unit} />,
        });
      case "NEEDS_STORAGE":
        return t.rich(reason.code, {
          days: reason.days,
          n: figure,
          facility: () => <bdi>{reason.facility}</bdi>,
        });
      case "NEAREST":
        return t.rich(reason.code, { km: formatQuantity(reason.km), n: figure });
      case "PERISHABLE_RISK":
        return t.rich(reason.code, { loss: reason.loss.toFixed(1), n: figure });
      case "DEADLINE_SOON":
        return t.rich(reason.code, { date: () => <DateText value={reason.date} /> });
      default:
        return t(reason.code);
    }
  }

  return (
    <ul aria-label={t("label")} className="flex flex-col gap-1 text-sm">
      {reasons.map((reason) => {
        const caution = isCaution(reason);
        const Icon = caution ? TriangleAlert : Check;
        return (
          <li
            key={reason.code}
            className={`flex items-start gap-2 ${caution ? "text-waiting" : "text-good"}`}
          >
            <span className="flex h-(--text-sm--line-height) items-center">
              <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
            </span>
            <span>
              <span className="sr-only">{t(caution ? "caution" : "helps")} </span>
              {text(reason)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
