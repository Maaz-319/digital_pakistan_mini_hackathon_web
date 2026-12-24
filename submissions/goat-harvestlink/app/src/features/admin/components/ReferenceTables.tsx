import { useLocale, useTranslations } from "next-intl";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { figure } from "@/components/shared/figure";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import type { Crop, Town } from "../queries";

type Named = Pick<Town, "code" | "name_en" | "name_ur" | "name_roman" | "is_active">;

function useNameColumns<Row extends Named>(): Column<Row>[] {
  const t = useTranslations("admin.reference");
  return [
    { header: t("nameEn"), cell: (row) => <span lang="en">{row.name_en}</span> },
    {
      header: t("nameUr"),
      cell: (row) => (
        <span lang="ur" dir="rtl">
          {row.name_ur}
        </span>
      ),
    },
    {
      header: t("nameRoman"),
      cell: (row) => <span lang="ur-Latn">{row.name_roman}</span>,
    },
  ];
}

function useStateColumns<Row extends Named>(section: "towns" | "crops"): Column<Row>[] {
  const t = useTranslations();
  const locale = useLocale();
  return [
    {
      header: t("account.status"),
      cell: ({ is_active }) => (
        <StatusBadge status={is_active ? "reference.active" : "reference.inactive"} />
      ),
    },
    {
      header: t("common.actions"),
      isWide: true,
      cell: (row) => (
        <Button asChild variant="outline">
          <Link
            href={{
              pathname: "/admin/reference-data",
              query: { section, edit: row.code },
            }}
            aria-label={t("admin.reference.editNamed", {
              name: localizeName(row, locale),
            })}
          >
            {t("common.edit")}
          </Link>
        </Button>
      ),
    },
  ];
}

export function TownTable({ towns }: { towns: Town[] }) {
  const t = useTranslations("admin.reference");
  const columns = [...useNameColumns<Town>(), ...useStateColumns<Town>("towns")];
  return (
    <DataTable
      label={t("sections.towns")}
      rows={towns}
      rowKey={({ code }) => code}
      columns={columns}
    />
  );
}

export function CropTable({ crops }: { crops: Crop[] }) {
  const t = useTranslations();
  const columns: Column<Crop>[] = [
    ...useNameColumns<Crop>(),
    {
      header: t("admin.reference.preferredStorage"),
      cell: ({ preferred_storage }) => t(`storageTypes.${preferred_storage}`),
    },
    {
      header: t("admin.reference.maxDaysUnstored"),
      cell: ({ max_days_unstored }) => figure(max_days_unstored),
    },
    ...useStateColumns<Crop>("crops"),
  ];
  return (
    <DataTable
      label={t("admin.reference.sections.crops")}
      rows={crops}
      rowKey={({ code }) => code}
      columns={columns}
    />
  );
}
