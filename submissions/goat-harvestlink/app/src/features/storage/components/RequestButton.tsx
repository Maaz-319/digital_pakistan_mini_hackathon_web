"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { useRouter } from "@/i18n/navigation";
import { requestStorage } from "../actions";

type RequestButtonProps = {
  facility: { id: string; name: string };
  lotId: string;
  matchId: string | null;
  quantityKg: number;
  from: string;
  until: string;
};

export function RequestButton({ facility, quantityKg, ...plan }: RequestButtonProps) {
  const t = useTranslations("storage.find");
  const router = useRouter();
  const recordId = useRecordId();
  return (
    <ActionButton
      variant="default"
      label={t("request")}
      accessibleName={t("requestOf", { name: facility.name })}
      success={t("requested")}
      action={async () => {
        const result = await requestStorage({
          ...plan,
          id: recordId(),
          facilityId: facility.id,
          quantity: String(quantityKg),
          unit: "kg",
        });
        if (result.ok) router.push("/storage/allocations");
        return result;
      }}
    />
  );
}
