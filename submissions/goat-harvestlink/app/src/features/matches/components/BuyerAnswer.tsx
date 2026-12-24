"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { recordBuyerDecision } from "../actions";
import { useFreshTerms } from "./useFreshTerms";

type BuyerAnswerProps = { matchId: string; quantityKg: number; pricePerKg: number };

export function BuyerAnswer(terms: BuyerAnswerProps) {
  const t = useTranslations("matches.answer");
  const refreshIfStale = useFreshTerms();
  const answer = async (decision: "accepted" | "declined") =>
    refreshIfStale(await recordBuyerDecision({ ...terms, decision }));
  return (
    <div className="flex flex-wrap items-start gap-2">
      <ActionButton
        variant="default"
        label={t("accept")}
        success={t("accepted")}
        action={() => answer("accepted")}
      />
      <ActionButton
        label={t("decline")}
        success={t("declined")}
        action={() => answer("declined")}
        confirm={{ title: t("declineTitle"), text: t("declineText") }}
      />
    </div>
  );
}
