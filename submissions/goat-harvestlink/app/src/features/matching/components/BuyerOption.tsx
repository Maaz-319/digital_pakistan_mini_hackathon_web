import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { figure } from "@/components/shared/figure";
import { PriceRate } from "@/components/shared/PriceRate";
import { SampleTag } from "@/components/shared/SampleTag";
import { Tag } from "@/components/shared/Tag";
import { localizeName, type Named } from "@/features/reference/queries";
import { cn } from "@/lib/utils";
import type { QuantityUnit } from "@/lib/units";
import type { RankedOption } from "../engine/types";
import type { BuyerSummary } from "../queries";
import { Calculation, CostBar, NetFigure } from "./Calculation";
import { ReasonList } from "./ReasonList";

type BuyerOptionProps = {
  position: number;
  option: RankedOption;
  buyer: BuyerSummary;
  unit: QuantityUnit;
  towns: Map<string, Named>;
  hasHighestPrice: boolean;
  /** Buttons. */
  children?: ReactNode;
};

/** One buyer in the ranked list, docs/UI_UX_DESIGN_SYSTEM.md section 7.1. */
export function BuyerOption(props: BuyerOptionProps) {
  const { position, option, buyer, unit, towns, hasHighestPrice, children } = props;
  const t = useTranslations("matching");
  const locale = useLocale();
  const { estimate, fit, reasons } = option;

  return (
    <li
      className={cn(
        "panel flex flex-col gap-4 p-4 md:p-6",
        position === 1 && "border-primary ring-1 ring-primary",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p
            className={cn(
              "self-start rounded-md px-2 text-xs font-semibold",
              position === 1
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground",
            )}
          >
            {t.rich("position", { rank: position, n: figure })}
          </p>
          <h3 className="text-lg font-semibold break-words">
            <bdi>{buyer.name}</bdi>
          </h3>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span>{localizeName(buyer.town, locale)}</span>
            {buyer.isSample && <SampleTag />}
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-muted-foreground">{t("offer")}</span>
            <PriceRate pricePerKg={estimate.pricePerKg} unit={unit} />
            {hasHighestPrice && <Tag>{t("highestPrice")}</Tag>}
          </p>
        </div>
        <div>
          <NetFigure estimate={estimate} />
          <p className="text-sm">
            <PriceRate pricePerKg={estimate.netPerKg} unit={unit} />
          </p>
          <p className="text-sm text-muted-foreground">
            {t.rich("fit", { value: fit, n: figure })}
          </p>
        </div>
      </div>
      <CostBar estimate={estimate} />
      <ReasonList reasons={reasons} unit={unit} towns={towns} />
      <div className="flex flex-wrap items-start gap-2 border-t pt-4">{children}</div>
      <details>
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
          <span aria-hidden>{t("calculation")}</span>
          <span className="sr-only">{t("calculationOf", { buyer: buyer.name })}</span>
        </summary>
        <Calculation estimate={estimate} />
      </details>
    </li>
  );
}
