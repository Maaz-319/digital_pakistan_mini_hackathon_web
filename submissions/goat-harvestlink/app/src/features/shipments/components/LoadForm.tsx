"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { QuantityUnit } from "@/lib/units";
import { createShipment } from "../actions";
import type { Leg } from "../plan";
import { shipmentFormSchema } from "../schema";

type LoadFormProps = {
  leg: Leg;
  matchId: string | null;
  allocationId: string | null;
  /** The road in words. Tells the forms of one page apart. */
  name: string;
  initial: { quantity: string; unit: QuantityUnit; pickupDate: string };
};

function LoadFields({
  name,
  initial,
  onSaved,
  ...road
}: LoadFormProps & { onSaved: (id: string) => void }) {
  const t = useTranslations("shipments.plan");
  const recordId = useRecordId();
  const [quantity, setQuantity] = useState(initial.quantity);
  const [unit, setUnit] = useState(initial.unit);
  const { failure, isPending, formProps } = useActionForm({
    schema: shipmentFormSchema,
    action: (values) => createShipment({ ...values, ...road, id: recordId() }),
    onSuccess: () => onSaved(recordId()),
  });
  const errors = failure?.fieldErrors ?? {};
  return (
    <form {...formProps} aria-label={name} className="flex flex-col gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <QuantityField
          label={t("quantity")}
          value={quantity}
          onValueChange={setQuantity}
          unit={unit}
          onUnitChange={setUnit}
          error={errors.quantity}
        />
        <TextField
          name="pickupDate"
          type="date"
          label={t("pickup")}
          defaultValue={initial.pickupDate}
          error={errors.pickupDate}
        />
      </div>
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className="self-start">
        {t("save")}
      </Button>
    </form>
  );
}

export function LoadForm(props: LoadFormProps) {
  const t = useTranslations("shipments.plan");
  const router = useRouter();
  // Next.js keeps this page after leaving it. The next load needs its own id.
  const [version, setVersion] = useState(0);
  return (
    <LoadFields
      key={version}
      {...props}
      onSaved={(id) => {
        toast.success(t("saved"));
        setVersion(version + 1);
        router.push(`/shipments/${id}`);
      }}
    />
  );
}
