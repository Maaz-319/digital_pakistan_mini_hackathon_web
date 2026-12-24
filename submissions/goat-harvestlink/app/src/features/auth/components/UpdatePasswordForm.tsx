"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { updatePassword } from "../actions";
import { updatePasswordSchema } from "../schema";

export function UpdatePasswordForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { failure, isPending, formProps } = useActionForm({
    schema: updatePasswordSchema,
    action: updatePassword,
    onSuccess() {
      toast.success(t("update.done"));
      router.replace("/dashboard");
    },
  });

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <TextField
        name="password"
        type="password"
        dir="ltr"
        label={t("fields.newPassword")}
        hint={t("fields.passwordHint")}
        autoComplete="new-password"
        error={failure?.fieldErrors?.password}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending}>
        {t("update.submit")}
      </Button>
    </form>
  );
}
