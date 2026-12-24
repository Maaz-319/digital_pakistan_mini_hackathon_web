"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { FilterForm } from "@/components/shared/FilterForm";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { harvestSorts, lotStatuses, type HarvestFilters } from "../schema";

type HarvestFilterFormProps = {
  filters: HarvestFilters;
  isFiltered: boolean;
  crops: PickerOption[];
  farmers: PickerOption[];
};

export function HarvestFilterForm(props: HarvestFilterFormProps) {
  const { filters, isFiltered, crops, farmers } = props;
  const t = useTranslations();
  const [farmer, setFarmer] = useState(filters.farmer);
  const all = t("filters.all");
  return (
    <FilterForm pathname="/harvests" isFiltered={isFiltered}>
      <SelectField name="crop" label={t("trade.crop")} defaultValue={filters.crop}>
        <option value="">{all}</option>
        {crops.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        name="status"
        label={t("account.status")}
        defaultValue={filters.status}
      >
        <option value="">{all}</option>
        {lotStatuses.map((status) => (
          <option key={status} value={status}>
            {t(`status.lot.${status}`)}
          </option>
        ))}
      </SelectField>
      <PickerField
        name="farmer"
        label={t("harvests.farmer")}
        placeholder={all}
        options={[{ value: "", label: all }, ...farmers]}
        value={farmer}
        onValueChange={setFarmer}
      />
      <SelectField name="sort" label={t("filters.sort")} defaultValue={filters.sort}>
        {harvestSorts.map((sort) => (
          <option key={sort} value={sort}>
            {t(`harvests.sort.${sort}`)}
          </option>
        ))}
      </SelectField>
    </FilterForm>
  );
}
