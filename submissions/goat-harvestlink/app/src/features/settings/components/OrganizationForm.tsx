"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { updateOrganization } from "../actions";
import { organizationSchema } from "../schema";

type OrganizationFormProps = {
  organization: { name: string; townCode: string | null; phone: string | null };
  towns: { code: string; name: string }[];
};

export function OrganizationForm({ organization, towns }: OrganizationFormProps) {
  const t = useTranslations();
  const { failure, isPending, formProps } = useActionForm({
    schema: organizationSchema,
    action: updateOrganization,
    warnsBeforeLeaving: true,
    onSuccess: () => toast.success(t("common.saved")),
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <TextField
        name="organizationName"
        label={t("auth.fields.organizationName")}
        autoComplete="organization"
        dir="auto"
        defaultValue={organization.name}
        error={errors.organizationName}
      />
      <SelectField
        name="townCode"
        label={t("auth.fields.town")}
        defaultValue={organization.townCode ?? ""}
        error={errors.townCode}
      >
        <option value="" disabled>
          {t("auth.fields.chooseTown")}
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
        label={t("settings.businessPhone")}
        hint={t("auth.fields.phoneHint")}
        autoComplete="tel"
        defaultValue={organization.phone ?? ""}
        error={errors.phone}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("settings.saveBusiness")}
      </Button>
    </form>
  );
}
