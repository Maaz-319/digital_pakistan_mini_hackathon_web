import { roundHalfUp } from "@/lib/rounding";

// docs/BUSINESS_LOGIC_AND_MATCHING.md section 2.
export const kilogramsPerUnit = { kg: 1, maund: 40, tonne: 1000 } as const;

export type QuantityUnit = keyof typeof kilogramsPerUnit;

/** The database keeps kilograms with three decimals. */
const KILOGRAM_DECIMALS = 3;

export function toKilograms(quantity: number, unit: QuantityUnit): number {
  return roundHalfUp(quantity * kilogramsPerUnit[unit], KILOGRAM_DECIMALS);
}

export function fromKilograms(quantityKg: number, unit: QuantityUnit): number {
  return quantityKg / kilogramsPerUnit[unit];
}

export function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(quantity);
}

export const quantityUnits = [
  "maund",
  "kg",
  "tonne",
] as const satisfies readonly QuantityUnit[];

export function isQuantityUnit(value: string): value is QuantityUnit {
  return quantityUnits.some((unit) => unit === value);
}

/** For a text field: every kilogram the database keeps, without endless decimals. */
export function toFieldValue(quantityKg: number, unit: QuantityUnit): string {
  return String(Number(fromKilograms(quantityKg, unit).toFixed(6)));
}
