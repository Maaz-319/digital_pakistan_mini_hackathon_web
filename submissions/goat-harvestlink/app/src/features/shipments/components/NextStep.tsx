"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ActionButton } from "@/components/shared/ActionButton";
import { FormError } from "@/components/shared/form/FormMessages";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import type { QuantityUnit } from "@/lib/units";
import { deliverShipment, startShipment } from "../actions";
import { deliveryFormSchema } from "../schema";

const large = "min-h-14 w-full text-lg sm:w-auto sm:self-start sm:px-8";

type NextStepProps = {
  shipmentId: string;
  status: "assigned" | "in_transit";
  loadedKg: number;
  unit: QuantityUnit;
};

function DeliveryForm({ shipmentId, loadedKg, unit: initialUnit }: NextStepProps) {
  const t = useTranslations("shipments.deliver");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState(initialUnit);
  const { failure, isPending, formProps } = useActionForm({
    schema: deliveryFormSchema(loadedKg),
    action: (values) => deliverShipment({ ...values, id: shipmentId }),
    onSuccess: () => toast.success(t("done")),
  });
  const errors = failure?.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <QuantityField
        label={t("quantity")}
        value={quantity}
        onValueChange={setQuantity}
        unit={unit}
        onUnitChange={setUnit}
        error={errors.quantity}
      />
      <TextareaField
        name="note"
        label={t("note")}
        hint={t("noteHint")}
        error={errors.note}
      />
      <FormError failure={failure} />
      <Button type="submit" pending={isPending} className={large}>
        {t("button")}
      </Button>
    </form>
  );
}

/** One large button for what happens next. The agent can press it for a driver. */
export function NextStep(props: NextStepProps) {
  const t = useTranslations("shipments");
  if (props.status === "in_transit") return <DeliveryForm {...props} />;
  return (
    <ActionButton
      variant="default"
      className={large}
      label={t("start.button")}
      success={t("start.done")}
      action={() => startShipment({ id: props.shipmentId })}
    />
  );
}
