"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { toast } from "sonner";
import { FieldError, FormError } from "@/components/shared/form/FormMessages";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import type { ValidationKey } from "@/lib/errors";
import { recordFarmerDecision } from "../actions";
import { consentMethods, farmerDecisionFormSchema } from "../schema";
import { useFreshTerms } from "./useFreshTerms";

export type Answer = "accepted" | "declined";
const answers = [
  { value: "accepted", label: "farmerView.accept" },
  { value: "declined", label: "farmerView.decline" },
] as const;

type FarmerDecisionFormProps = {
  matchId: string;
  quantityKg: number;
  pricePerKg: number;
  /** The amount on this page. The server refuses the decision if it is no longer right. */
  net: number | null;
  /** Pressed in the farmer view. Without it, nothing is chosen in advance. */
  answer?: Answer;
};

export function FarmerDecisionForm({ answer, ...seen }: FarmerDecisionFormProps) {
  const t = useTranslations();
  const refreshIfStale = useFreshTerms();
  const { failure, isPending, formProps } = useActionForm({
    schema: farmerDecisionFormSchema,
    action: async (values) =>
      refreshIfStale(await recordFarmerDecision({ ...values, ...seen })),
    onSuccess: () => toast.success(t("matches.decision.saved")),
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <AnswerField error={errors.decision} answer={answer} />
      <ConsentFields errors={errors} />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("matches.decision.save")}
      </Button>
    </form>
  );
}

/** Two equal choices. Neither is suggested. */
function AnswerField({ answer, error }: { answer?: Answer; error?: ValidationKey }) {
  const t = useTranslations();
  const errorId = `${useId()}decision`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm font-medium">{t("matches.decision.answer")}</legend>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
        {answers.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 items-center gap-3 rounded-md border border-input bg-card px-3 py-2 has-checked:border-primary has-checked:bg-muted"
          >
            <input
              type="radio"
              name="decision"
              value={value}
              defaultChecked={answer === value}
              className="size-5 shrink-0 accent-primary"
            />
            {t(label)}
          </label>
        ))}
      </div>
      {error && <FieldError id={errorId} error={error} />}
    </fieldset>
  );
}

/** How the farmer was asked. A decision without it is refused. */
export function ConsentFields({ errors }: { errors: Record<string, ValidationKey> }) {
  const t = useTranslations("matches.decision");
  return (
    <>
      <SelectField
        name="method"
        label={t("method")}
        defaultValue=""
        error={errors.method}
      >
        <option value="" disabled>
          {t("chooseMethod")}
        </option>
        {consentMethods.map((method) => (
          <option key={method} value={method}>
            {t(`methods.${method}`)}
          </option>
        ))}
      </SelectField>
      <TextareaField
        name="note"
        label={t("note")}
        hint={t("noteHint")}
        error={errors.note}
      />
    </>
  );
}
