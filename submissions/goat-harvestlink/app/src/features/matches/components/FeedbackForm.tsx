"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { toast } from "sonner";
import { FieldError, FormError } from "@/components/shared/form/FormMessages";
import { figure } from "@/components/shared/figure";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { saveFeedback } from "../actions";
import { feedbackFormSchema, ratings } from "../schema";

export function FeedbackForm({ matchId }: { matchId: string }) {
  const t = useTranslations("matches.feedback");
  const recordId = useRecordId();
  const errorId = `${useId()}rating`;
  const { failure, isPending, formProps } = useActionForm({
    schema: feedbackFormSchema,
    action: (values) => saveFeedback({ ...values, id: recordId(), matchId }),
    onSuccess: () => toast.success(t("saved")),
  });
  const errors = failure?.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <fieldset aria-describedby={errors.rating ? errorId : undefined}>
        <legend className="text-sm font-medium">{t("question")}</legend>
        <div className="mt-1.5 grid max-w-96 grid-cols-5 gap-2">
          {ratings.map((value) => (
            <label
              key={value}
              className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-input bg-card px-1 has-checked:border-primary has-checked:bg-muted"
            >
              <input
                type="radio"
                name="rating"
                value={value}
                className="size-5 shrink-0 accent-primary"
              />
              {figure(value)}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">{t("scale")}</p>
        {errors.rating && <FieldError id={errorId} error={errors.rating} />}
      </fieldset>
      <TextareaField
        name="comment"
        label={t("comment")}
        hint={t("commentHint")}
        error={errors.comment}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("save")}
      </Button>
    </form>
  );
}
