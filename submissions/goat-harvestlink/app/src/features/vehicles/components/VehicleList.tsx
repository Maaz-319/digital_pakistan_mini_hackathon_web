import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Tag } from "@/components/shared/Tag";
import { localizeName } from "@/features/reference/queries";
import type { Vehicle } from "../queries";

/** A transporter's own vehicles. */
export function VehicleList({ rows, canEdit }: { rows: Vehicle[]; canEdit: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <DataTable
      label={t("nav.vehicles")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("vehicles.registration"),
          cell: ({ id, registration_number, is_sample, is_refrigerated }) => {
            const name = <bdi dir="ltr">{registration_number}</bdi>;
            return (
              <span className="inline-flex flex-wrap items-center gap-2">
                {canEdit ? (
                  <RecordLink href={`/vehicles/${id}/edit`}>{name}</RecordLink>
                ) : (
                  name
                )}
                {is_refrigerated && <Tag>{t("vehicles.cooled")}</Tag>}
                {is_sample && <SampleTag />}
              </span>
            );
          },
        },
        {
          header: t("vehicles.type"),
          cell: ({ vehicle_type }) => t(`vehicles.types.${vehicle_type}`),
        },
        {
          header: t("vehicles.capacity"),
          isNumber: true,
          cell: ({ capacity_kg }) => <Quantity quantityKg={capacity_kg} unit="tonne" />,
        },
        {
          header: t("vehicles.base"),
          cell: ({ base }) => localizeName(base, locale),
        },
        {
          header: t("vehicles.rate"),
          isNumber: true,
          cell: ({ rate_per_km }) => <Money amount={rate_per_km} showPaisa />,
        },
        {
          header: t("vehicles.baseCharge"),
          isNumber: true,
          cell: ({ base_charge }) => <Money amount={base_charge} />,
        },
        {
          header: t("account.status"),
          cell: ({ status }) => <StatusBadge status={`vehicle.${status}`} />,
        },
      ]}
    />
  );
}
