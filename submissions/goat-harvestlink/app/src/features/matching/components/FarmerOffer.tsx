import { useLocale, useTranslations } from "next-intl";
import { DateText } from "@/components/shared/DateText";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import { localizeName, type Named } from "@/features/reference/queries";
import { formatQuantity, type QuantityUnit } from "@/lib/units";
import type { Estimate } from "../engine/types";

const NOTABLE_LOSS_PCT = 2;
const LONG_ROAD_KM = 200;

type FarmerOfferProps = {
  town: Named;
  crop: Named;
  neededFrom: string;
  today: string;
  unit: QuantityUnit;
  quantityKg: number;
  estimate: Estimate | null;
};

/** One offer, short enough to read aloud. docs/UI_UX_DESIGN_SYSTEM.md section 7.2. */
export function FarmerOffer(props: FarmerOfferProps) {
  const { town, crop, neededFrom, today, unit, quantityKg, estimate } = props;
  const t = useTranslations("farmerView");
  const locale = useLocale();

  function risk({ facility, waitDays, lossPct, distanceKm }: Estimate) {
    if (facility) return t.rich("risk.storage", { days: waitDays, n: figure });
    if (lossPct >= NOTABLE_LOSS_PCT) {
      return t.rich("risk.loss", { loss: lossPct.toFixed(0), n: figure });
    }
    if (distanceKm >= LONG_ROAD_KM) {
      return t.rich("risk.far", { km: formatQuantity(distanceKm), n: figure });
    }
    return t("risk.small");
  }

  return (
    <div className="flex flex-col gap-3 panel p-4 text-lg md:p-6">
      <h2 className="text-2xl font-semibold">
        {t("option", { town: localizeName(town, locale) })}
      </h2>
      <p>
        {t.rich("sells", {
          crop: localizeName(crop, locale),
          q: () => <Quantity quantityKg={quantityKg} unit={unit} />,
        })}
      </p>
      {estimate ? (
        <>
          <div>
            <p>{t("receive")}</p>
            <p className="text-figure font-semibold">
              <EstimateLabel kind="estimate">
                <Money amount={estimate.net} />
              </EstimateLabel>
            </p>
            <p>
              <PriceRate pricePerKg={estimate.netPerKg} unit={unit} />
            </p>
          </div>
          <p>{risk(estimate)}</p>
        </>
      ) : (
        <p>{t("noEstimate")}</p>
      )}
      <p>
        {neededFrom > today
          ? t.rich("afterDate", { date: () => <DateText value={neededFrom} /> })
          : t("after")}
      </p>
    </div>
  );
}
