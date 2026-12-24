"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { TextField } from "@/components/shared/form/TextField";
import { localeNames, routing } from "@/i18n/routing";
import type { Failure } from "@/lib/errors";
import type { Farm, Farmer } from "../queries";

type Errors = NonNullable<Failure["fieldErrors"]>;

export function FarmerNameField({ farmer, errors }: { farmer?: Farmer; errors: Errors }) {
  const t = useTranslations("farmers");
  return (
    <TextField
      name="fullName"
      label={t("name")}
      autoComplete="off"
      dir="auto"
      defaultValue={farmer?.full_name}
      error={errors.fullName}
    />
  );
}

/** Everything about a farmer that may wait. */
export function FarmerDetailFields({
  farmer,
  errors,
}: {
  farmer?: Farmer;
  errors: Errors;
}) {
  const t = useTranslations();
  return (
    <>
      <TextField
        name="phone"
        type="tel"
        dir="ltr"
        label={t("farmers.phone")}
        hint={t("auth.fields.phoneHint")}
        autoComplete="off"
        defaultValue={farmer?.phone ?? ""}
        error={errors.phone}
      />
      <SelectField
        name="locale"
        label={t("farmers.language")}
        hint={t("farmers.languageHint")}
        defaultValue={farmer?.preferred_locale ?? "ur"}
        error={errors.locale}
      >
        {routing.locales.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {localeNames[locale]}
          </option>
        ))}
      </SelectField>
      <TextareaField
        name="notes"
        label={t("farmers.notes")}
        defaultValue={farmer?.notes ?? ""}
        error={errors.notes}
      />
    </>
  );
}

export function FarmTownField({
  farm,
  towns,
  errors,
}: {
  farm?: Farm;
  towns: PickerOption[];
  errors: Errors;
}) {
  const t = useTranslations("auth.fields");
  const [townCode, setTownCode] = useState(farm?.location.code ?? "");
  return (
    <PickerField
      name="townCode"
      label={t("town")}
      placeholder={t("chooseTown")}
      options={towns}
      value={townCode}
      onValueChange={setTownCode}
      error={errors.townCode}
    />
  );
}

export function FarmDetailFields({ farm, errors }: { farm?: Farm; errors: Errors }) {
  const t = useTranslations("farmers");
  return (
    <>
      <TextField
        name="village"
        label={t("village")}
        dir="auto"
        autoComplete="off"
        defaultValue={farm?.village ?? ""}
        error={errors.village}
      />
      <TextField
        name="areaAcres"
        label={t("area")}
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        defaultValue={farm?.area_acres ?? ""}
        error={errors.areaAcres}
      />
    </>
  );
}
