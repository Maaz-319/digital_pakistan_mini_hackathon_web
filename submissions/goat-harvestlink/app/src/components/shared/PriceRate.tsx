import { fromPricePerKg } from "@/lib/money";
import type { QuantityUnit } from "@/lib/units";
import { Money } from "./Money";

/** A stored price per kilogram in the unit people trade in. Paisa only when there are any. */
export function PriceRate({
  pricePerKg,
  unit,
}: {
  pricePerKg: number;
  unit: QuantityUnit;
}) {
  const price = fromPricePerKg(pricePerKg, unit);
  return <Money amount={price} per={unit} showPaisa={!Number.isInteger(price)} />;
}
