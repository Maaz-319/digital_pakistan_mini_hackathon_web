"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { FormError } from "@/components/shared/form/FormMessages";
import type { PickerOption } from "@/components/shared/form/PickerField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import type { ActionResult, Failure } from "@/lib/errors";
import { saveFarm, saveFarmer } from "../actions";
import type { Farm, Farmer } from "../queries";
import { farmerFormSchema, farmFormSchema } from "../schema";
import {
  FarmDetailFields,
  FarmerDetailFields,
  FarmerNameField,
  FarmTownField,
} from "./FarmerFields";

type EditFormProps = {
  farmerId: string;
  schema: z.ZodType;
  action: (values: object) => Promise<ActionResult>;
  children: (errors: NonNullable<Failure["fieldErrors"]>) => ReactNode;
};

/** Saves and returns to the farmer. */
function EditForm({ farmerId, schema, action, children }: EditFormProps) {
  const t = useTranslations("common");
  const router = useRouter();
  const { failure, isPending, formProps } = useActionForm({
    schema,
    action,
    warnsBeforeLeaving: true,
    onSuccess() {
      toast.success(t("saved"));
      router.push(`/farmers/${farmerId}`);
    },
  });
  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      {children(failure?.fieldErrors ?? {})}
      <FormError failure={failure} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={isPending}>
          {t("save")}
        </Button>
        <Button asChild variant="outline">
          <Link href={`/farmers/${farmerId}`}>{t("cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}

export function FarmerForm({ farmer }: { farmer: Farmer }) {
  return (
    <EditForm
      farmerId={farmer.id}
      schema={farmerFormSchema}
      action={(values) => saveFarmer({ ...values, id: farmer.id })}
    >
      {(errors) => (
        <>
          <FarmerNameField farmer={farmer} errors={errors} />
          <FarmerDetailFields farmer={farmer} errors={errors} />
        </>
      )}
    </EditForm>
  );
}

type FarmFormProps = { farmerId: string; farm?: Farm; towns: PickerOption[] };

export function FarmForm({ farmerId, farm, towns }: FarmFormProps) {
  const farmId = useRecordId(farm?.id);
  return (
    <EditForm
      farmerId={farmerId}
      schema={farmFormSchema}
      action={(values) => saveFarm({ ...values, id: farmId(), farmerId })}
    >
      {(errors) => (
        <>
          <FarmTownField farm={farm} towns={towns} errors={errors} />
          <FarmDetailFields farm={farm} errors={errors} />
        </>
      )}
    </EditForm>
  );
}
