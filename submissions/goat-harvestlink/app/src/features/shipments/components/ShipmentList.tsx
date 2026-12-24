import { useLocale, useTranslations } from "next-intl";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DataTable } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { localizeName } from "@/features/reference/queries";
import { getRegistration, isSampleShipment, type Shipment } from "../queries";

export function ShipmentList({ rows }: { rows: Shipment[] }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <DataTable
      label={t("nav.shipments")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("shipments.route"),
          cell: (row) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink href={`/shipments/${row.id}`}>
                {t("shipments.fromTo", {
                  from: localizeName(row.origin, locale),
                  to: localizeName(row.destination, locale),
                })}
              </RecordLink>
              {isSampleShipment(row) && <SampleTag />}
            </span>
          ),
        },
        { header: t("shipments.kind"), cell: ({ leg }) => t(`shipments.legs.${leg}`) },
        { header: t("trade.crop"), cell: ({ crop }) => localizeName(crop, locale) },
        {
          header: t("shipments.quantity"),
          cell: ({ quantity_kg, lot }) => (
            <ConvertedQuantity
              quantityKg={quantity_kg}
              unit={lot?.display_unit ?? "maund"}
            />
          ),
        },
        {
          header: t("shipments.pickup"),
          cell: ({ pickup_date }) => <DateText value={pickup_date} />,
        },
        {
          header: t("shipments.vehicle"),
          cell: (row) => {
            const registration = getRegistration(row);
            return registration ? <bdi dir="ltr">{registration}</bdi> : "–";
          },
        },
        {
          header: t("account.status"),
          cell: ({ status }) => <StatusBadge status={`shipment.${status}`} />,
        },
      ]}
    />
  );
}
