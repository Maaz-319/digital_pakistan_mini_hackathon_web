import { useTranslations } from "next-intl";
import { formatRupees } from "@/lib/money";
import type { QuantityUnit } from "@/lib/units";
import { figure } from "./figure";

type MoneyProps = {
  amount: number;
  /** Set for a rate, for example a price per maund. */
  per?: QuantityUnit;
  showPaisa?: boolean;
};

export function Money({ amount, per, showPaisa }: MoneyProps) {
  const t = useTranslations("money");
  const values = { value: formatRupees(amount, showPaisa), n: figure };

  return <bdi>{per ? t.rich(`rate.${per}`, values) : t.rich("amount", values)}</bdi>;
}
