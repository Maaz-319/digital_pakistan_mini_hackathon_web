"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cancelShipment, unassignVehicle } from "../actions";
import { cancelFormSchema, reasonFormSchema } from "../schema";

const steps = {
  /** The transporter does not take the load. */
  decline: { schema: reasonFormSchema, action: unassignVehicle },
  /** The agent wants another vehicle. */
  swap: { schema: reasonFormSchema, action: unassignVehicle },
  cancel: { schema: cancelFormSchema, action: cancelShipment },
} as const;

type ReasonDialogProps = { shipmentId: string; step: keyof typeof steps };

function ReasonForm({
  shipmentId,
  step,
  onSaved,
}: ReasonDialogProps & { onSaved: () => void }) {
  const t = useTranslations();
  const { schema, action } = steps[step];
  const { failure, isPending, formProps } = useActionForm({
    schema,
    action: (values) => action({ ...values, id: shipmentId }),
    onSuccess: onSaved,
  });
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <TextareaField
        name="reason"
        label={t(
          step === "cancel" ? "shipments.reason.optional" : "shipments.reason.label",
        )}
        hint={t("shipments.reason.hint")}
        error={failure?.fieldErrors?.reason}
      />
      <FormError failure={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{t("common.close")}</Button>
        </DialogClose>
        <Button type="submit" variant="destructive" pending={isPending}>
          {t(`shipments.${step}.button`)}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Steps back, each with the reason that the other side reads in the history. */
export function ReasonDialog(props: ReasonDialogProps) {
  const t = useTranslations(`shipments.${props.step}`);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">{t("button")}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("text")}</DialogDescription>
        <ReasonForm
          {...props}
          onSaved={() => {
            setIsOpen(false);
            toast.success(t("done"));
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
