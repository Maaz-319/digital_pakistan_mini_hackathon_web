import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { localizeName } from "@/features/reference/queries";
import type { Harvest } from "../queries";
import { shownLotStatus } from "../schema";

export function HarvestList({ rows }: { rows: Harvest[] }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <DataTable
      label={t("nav.harvests")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("trade.crop"),
          cell: ({ id, crop, is_sample }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink href={`/harvests/${id}`}>
                {localizeName(crop, locale)}
              </RecordLink>
              {is_sample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t("harvests.farmer"),
          cell: ({ farmer }) => <bdi>{farmer.full_name}</bdi>,
        },
        {
          header: t("auth.fields.town"),
          cell: ({ location }) => localizeName(location, locale),
        },
        {
          header: t("trade.quantity"),
          isNumber: true,
          cell: ({ quantity_available_kg, display_unit }) => (
            <Quantity quantityKg={quantity_available_kg ?? 0} unit={display_unit} />
          ),
        },
        {
          header: t("trade.grade"),
          cell: ({ grade }) => <bdi lang="en">{grade}</bdi>,
        },
        {
          header: t("trade.harvestDate"),
          cell: ({ harvest_date }) => <DateText value={harvest_date} />,
        },
        {
          header: t("account.status"),
          cell: (lot) => <StatusBadge status={`lot.${shownLotStatus(lot)}`} />,
        },
      ]}
    />
  );
}
