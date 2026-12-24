"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import type { QuantityUnit } from "@/lib/units";
import { completeMatch } from "../actions";
import { collectionFormSchema, completionFormSchema } from "../schema";

const costs = ["transport", "storage", "other"] as const;

export function CompletionForm({
  matchId,
  unit: initialUnit,
  isPickup,
}: {
  matchId: string;
  unit: QuantityUnit;
  isPickup: boolean;
}) {
  const t = useTranslations("matches.completion");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState(initialUnit);
  const { failure, isPending, formProps } = useActionForm({
    schema: isPickup ? collectionFormSchema : completionFormSchema,
    action: (values) => completeMatch({ ...values, matchId }),
    onSuccess: () => toast.success(t("done")),
    warnsBeforeLeaving: true,
  });
  const errors = failure?.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      {isPickup && (
        <QuantityField
          label={t("collected")}
          value={quantity}
          onValueChange={setQuantity}
          unit={unit}
          onUnitChange={setUnit}
          error={errors.quantity}
        />
      )}
      {costs.map((name) => (
        <TextField
          key={name}
          name={name}
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          label={t(name)}
          hint={t(`${name}Hint`)}
          error={errors[name]}
        />
      ))}
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}
