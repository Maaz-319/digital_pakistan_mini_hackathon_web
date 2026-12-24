"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { FilterForm } from "@/components/shared/FilterForm";
import { PickerField, type PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { requirementSorts, shownStatuses, type RequirementFilters } from "../schema";

type RequirementFilterFormProps = {
  filters: RequirementFilters;
  isFiltered: boolean;
  /** Agents only ever see open requirements. */
  hasStatus: boolean;
  crops: PickerOption[];
  towns: PickerOption[];
};

export function RequirementFilterForm(props: RequirementFilterFormProps) {
  const { filters, isFiltered, hasStatus, crops, towns } = props;
  const t = useTranslations();
  const [town, setTown] = useState(filters.town);
  const all = t("filters.all");
  return (
    <FilterForm pathname="/requirements" isFiltered={isFiltered}>
      <SelectField name="crop" label={t("trade.crop")} defaultValue={filters.crop}>
        <option value="">{all}</option>
        {crops.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <PickerField
        name="town"
        label={t("requirements.town")}
        placeholder={all}
        options={[{ value: "", label: all }, ...towns]}
        value={town}
        onValueChange={setTown}
      />
      {hasStatus && (
        <SelectField
          name="status"
          label={t("account.status")}
          defaultValue={filters.status}
        >
          <option value="">{all}</option>
          {shownStatuses.map((status) => (
            <option key={status} value={status}>
              {t(`status.requirement.${status}`)}
            </option>
          ))}
        </SelectField>
      )}
      <SelectField name="sort" label={t("filters.sort")} defaultValue={filters.sort}>
        {requirementSorts.map((sort) => (
          <option key={sort} value={sort}>
            {t(`requirements.sort.${sort}`)}
          </option>
        ))}
      </SelectField>
    </FilterForm>
  );
}
