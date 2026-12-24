"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { cancelMatch } from "../actions";

export function CancelButton({ matchId, isSale }: { matchId: string; isSale: boolean }) {
  const t = useTranslations("matches.cancel");
  return (
    <ActionButton
      label={t(isSale ? "sale" : "offer")}
      success={t("done")}
      action={() => cancelMatch({ matchId })}
      confirm={{ title: t("title"), text: t("text") }}
    />
  );
}
