"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { assignVehicle } from "../actions";

type AssignButtonProps = { shipmentId: string; vehicleId: string; registration: string };

export function AssignButton({ shipmentId, vehicleId, registration }: AssignButtonProps) {
  const t = useTranslations("shipments.assign");
  return (
    <ActionButton
      variant="default"
      label={t("choose")}
      accessibleName={t("chooseOf", { registration })}
      success={t("chosen")}
      action={() => assignVehicle({ id: shipmentId, vehicleId })}
    />
  );
}
