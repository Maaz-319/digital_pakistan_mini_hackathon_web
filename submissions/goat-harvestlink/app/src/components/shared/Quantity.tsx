import { useTranslations } from "next-intl";
import { formatQuantity, fromKilograms, type QuantityUnit } from "@/lib/units";
import { figure } from "./figure";

type QuantityProps = { quantityKg: number; unit: QuantityUnit };

export function Quantity({ quantityKg, unit }: QuantityProps) {
  const t = useTranslations("quantity");
  const quantity = fromKilograms(quantityKg, unit);

  return (
    <bdi>
      {t.rich(unit, { value: formatQuantity(quantity), count: quantity, n: figure })}
    </bdi>
  );
}
