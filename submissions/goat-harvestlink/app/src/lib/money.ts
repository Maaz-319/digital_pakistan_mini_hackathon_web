import { roundHalfUp } from "@/lib/rounding";
import { kilogramsPerUnit, type QuantityUnit } from "@/lib/units";

/** Five decimals per kilogram keep every paisa of a price per maund or tonne. */
const PRICE_PER_KG_DECIMALS = 5;
const RUPEE_DECIMALS = 2;

export function roundRupees(amount: number): number {
  return roundHalfUp(amount, RUPEE_DECIMALS);
}

export function toPricePerKg(price: number, unit: QuantityUnit): number {
  return roundHalfUp(price / kilogramsPerUnit[unit], PRICE_PER_KG_DECIMALS);
}

export function fromPricePerKg(pricePerKg: number, unit: QuantityUnit): number {
  return roundRupees(pricePerKg * kilogramsPerUnit[unit]);
}

/** Western digits in every language. Whole rupees unless the paisa matter. */
export function formatRupees(amount: number, showPaisa = false): string {
  const decimals = showPaisa ? RUPEE_DECIMALS : 0;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(roundHalfUp(amount, decimals));
}
