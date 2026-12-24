"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { FormSection } from "@/components/shared/form/FormSection";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { grades } from "@/lib/validation";
import { Link, useRouter } from "@/i18n/navigation";
import type { QuantityUnit } from "@/lib/units";
import { saveRequirement } from "../actions";
import {
  deliveryModes,
  newRequirementFormSchema,
  requirementFormSchema,
} from "../schema";

export type RequirementValues = {
  cropCode: string;
  quantity: string;
  unit: QuantityUnit;
  minLot: string;
  minGrade: string;
  price: string;
  townCode: string;
  deliveryMode: string;
  maxDistanceKm: string;
  neededFrom: string;
  deadline: string;
  notes: string;
};

export type RequirementFormProps = {
  /** Set when an existing requirement is edited. */
  id?: string;
  initial: RequirementValues;
  crops: PickerOption[];
  towns: PickerOption[];
};

function RequirementFields({
  id,
  initial,
  crops,
  towns,
  onSaved,
}: RequirementFormProps & { onSaved: (id: string) => void }) {
  const t = useTranslations();
  const recordId = useRecordId(id);
  const [quantity, setQuantity] = useState(initial.quantity);
  const [unit, setUnit] = useState(initial.unit);
  const [townCode, setTownCode] = useState(initial.townCode);
  const { failure, isPending, formProps } = useActionForm({
    schema: id ? requirementFormSchema : newRequirementFormSchema,
    action: (values) => saveRequirement({ ...values, id: recordId() }),
    warnsBeforeLeaving: true,
    onSuccess: (saved) => onSaved(saved.id),
  });
  const errors = failure?.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex max-w-[920px] flex-col gap-6">
      <FormSection title={t("requirements.form.what")}>
        <SelectField
          name="cropCode"
          label={t("trade.crop")}
          defaultValue={initial.cropCode}
          error={errors.cropCode}
        >
          <option value="" disabled>
            {t("trade.chooseCrop")}
          </option>
          {crops.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <QuantityField
          label={t("requirements.quantity")}
          value={quantity}
          onValueChange={setQuantity}
          unit={unit}
          onUnitChange={setUnit}
          error={errors.quantity}
        />
        <SelectField
          name="minGrade"
          label={t("requirements.minGrade")}
          defaultValue={initial.minGrade}
          error={errors.minGrade}
        >
          <option value="" disabled>
            {t("trade.chooseGrade")}
          </option>
          {grades.map((grade) => (
            <option key={grade} value={grade}>
              {t(`trade.gradeNames.${grade}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          name="price"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          label={t(`requirements.price.${unit}`)}
          defaultValue={initial.price}
          error={errors.price}
        />
        <TextField
          name="minLot"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          label={t(`requirements.minLot.${unit}`)}
          hint={t("requirements.minLotHint")}
          defaultValue={initial.minLot}
          error={errors.minLot}
        />
      </FormSection>

      <FormSection title={t("requirements.form.where")}>
        <PickerField
          name="townCode"
          label={t("requirements.town")}
          placeholder={t("auth.fields.chooseTown")}
          options={towns}
          value={townCode}
          onValueChange={setTownCode}
          error={errors.townCode}
        />
        <SelectField
          name="deliveryMode"
          label={t("requirements.delivery")}
          defaultValue={initial.deliveryMode}
          error={errors.deliveryMode}
        >
          {deliveryModes.map((mode) => (
            <option key={mode} value={mode}>
              {t(`requirements.deliveryModes.${mode}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          name="maxDistanceKm"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          label={t("requirements.maxDistance")}
          defaultValue={initial.maxDistanceKm}
          error={errors.maxDistanceKm}
        />
      </FormSection>

      <FormSection title={t("requirements.form.when")}>
        <TextField
          name="neededFrom"
          type="date"
          label={t("requirements.neededFrom")}
          defaultValue={initial.neededFrom}
          error={errors.neededFrom}
        />
        <TextField
          name="deadline"
          type="date"
          label={t("requirements.deadline")}
          hint={t("requirements.deadlineHint")}
          defaultValue={initial.deadline}
          error={errors.deadline}
        />
        <TextareaField
          name="notes"
          label={t("trade.notes")}
          hint={t("requirements.notesHint")}
          defaultValue={initial.notes}
          error={errors.notes}
        />
      </FormSection>

      <FormError failure={failure} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={isPending}>
          {t(id ? "common.save" : "requirements.publish")}
        </Button>
        {id && (
          <Button asChild variant="outline">
            <Link href={`/requirements/${id}`}>{t("common.cancel")}</Link>
          </Button>
        )}
      </div>
    </form>
  );
}

export function RequirementForm(props: RequirementFormProps) {
  const t = useTranslations();
  const router = useRouter();
  // Next.js keeps this page after leaving it, so the next one needs an empty form.
  const [version, setVersion] = useState(0);
  return (
    <RequirementFields
      key={version}
      {...props}
      onSaved={(id) => {
        toast.success(t(props.id ? "common.saved" : "requirements.published"));
        setVersion(version + 1);
        router.push(`/requirements/${id}`);
      }}
    />
  );
}
