"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { useRecordId } from "@/components/shared/form/useRecordId";
import { useRouter } from "@/i18n/navigation";
import { proposeMatch } from "../actions";

type ProposeButtonProps = {
  lotId: string;
  requirementId: string;
  buyer: string;
  quantityKg: number;
  pricePerKg: number;
};

/** Offers the harvest on the buyer's own terms, then opens the offer. */
export function ProposeButton(props: ProposeButtonProps) {
  const { lotId, requirementId, buyer, quantityKg, pricePerKg } = props;
  const t = useTranslations("matching");
  const router = useRouter();
  const recordId = useRecordId();
  return (
    <ActionButton
      variant="default"
      label={t("propose")}
      accessibleName={t("proposeTo", { buyer })}
      success={t("proposed")}
      action={async () => {
        const result = await proposeMatch({
          id: recordId(),
          lotId,
          requirementId,
          quantity: String(quantityKg),
          price: String(pricePerKg),
          unit: "kg",
        });
        if (!result.ok) return result;
        router.push(`/matches/${result.data.id}`);
        return { ok: true, data: undefined };
      }}
    />
  );
}
