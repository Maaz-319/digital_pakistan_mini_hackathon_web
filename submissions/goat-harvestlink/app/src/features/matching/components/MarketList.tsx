import { useLocale, useTranslations } from "next-intl";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { figure } from "@/components/shared/figure";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { localizeName } from "@/features/reference/queries";
import { formatQuantity } from "@/lib/units";
import type { MarketLot } from "../queries";

export type MarketRow = MarketLot & { distanceKm: number | null; fit?: number };

type MarketListProps = {
  rows: MarketRow[];
  /** The requirement the list is ordered for. */
  requirementId?: string;
};

/** Harvests as a buyer sees them: never the farmer, the minimum price or a net return. */
export function MarketList({ rows, requirementId }: MarketListProps) {
  const t = useTranslations();
  const locale = useLocale();
  const fitColumn: Column<MarketRow> = {
    header: t("market.fit"),
    isNumber: true,
    cell: ({ fit }) => figure(`${fit ?? 0} / 100`),
  };
  return (
    <DataTable
      label={t("nav.availableHarvests")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("trade.crop"),
          cell: ({ id, crop, isSample }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink
                href={{
                  pathname: `/harvests/${id}`,
                  query: requirementId ? { requirement: requirementId } : {},
                }}
              >
                {localizeName(crop, locale)}
              </RecordLink>
              {isSample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t("auth.fields.town"),
          cell: ({ town }) => localizeName(town, locale),
        },
        {
          header: t("market.distance"),
          isNumber: true,
          cell: ({ distanceKm }) =>
            distanceKm === null
              ? "–"
              : t.rich("matching.kilometres", {
                  value: formatQuantity(distanceKm),
                  n: figure,
                }),
        },
        {
          header: t("trade.quantity"),
          isNumber: true,
          cell: ({ availableKg, unit }) => (
            <Quantity quantityKg={availableKg} unit={unit} />
          ),
        },
        {
          header: t("trade.grade"),
          cell: ({ grade }) => <bdi lang="en">{grade}</bdi>,
        },
        {
          header: t("trade.harvestDate"),
          cell: ({ harvestDate }) => <DateText value={harvestDate} />,
        },
        ...(requirementId ? [fitColumn] : []),
      ]}
    />
  );
}
