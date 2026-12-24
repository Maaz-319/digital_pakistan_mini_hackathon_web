import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { figure } from "@/components/shared/figure";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { localizeName } from "@/features/reference/queries";
import type { Farmer } from "../queries";

export function FarmerList({ rows }: { rows: Farmer[] }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <DataTable
      label={t("nav.farmers")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("farmers.name"),
          cell: ({ id, full_name, is_sample }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink href={`/farmers/${id}`}>
                <bdi>{full_name}</bdi>
              </RecordLink>
              {is_sample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t("auth.fields.town"),
          cell: ({ farms }) => {
            const active = farms.filter(({ archived_at }) => !archived_at);
            const towns = new Map(
              active.map(({ location }) => [location.code, location]),
            );
            if (towns.size === 0) return "–";
            return [...towns.values()].map((town) => (
              <span key={town.code} className="block">
                {localizeName(town, locale)}
              </span>
            ));
          },
        },
        {
          header: t("auth.fields.phone"),
          cell: ({ phone }) => (phone ? figure(phone) : "–"),
        },
      ]}
    />
  );
}
