"use client";

import { useTranslations } from "next-intl";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { signIn } from "../actions";
import { signInSchema } from "../schema";

/** `next` has already been checked to be a path on this site. */
export function SignInForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const { failure, isPending, formProps } = useActionForm({
    schema: signInSchema,
    action: signIn,
    onSuccess: ({ locale }) => router.replace(next, { locale }),
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <TextField
        name="email"
        type="email"
        dir="ltr"
        label={t("fields.email")}
        autoComplete="email"
        error={errors.email}
      />
      <TextField
        name="password"
        type="password"
        dir="ltr"
        label={t("fields.password")}
        autoComplete="current-password"
        error={errors.password}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending}>
        {t("signIn.submit")}
      </Button>
    </form>
  );
}
