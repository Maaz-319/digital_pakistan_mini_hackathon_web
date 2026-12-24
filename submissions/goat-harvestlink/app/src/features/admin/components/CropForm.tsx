"use client";

import { useTranslations } from "next-intl";
import { CheckboxField } from "@/components/shared/form/CheckboxField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { saveCrop } from "../actions";
import type { Crop } from "../queries";
import { cropSchema, storageTypes } from "../schema";
import { NameFields, ReferenceForm } from "./ReferenceForm";

export function CropForm({ crop }: { crop?: Crop }) {
  const t = useTranslations();
  return (
    <ReferenceForm
      schema={cropSchema}
      action={saveCrop}
      backTo={{ pathname: "/admin/reference-data", query: { section: "crops" } }}
    >
      {(errors) => (
        <>
          <input type="hidden" name="code" value={crop?.code ?? ""} />
          <NameFields names={crop} errors={errors} />
          <TextField
            name="transitLoss"
            label={t("admin.reference.transitLoss")}
            inputMode="decimal"
            dir="ltr"
            defaultValue={crop?.transit_loss_pct_per_day}
            error={errors.transitLoss}
          />
          <TextField
            name="storageLoss"
            label={t("admin.reference.storageLoss")}
            inputMode="decimal"
            dir="ltr"
            defaultValue={crop?.storage_loss_pct_per_day}
            error={errors.storageLoss}
          />
          <TextField
            name="maxDaysUnstored"
            label={t("admin.reference.maxDaysUnstored")}
            inputMode="numeric"
            dir="ltr"
            defaultValue={crop?.max_days_unstored}
            error={errors.maxDaysUnstored}
          />
          <SelectField
            name="preferredStorage"
            label={t("admin.reference.preferredStorage")}
            defaultValue={crop?.preferred_storage ?? ""}
            error={errors.preferredStorage}
          >
            <option value="" disabled>
              {t("admin.reference.chooseStorage")}
            </option>
            {storageTypes.map((type) => (
              <option key={type} value={type}>
                {t(`storageTypes.${type}`)}
              </option>
            ))}
          </SelectField>
          <CheckboxField
            name="isActive"
            label={t("admin.reference.isActive")}
            hint={t("admin.reference.isActiveHint")}
            defaultChecked={crop?.is_active ?? true}
          />
        </>
      )}
    </ReferenceForm>
  );
}
