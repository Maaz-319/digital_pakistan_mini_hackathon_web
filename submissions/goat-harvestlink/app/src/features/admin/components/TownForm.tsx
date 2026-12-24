"use client";

import { useTranslations } from "next-intl";
import { CheckboxField } from "@/components/shared/form/CheckboxField";
import { TextField } from "@/components/shared/form/TextField";
import { saveTown } from "../actions";
import type { Town } from "../queries";
import { townSchema } from "../schema";
import { NameFields, ReferenceForm } from "./ReferenceForm";

export function TownForm({ town }: { town?: Town }) {
  const t = useTranslations("admin.reference");
  return (
    <ReferenceForm
      schema={townSchema}
      action={saveTown}
      backTo={{ pathname: "/admin/reference-data", query: { section: "towns" } }}
    >
      {(errors) => (
        <>
          <input type="hidden" name="code" value={town?.code ?? ""} />
          <NameFields names={town} errors={errors} />
          <TextField
            name="province"
            label={t("province")}
            dir="auto"
            defaultValue={town?.province ?? "Punjab"}
            error={errors.province}
          />
          <TextField
            name="latitude"
            label={t("latitude")}
            hint={t("coordinateHint")}
            inputMode="decimal"
            dir="ltr"
            defaultValue={town?.latitude}
            error={errors.latitude}
          />
          <TextField
            name="longitude"
            label={t("longitude")}
            inputMode="decimal"
            dir="ltr"
            defaultValue={town?.longitude}
            error={errors.longitude}
          />
          <CheckboxField
            name="isActive"
            label={t("isActive")}
            hint={t("isActiveHint")}
            defaultChecked={town?.is_active ?? true}
          />
        </>
      )}
    </ReferenceForm>
  );
}
