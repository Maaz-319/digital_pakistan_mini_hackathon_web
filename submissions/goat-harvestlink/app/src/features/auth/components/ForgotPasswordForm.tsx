"use client";

import { MailCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "../actions";
import { passwordResetSchema } from "../schema";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [isSent, setIsSent] = useState(false);
  const { failure, isPending, formProps } = useActionForm({
    schema: passwordResetSchema,
    action: requestPasswordReset,
    onSuccess: () => setIsSent(true),
  });

  if (isSent) {
    return (
      <EmptyState
        icon={MailCheck}
        title={t("forgot.sentTitle")}
        description={t("forgot.sentText")}
      />
    );
  }
  return (
    <form {...formProps} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <TextField
        name="email"
        type="email"
        dir="ltr"
        label={t("fields.email")}
        autoComplete="email"
        error={failure?.fieldErrors?.email}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending}>
        {t("forgot.submit")}
      </Button>
    </form>
  );
}
