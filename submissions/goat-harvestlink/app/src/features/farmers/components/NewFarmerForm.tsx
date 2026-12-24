"use client";

import { useTranslations } from "next-intl";
import { FormError } from "@/components/shared/form/FormMessages";
import type { PickerOption } from "@/components/shared/form/PickerField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { addFarmer } from "../actions";
import { newFarmerFormSchema } from "../schema";
import {
  FarmDetailFields,
  FarmerDetailFields,
  FarmerNameField,
  FarmTownField,
} from "./FarmerFields";

export type AddedFarm = {
  farmId: string;
  farmerId: string;
  farmerName: string;
  townCode: string;
  village: string | null;
};

type NewFarmerFormProps = {
  towns: PickerOption[];
  onAdded: (farm: AddedFarm) => void;
};

/** Name and town are enough. The rest is optional and stays folded. */
export function NewFarmerForm({ towns, onAdded }: NewFarmerFormProps) {
  const t = useTranslations("farmers");
  const farmerId = useRecordId();
  const farmId = useRecordId();
  const { failure, isPending, formProps } = useActionForm({
    schema: newFarmerFormSchema,
    warnsBeforeLeaving: true,
    async action(values) {
      const input = { ...values, id: farmerId(), farmId: farmId() };
      const result = await addFarmer(input);
      if (!result.ok) return result;
      const { fullName, townCode, village } = newFarmerFormSchema.parse(values);
      const added: AddedFarm = {
        farmId: result.data.farmId,
        farmerId: result.data.id,
        farmerName: fullName,
        townCode,
        village,
      };
      return { ok: true, data: added };
    },
    onSuccess: onAdded,
  });
  const errors = failure?.fieldErrors ?? {};
  const hasHiddenError = ["phone", "locale", "notes", "village", "areaAcres"].some(
    (field) => field in errors,
  );

  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <FarmerNameField errors={errors} />
      <FarmTownField towns={towns} errors={errors} />
      <details open={hasHiddenError || undefined} className="group">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary">
          {t("moreDetails")}
        </summary>
        <div className="flex flex-col gap-5 pt-2">
          <FarmDetailFields errors={errors} />
          <FarmerDetailFields errors={errors} />
        </div>
      </details>
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("saveFarmer")}
      </Button>
    </form>
  );
}
