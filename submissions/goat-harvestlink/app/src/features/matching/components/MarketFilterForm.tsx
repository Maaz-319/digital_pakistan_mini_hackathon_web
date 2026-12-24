"use client";

import { useTranslations } from "next-intl";
import { FilterForm } from "@/components/shared/FilterForm";
import { SelectField } from "@/components/shared/form/SelectField";

type Option = { value: string; label: string };
type MarketFilterFormProps = {
  requirement: string;
  crop: string;
  requirements: Option[];
  crops: Option[];
};

/** A requirement already fixes the crop, so the crop is asked only without one. */
export function MarketFilterForm(props: MarketFilterFormProps) {
  const { requirement, crop, requirements, crops } = props;
  const t = useTranslations();
  return (
    <FilterForm pathname="/harvests" isFiltered={Boolean(requirement || crop)}>
      {requirements.length > 0 && (
        <SelectField
          name="requirement"
          label={t("market.forRequirement")}
          defaultValue={requirement}
        >
          <option value="">{t("market.anyRequirement")}</option>
          {requirements.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      )}
      {!requirement && (
        <SelectField name="crop" label={t("trade.crop")} defaultValue={crop}>
          <option value="">{t("filters.all")}</option>
          {crops.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      )}
    </FilterForm>
  );
}
