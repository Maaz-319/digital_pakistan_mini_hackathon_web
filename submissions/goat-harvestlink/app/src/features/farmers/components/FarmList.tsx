"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { archiveFarm, archiveFarmer } from "../actions";

/** `name` is the town, and the village when there is one. */
export type FarmItem = { id: string; name: string; area: number | null };

export function FarmList({
  farmerId,
  farms,
  canEdit,
}: {
  farmerId: string;
  farms: FarmItem[];
  canEdit: boolean;
}) {
  const t = useTranslations();
  return (
    <ul className="divide-y panel">
      {farms.map(({ id, name, area }) => (
        <li
          key={id}
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        >
          <span className="min-w-0 break-words">
            <bdi className="block font-medium">{name}</bdi>
            {area !== null && (
              <span className="text-sm text-muted-foreground">
                {t("farmers.acres", { area })}
              </span>
            )}
          </span>
          {canEdit && (
            <span className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link
                  href={{ pathname: `/farmers/${farmerId}`, query: { farm: id } }}
                  aria-label={t("farmers.editNamed", { name })}
                >
                  {t("common.edit")}
                </Link>
              </Button>
              <ActionButton
                label={t("farmers.archive")}
                accessibleName={t("farmers.archiveNamed", { name })}
                success={t("farmers.farmArchived")}
                action={() => archiveFarm({ id, isArchived: true })}
                confirm={{
                  title: t("farmers.archiveTitle", { name }),
                  text: t("farmers.archiveFarmText"),
                }}
              />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ArchiveFarmerButton({
  id,
  name,
  isArchived,
}: {
  id: string;
  name: string;
  isArchived: boolean;
}) {
  const t = useTranslations("farmers");
  if (isArchived) {
    return (
      <ActionButton
        label={t("restore")}
        success={t("restored")}
        action={() => archiveFarmer({ id, isArchived: false })}
      />
    );
  }
  return (
    <ActionButton
      label={t("archive")}
      success={t("farmerArchived")}
      action={() => archiveFarmer({ id, isArchived: true })}
      confirm={{ title: t("archiveTitle", { name }), text: t("archiveText") }}
    />
  );
}
