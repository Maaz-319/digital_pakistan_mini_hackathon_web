"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { setRequirementStatus } from "../actions";
import type { ShownStatus } from "../schema";

export function RequirementActions({ id, status }: { id: string; status: ShownStatus }) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-start gap-2">
      {status === "paused" && (
        <ActionButton
          variant="default"
          label={t("requirements.reopen")}
          success={t("requirements.reopened")}
          action={() => setRequirementStatus({ id, status: "open" })}
        />
      )}
      {status !== "closed" && (
        <Button asChild variant="outline">
          <Link href={`/requirements/${id}/edit`}>{t("common.edit")}</Link>
        </Button>
      )}
      {status === "open" && (
        <ActionButton
          label={t("requirements.pause")}
          success={t("requirements.paused")}
          action={() => setRequirementStatus({ id, status: "paused" })}
        />
      )}
      <Button asChild variant="outline">
        <Link href={{ pathname: "/requirements/new", query: { copy: id } }}>
          {t("requirements.duplicate")}
        </Link>
      </Button>
      {status !== "closed" && (
        <ActionButton
          label={t("requirements.close")}
          success={t("requirements.closed")}
          action={() => setRequirementStatus({ id, status: "closed" })}
          confirm={{
            title: t("requirements.closeTitle"),
            text: t("requirements.closeText"),
          }}
        />
      )}
    </div>
  );
}
