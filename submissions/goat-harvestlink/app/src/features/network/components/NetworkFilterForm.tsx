"use client";

import { useTranslations } from "next-intl";
import { FilterForm } from "@/components/shared/FilterForm";
import { CheckboxField } from "@/components/shared/form/CheckboxField";
import type { PickerOption } from "@/components/shared/form/PickerField";
import { SelectField } from "@/components/shared/form/SelectField";
import { nodeKinds, type NetworkFilters } from "../schema";

type NetworkFilterFormProps = {
  filters: NetworkFilters;
  isFiltered: boolean;
  crops: PickerOption[];
};

export function NetworkFilterForm({
  filters,
  isFiltered,
  crops,
}: NetworkFilterFormProps) {
  const t = useTranslations();
  const all = t("filters.all");
  return (
    <FilterForm pathname="/network" isFiltered={isFiltered}>
      <SelectField name="crop" label={t("trade.crop")} defaultValue={filters.crop}>
        <option value="">{all}</option>
        {crops.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField name="kind" label={t("network.show")} defaultValue={filters.kind}>
        <option value="">{all}</option>
        {[...nodeKinds, "route" as const].map((kind) => (
          <option key={kind} value={kind}>
            {t(`network.kinds.${kind}`)}
          </option>
        ))}
      </SelectField>
      <CheckboxField
        name="mine"
        label={t("network.mine")}
        defaultChecked={filters.mine === "on"}
      />
    </FilterForm>
  );
}
