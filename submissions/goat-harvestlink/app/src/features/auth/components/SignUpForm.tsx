"use client";

import { MailCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormError } from "@/components/shared/form/FormMessages";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { signUp } from "../actions";
import { signUpSchema } from "../schema";
import { RoleChoice } from "./RoleChoice";

export function SignUpForm({ towns }: { towns: { code: string; name: string }[] }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const [mustConfirmEmail, setMustConfirmEmail] = useState(false);
  const { failure, isPending, formProps } = useActionForm({
    schema: signUpSchema,
    action: signUp,
    onSuccess({ isSignedIn }) {
      if (isSignedIn) router.replace("/dashboard");
      else setMustConfirmEmail(true);
    },
  });
  const errors = failure?.fieldErrors ?? {};

  if (mustConfirmEmail) {
    return (
      <EmptyState
        icon={MailCheck}
        title={t("signUp.confirmTitle")}
        description={t("signUp.confirmText")}
      />
    );
  }

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <RoleChoice error={errors.role} />
      <TextField
        name="fullName"
        label={t("fields.fullName")}
        autoComplete="name"
        dir="auto"
        error={errors.fullName}
      />
      <TextField
        name="organizationName"
        label={t("fields.organizationName")}
        hint={t("fields.organizationHint")}
        autoComplete="organization"
        dir="auto"
        error={errors.organizationName}
      />
      <SelectField
        name="townCode"
        label={t("fields.town")}
        defaultValue=""
        error={errors.townCode}
      >
        <option value="" disabled>
          {t("fields.chooseTown")}
        </option>
        {towns.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </SelectField>
      <TextField
        name="phone"
        type="tel"
        dir="ltr"
        label={t("fields.phone")}
        hint={t("fields.phoneHint")}
        autoComplete="tel"
        error={errors.phone}
      />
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
        hint={t("fields.passwordHint")}
        autoComplete="new-password"
        error={errors.password}
      />
      <FormError
        failure={failure}
        action={
          failure?.code === "SIGN_UP_FAILED" && (
            <Link href="/sign-in" className="font-medium underline underline-offset-4">
              {t("signIn.title")}
            </Link>
          )
        }
      />
      <Button type="submit" pending={isPending}>
        {t("signUp.submit")}
      </Button>
    </form>
  );
}
