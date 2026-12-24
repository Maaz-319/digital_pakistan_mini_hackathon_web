import { useTranslations } from "next-intl";
import { useId } from "react";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ValidationKey } from "@/lib/errors";
import {
  isQuantityUnit,
  quantityUnits,
  toKilograms,
  type QuantityUnit,
} from "@/lib/units";
import { FieldNote } from "./FormMessages";

type QuantityFieldProps = {
  label: string;
  error?: ValidationKey;
  value: string;
  onValueChange: (value: string) => void;
  /** Kept by the form, because prices follow the unit. */
  unit: QuantityUnit;
  onUnitChange: (unit: QuantityUnit) => void;
};

/** "quantity" and "unit" in one row, with the live conversion below. */
export function QuantityField(props: QuantityFieldProps) {
  const { label, error, value, onValueChange, unit, onUnitChange } = props;
  const t = useTranslations("units");
  const id = `${useId()}quantity`;
  const noteId = `${id}-note`;
  const isNumber = /^\d+(\.\d+)?$/.test(value.trim()) && Number(value) > 0;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          name="quantity"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
          className="figures flex-1"
        />
        <select
          name="unit"
          aria-label={t("label")}
          value={unit}
          onChange={({ target }) => {
            if (isQuantityUnit(target.value)) onUnitChange(target.value);
          }}
          className="select-arrow min-h-11 rounded-md border border-input bg-card px-3 py-1 text-base md:min-h-10"
        >
          {quantityUnits.map((key) => (
            <option key={key} value={key}>
              {t(`names.${key}`)}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <FieldNote id={noteId} error={error} />
      ) : (
        <p id={noteId} className="text-sm text-muted-foreground">
          {isNumber ? (
            <ConvertedQuantity
              quantityKg={toKilograms(Number(value), unit)}
              unit={unit}
            />
          ) : (
            t("hint")
          )}
        </p>
      )}
    </div>
  );
}
