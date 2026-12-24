import { useTranslations } from "next-intl";
import { PriceRate } from "@/components/shared/PriceRate";

/** People agree on a charge per maund and day. */
export function Charge({ ratePerKgDay }: { ratePerKgDay: number }) {
  const t = useTranslations("storage.facilities");
  return (
    <span>
      {t.rich("chargeValue", {
        rate: () => <PriceRate pricePerKg={ratePerKgDay} unit="maund" />,
      })}
    </span>
  );
}
