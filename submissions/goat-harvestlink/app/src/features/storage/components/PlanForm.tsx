"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm, type FormValues } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { QuantityUnit } from "@/lib/units";
import { planSchema } from "../schema";

export type PlanValues = {
  quantity: string;
  unit: QuantityUnit;
  from: string;
  until: string;
};

/** Writes the plan to the address, and the page then shows the storage that fits it. */
export function PlanForm({ target, initial }: { target: string; initial: PlanValues }) {
  const t = useTranslations("storage.find");
  const router = useRouter();
  const [quantity, setQuantity] = useState(initial.quantity);
  const [unit, setUnit] = useState(initial.unit);
  const { failure, isPending, formProps } = useActionForm<FormValues>({
    schema: planSchema,
    action: async (values) => ({ ok: true, data: values }),
    onSuccess: (values) => {
      const query = Object.fromEntries(
        Object.entries(values).map(([name, value]) => [name, String(value).trim()]),
      );
      router.push({ pathname: "/storage", query: { for: target, ...query } });
    },
  });
  const errors = failure?.fieldErrors ?? {};
  return (
    <form
      {...formProps}
      className="grid items-start gap-4 panel p-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <QuantityField
        label={t("quantity")}
        value={quantity}
        onValueChange={setQuantity}
        unit={unit}
        onUnitChange={setUnit}
        error={errors.quantity}
      />
      <TextField
        name="from"
        type="date"
        label={t("from")}
        defaultValue={initial.from}
        error={errors.from}
      />
      <TextField
        name="until"
        type="date"
        label={t("until")}
        defaultValue={initial.until}
        error={errors.until}
      />
      <Button
        type="submit"
        variant="secondary"
        pending={isPending}
        className="justify-self-start"
      >
        {t("show")}
      </Button>
    </form>
  );
}
