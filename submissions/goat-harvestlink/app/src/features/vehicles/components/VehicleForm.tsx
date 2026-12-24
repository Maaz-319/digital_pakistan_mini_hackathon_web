"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { CheckboxField } from "@/components/shared/form/CheckboxField";
import { FormError } from "@/components/shared/form/FormMessages";
import { FormSection } from "@/components/shared/form/FormSection";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { saveVehicle } from "../actions";
import { vehicleFormSchema, vehicleTypes } from "../schema";

export type VehicleValues = {
  registration: string;
  type: string;
  capacity: string;
  townCode: string;
  ratePerKm: string;
  baseCharge: string;
  isRefrigerated: boolean;
  isAvailable: boolean;
};

type VehicleFormProps = {
  /** Set when an existing vehicle is changed. */
  id?: string;
  initial: VehicleValues;
  towns: PickerOption[];
};

function VehicleFields({
  id,
  initial,
  towns,
  onSaved,
}: VehicleFormProps & { onSaved: () => void }) {
  const t = useTranslations();
  const recordId = useRecordId(id);
  const [townCode, setTownCode] = useState(initial.townCode);
  const { failure, isPending, formProps } = useActionForm({
    schema: vehicleFormSchema,
    action: (values) => saveVehicle({ ...values, id: recordId() }),
    warnsBeforeLeaving: true,
    onSuccess: onSaved,
  });
  const errors = failure?.fieldErrors ?? {};
  const latin = { dir: "ltr", autoComplete: "off" } as const;
  const decimal = { ...latin, inputMode: "decimal" } as const;

  return (
    <form {...formProps} className="flex max-w-[920px] flex-col gap-6">
      <FormSection title={t("vehicles.form.vehicle")}>
        <TextField
          name="registration"
          {...latin}
          label={t("vehicles.registration")}
          hint={t("vehicles.form.registrationHint")}
          defaultValue={initial.registration}
          error={errors.registration}
        />
        <SelectField
          name="type"
          label={t("vehicles.type")}
          defaultValue={initial.type}
          error={errors.type}
        >
          <option value="" disabled>
            {t("vehicles.form.chooseType")}
          </option>
          {vehicleTypes.map((type) => (
            <option key={type} value={type}>
              {t(`vehicles.types.${type}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          name="capacity"
          {...decimal}
          label={t("vehicles.form.capacity")}
          defaultValue={initial.capacity}
          error={errors.capacity}
        />
        <PickerField
          name="townCode"
          label={t("vehicles.base")}
          placeholder={t("auth.fields.chooseTown")}
          options={towns}
          value={townCode}
          onValueChange={setTownCode}
          error={errors.townCode}
        />
        <CheckboxField
          name="isRefrigerated"
          label={t("vehicles.refrigerated")}
          defaultChecked={initial.isRefrigerated}
        />
      </FormSection>
      <FormSection title={t("vehicles.form.price")}>
        <TextField
          name="ratePerKm"
          {...decimal}
          label={t("vehicles.form.rate")}
          defaultValue={initial.ratePerKm}
          error={errors.ratePerKm}
        />
        <TextField
          name="baseCharge"
          {...decimal}
          label={t("vehicles.form.baseCharge")}
          hint={t("vehicles.form.baseChargeHint")}
          defaultValue={initial.baseCharge}
          error={errors.baseCharge}
        />
        <CheckboxField
          name="isAvailable"
          label={t("vehicles.form.available")}
          hint={t("vehicles.form.availableHint")}
          defaultChecked={initial.isAvailable}
        />
      </FormSection>
      <FormError failure={failure} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={isPending}>
          {t("common.save")}
        </Button>
        <Button asChild variant="outline">
          <Link href="/vehicles">{t("common.cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}

export function VehicleForm(props: VehicleFormProps) {
  const t = useTranslations("vehicles.form");
  const router = useRouter();
  // Next.js keeps this page after leaving it, so the next one needs an empty form.
  const [version, setVersion] = useState(0);
  return (
    <VehicleFields
      key={version}
      {...props}
      onSaved={() => {
        toast.success(t("saved"));
        setVersion(version + 1);
        router.push("/vehicles");
      }}
    />
  );
}
