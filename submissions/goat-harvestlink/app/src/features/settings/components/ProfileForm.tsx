"use client";

import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { localeNames, routing, type AppLocale } from "@/i18n/routing";
import { updateProfile } from "../actions";
import { profileSchema } from "../schema";

type ProfileFormProps = {
  profile: { fullName: string; phone: string | null; locale: AppLocale };
};

export function ProfileForm({ profile }: ProfileFormProps) {
  const t = useTranslations();
  const current = useLocale();
  const router = useRouter();
  const { failure, isPending, formProps } = useActionForm({
    schema: profileSchema,
    action: updateProfile,
    warnsBeforeLeaving: true,
    onSuccess({ locale }) {
      toast.success(t("common.saved"));
      if (locale !== current) router.replace("/settings", { locale });
    },
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <TextField
        name="fullName"
        label={t("auth.fields.fullName")}
        autoComplete="name"
        dir="auto"
        defaultValue={profile.fullName}
        error={errors.fullName}
      />
      <TextField
        name="phone"
        type="tel"
        dir="ltr"
        label={t("settings.ownPhone")}
        hint={t("auth.fields.phoneHint")}
        autoComplete="tel"
        defaultValue={profile.phone ?? ""}
        error={errors.phone}
      />
      <SelectField
        name="locale"
        label={t("common.language")}
        defaultValue={profile.locale}
        error={errors.locale}
      >
        {routing.locales.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {localeNames[locale]}
          </option>
        ))}
      </SelectField>
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("settings.saveProfile")}
      </Button>
    </form>
  );
}
