"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { fromPricePerKg } from "@/lib/money";
import { toFieldValue, type QuantityUnit } from "@/lib/units";
import { proposeMatch } from "../actions";
import { requestFormSchema } from "../schema";

export type RequestChoice = {
  requirementId: string;
  label: string;
  remainingKg: number;
  pricePerKg: number;
};

type RequestFormProps = {
  lotId: string;
  availableKg: number;
  unit: QuantityUnit;
  /** The buyer's open requirements for this crop, at least one. */
  choices: [RequestChoice, ...RequestChoice[]];
  chosenId: string;
};

/** A buyer asks for a harvest. The farmer still has to accept. */
export function RequestForm(props: RequestFormProps) {
  const { lotId, availableKg, choices, chosenId } = props;
  const t = useTranslations();
  const router = useRouter();
  const recordId = useRecordId();
  const find = (id: string) =>
    choices.find(({ requirementId }) => requirementId === id) ?? choices[0];
  const initial = find(chosenId);
  const quantityFor = ({ remainingKg }: RequestChoice) =>
    toFieldValue(Math.min(availableKg, remainingKg), props.unit);
  const priceFor = ({ pricePerKg }: RequestChoice) =>
    String(fromPricePerKg(pricePerKg, props.unit));
  const [unit, setUnit] = useState(props.unit);
  const [quantity, setQuantity] = useState(quantityFor(initial));
  const [price, setPrice] = useState(priceFor(initial));

  const { failure, isPending, formProps } = useActionForm({
    schema: requestFormSchema,
    action: (values) => proposeMatch({ ...values, id: recordId(), lotId }),
    onSuccess: ({ id }) => {
      toast.success(t("market.ask.sent"));
      router.push(`/matches/${id}`);
    },
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <SelectField
        name="requirementId"
        label={t("market.ask.requirement")}
        defaultValue={initial.requirementId}
        onValueChange={(id) => {
          const chosen = find(id);
          setUnit(props.unit);
          setQuantity(quantityFor(chosen));
          setPrice(priceFor(chosen));
        }}
        error={errors.requirementId}
      >
        {choices.map(({ requirementId, label }) => (
          <option key={requirementId} value={requirementId}>
            {label}
          </option>
        ))}
      </SelectField>
      <QuantityField
        label={t("matches.quantity")}
        value={quantity}
        onValueChange={setQuantity}
        unit={unit}
        onUnitChange={setUnit}
        error={errors.quantity}
      />
      <TextField
        name="price"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        label={t(`matches.counter.price.${unit}`)}
        value={price}
        onChange={({ target }) => setPrice(target.value)}
        error={errors.price}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("market.ask.send")}
      </Button>
    </form>
  );
}
