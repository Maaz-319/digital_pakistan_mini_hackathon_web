import { useTranslations } from "next-intl";
import type { QuantityUnit } from "@/lib/units";
import { Quantity } from "./Quantity";

/** For example "250 maund = 10,000 kg". Kilograms are shown in maund. */
export function ConvertedQuantity({
  quantityKg,
  unit,
}: {
  quantityKg: number;
  unit: QuantityUnit;
}) {
  const t = useTranslations("quantity");
  return t.rich("conversion", {
    from: () => <Quantity quantityKg={quantityKg} unit={unit} />,
    to: () => <Quantity quantityKg={quantityKg} unit={unit === "kg" ? "maund" : "kg"} />,
  });
}
