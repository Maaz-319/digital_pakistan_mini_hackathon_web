"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { toast } from "sonner";
import { CheckboxField } from "@/components/shared/form/CheckboxField";
import { FieldNote, FormError } from "@/components/shared/form/FormMessages";
import { FormSection } from "@/components/shared/form/FormSection";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { saveFacility } from "../actions";
import { facilityFormSchema, storageTypes } from "../schema";

export type FacilityValues = {
  name: string;
  townCode: string;
  storageType: string;
  crops: string[];
  total: string;
  external: string;
  charge: string;
  phone: string;
  isActive: boolean;
};

type FacilityFormProps = {
  /** Set when existing storage is changed. */
  id?: string;
  initial: FacilityValues;
  crops: PickerOption[];
  towns: PickerOption[];
};

function FacilityFields({
  id,
  initial,
  crops,
  towns,
  onSaved,
}: FacilityFormProps & { onSaved: (id: string) => void }) {
  const t = useTranslations();
  const recordId = useRecordId(id);
  const cropsId = useId();
  const [townCode, setTownCode] = useState(initial.townCode);
  const [chosen, setChosen] = useState(initial.crops);
  const { failure, isPending, formProps } = useActionForm({
    schema: facilityFormSchema,
    action: (values) => saveFacility({ ...values, id: recordId() }),
    warnsBeforeLeaving: true,
    onSuccess: (saved) => onSaved(saved.id),
  });
  const errors = failure?.fieldErrors ?? {};
  const decimal = { inputMode: "decimal", dir: "ltr", autoComplete: "off" } as const;

  return (
    <form {...formProps} className="flex max-w-[920px] flex-col gap-6">
      <FormSection title={t("storage.form.place")}>
        <TextField
          name="name"
          autoComplete="off"
          label={t("storage.form.name")}
          defaultValue={initial.name}
          error={errors.name}
        />
        <PickerField
          name="townCode"
          label={t("auth.fields.town")}
          placeholder={t("auth.fields.chooseTown")}
          options={towns}
          value={townCode}
          onValueChange={setTownCode}
          error={errors.townCode}
        />
        <SelectField
          name="storageType"
          label={t("storage.facilities.type")}
          defaultValue={initial.storageType}
          error={errors.storageType}
        >
          <option value="" disabled>
            {t("storage.form.chooseType")}
          </option>
          {storageTypes.map((type) => (
            <option key={type} value={type}>
              {t(`storageTypes.${type}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          name="phone"
          type="tel"
          dir="ltr"
          autoComplete="off"
          label={t("storage.form.phone")}
          defaultValue={initial.phone}
          error={errors.phone}
        />
        {/* The name lets a failed form move the focus here. A fieldset is never sent. */}
        <fieldset
          name="crops"
          tabIndex={-1}
          aria-describedby={errors.crops ? cropsId : undefined}
          className="flex min-w-0 flex-col gap-1.5"
        >
          <legend className="text-sm font-medium">{t("storage.facilities.crops")}</legend>
          <div className="grid sm:grid-cols-2">
            {crops.map(({ value, label }) => (
              <label key={value} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={chosen.includes(value)}
                  onChange={({ target }) =>
                    setChosen(
                      target.checked
                        ? [...chosen, value]
                        : chosen.filter((code) => code !== value),
                    )
                  }
                  className="size-5 shrink-0 accent-primary"
                />
                {label}
              </label>
            ))}
          </div>
          <FieldNote id={cropsId} error={errors.crops} />
        </fieldset>
        <input type="hidden" name="crops" value={chosen.join(",")} />
      </FormSection>

      <FormSection title={t("storage.form.space")}>
        <TextField
          name="total"
          {...decimal}
          label={t("storage.form.total")}
          defaultValue={initial.total}
          error={errors.total}
        />
        <TextField
          name="external"
          {...decimal}
          label={t("storage.form.external")}
          hint={t("storage.form.externalHint")}
          defaultValue={initial.external}
          error={errors.external}
        />
        <TextField
          name="charge"
          {...decimal}
          label={t("storage.form.charge")}
          defaultValue={initial.charge}
          error={errors.charge}
        />
        <CheckboxField
          name="isActive"
          label={t("storage.form.open")}
          hint={t("storage.form.openHint")}
          defaultChecked={initial.isActive}
        />
      </FormSection>

      <FormError failure={failure} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={isPending}>
          {t("common.save")}
        </Button>
        <Button asChild variant="outline">
          <Link href={id ? `/storage/facilities/${id}` : "/storage"}>
            {t("common.cancel")}
          </Link>
        </Button>
      </div>
    </form>
  );
}

export function FacilityForm(props: FacilityFormProps) {
  const t = useTranslations("storage.form");
  const router = useRouter();
  // Next.js keeps this page after leaving it, so the next one needs an empty form.
  const [version, setVersion] = useState(0);
  return (
    <FacilityFields
      key={version}
      {...props}
      onSaved={(id) => {
        toast.success(t("saved"));
        setVersion(version + 1);
        router.push(`/storage/facilities/${id}`);
      }}
    />
  );
}
