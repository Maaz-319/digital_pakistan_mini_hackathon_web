"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Enums } from "@/lib/supabase/database.types";
import { setHarvestStatus } from "../actions";

export function HarvestActions({
  id,
  status,
}: {
  id: string;
  status: Enums<"lot_status">;
}) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-start gap-2">
      {status !== "available" && (
        <ActionButton
          variant="default"
          label={t("harvests.publish")}
          success={t("harvests.published")}
          action={() => setHarvestStatus({ id, status: "available" })}
        />
      )}
      <Button asChild variant="outline">
        <Link href={`/harvests/${id}/edit`}>{t("common.edit")}</Link>
      </Button>
      {status !== "withdrawn" && (
        <ActionButton
          label={t("harvests.withdraw")}
          success={t("harvests.withdrawn")}
          action={() => setHarvestStatus({ id, status: "withdrawn" })}
          confirm={{
            title: t("harvests.withdrawTitle"),
            text: t("harvests.withdrawText"),
          }}
        />
      )}
    </div>
  );
}
