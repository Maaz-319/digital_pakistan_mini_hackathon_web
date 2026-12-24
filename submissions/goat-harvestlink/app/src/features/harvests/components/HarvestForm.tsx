"use client";

import { Lock, UserPlus } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { NewFarmerForm } from "@/features/farmers/components/NewFarmerForm";
import { Link, useRouter } from "@/i18n/navigation";
import type { Enums } from "@/lib/supabase/database.types";
import type { QuantityUnit } from "@/lib/units";
import { saveHarvest } from "../actions";
import { grades } from "@/lib/validation";
import { harvestFormSchema } from "../schema";

export type HarvestValues = {
  farmId: string;
  cropCode: string;
  quantity: string;
  unit: QuantityUnit;
  grade: string;
  harvestDate: string;
  minPrice: string;
  notes: string;
};

export type HarvestFormProps = {
  /** Set when an existing harvest is edited. Its status stays as it is. */
  lot?: { id: string; status: Enums<"lot_status"> };
  initial: HarvestValues;
  farms: PickerOption[];
  crops: PickerOption[];
  towns: PickerOption[];
};

function HarvestFields({
  lot,
  initial,
  farms,
  crops,
  towns,
  onSaved,
}: HarvestFormProps & { onSaved: (id: string, isPublished: boolean) => void }) {
  const t = useTranslations();
  const recordId = useRecordId(lot?.id);
  const [addedFarms, setAddedFarms] = useState<PickerOption[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [farmId, setFarmId] = useState(initial.farmId);
  const [quantity, setQuantity] = useState(initial.quantity);
  const [unit, setUnit] = useState(initial.unit);
  const { failure, isPending, formProps } = useActionForm({
    schema: harvestFormSchema,
    action: async (values) => {
      const result = await saveHarvest({ ...values, id: recordId() });
      if (!result.ok) return result;
      const isPublished = values.status === "available";
      return { ok: true, data: { id: result.data.id, isPublished } };
    },
    warnsBeforeLeaving: true,
    onSuccess: ({ id, isPublished }) => onSaved(id, isPublished),
  });
  const errors = failure?.fieldErrors ?? {};
  // The page is read again after a farmer was added, and then has the farm as well.
  const farmOptions = [
    ...addedFarms.filter(({ value }) => !farms.some((farm) => farm.value === value)),
    ...farms,
  ];

  return (
    <>
      <form {...formProps} className="flex max-w-[920px] flex-col gap-6">
        <FormSection title={t("harvests.form.farmer")}>
          <PickerField
            name="farmId"
            label={t("harvests.farm")}
            placeholder={t("harvests.chooseFarm")}
            options={farmOptions}
            value={farmId}
            onValueChange={setFarmId}
            error={errors.farmId}
          />
          <Button
            variant="outline"
            className="self-start"
            onClick={() => setIsAdding(true)}
          >
            <UserPlus aria-hidden />
            {t("farmers.add")}
          </Button>
        </FormSection>

        <FormSection title={t("harvests.form.crop")}>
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
            label={t("trade.quantity")}
            value={quantity}
            onValueChange={setQuantity}
            unit={unit}
            onUnitChange={setUnit}
            error={errors.quantity}
          />
          <SelectField
            name="grade"
            label={t("trade.grade")}
            defaultValue={initial.grade}
            error={errors.grade}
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
            name="harvestDate"
            type="date"
            label={t("trade.harvestDate")}
            defaultValue={initial.harvestDate}
            error={errors.harvestDate}
          />
        </FormSection>

        <FormSection title={t("harvests.form.price")}>
          <div className="flex flex-col gap-3 rounded-md bg-muted p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Lock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
              {t("harvests.private")}
            </p>
            <TextField
              name="minPrice"
              inputMode="decimal"
              dir="ltr"
              autoComplete="off"
              label={t(`harvests.minPrice.${unit}`)}
              hint={t("harvests.minPriceHint")}
              defaultValue={initial.minPrice}
              error={errors.minPrice}
            />
            <TextareaField
              name="notes"
              label={t("trade.notes")}
              defaultValue={initial.notes}
              error={errors.notes}
            />
          </div>
        </FormSection>

        <FormError failure={failure} />
        <div className="flex flex-wrap gap-2">
          {lot ? (
            <>
              <Button type="submit" name="status" value={lot.status} pending={isPending}>
                {t("common.save")}
              </Button>
              <Button asChild variant="outline">
                <Link href={`/harvests/${lot.id}`}>{t("common.cancel")}</Link>
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" name="status" value="available" pending={isPending}>
                {t("harvests.register")}
              </Button>
              <Button
                type="submit"
                name="status"
                value="draft"
                variant="outline"
                disabled={isPending}
              >
                {t("harvests.saveDraft")}
              </Button>
            </>
          )}
        </div>
      </form>

      {/* Outside the form, so that saving a farmer does not send the harvest. */}
      <Dialog open={isAdding} onOpenChange={setIsAdding}>
        <DialogContent>
          <DialogTitle>{t("farmers.add")}</DialogTitle>
          <DialogDescription>{t("farmers.newIntro")}</DialogDescription>
          <NewFarmerForm
            towns={towns}
            onAdded={(farm) => {
              const town = towns.find(({ value }) => value === farm.townCode)?.label;
              const place = [farm.village, town].filter(Boolean).join(", ");
              const label = `${farm.farmerName} · ${place}`;
              setAddedFarms([{ value: farm.farmId, label }, ...addedFarms]);
              setFarmId(farm.farmId);
              setIsAdding(false);
              toast.success(t("farmers.added"));
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function HarvestForm(props: HarvestFormProps) {
  const t = useTranslations();
  const router = useRouter();
  // Next.js keeps this page after leaving it, so the next harvest needs an empty form.
  const [version, setVersion] = useState(0);
  return (
    <HarvestFields
      key={version}
      {...props}
      onSaved={(id, isPublished) => {
        const message = isPublished ? "harvests.published" : "harvests.saved";
        toast.success(t(props.lot ? "common.saved" : message));
        setVersion(version + 1);
        router.push(`/harvests/${id}`);
      }}
    />
  );
}
