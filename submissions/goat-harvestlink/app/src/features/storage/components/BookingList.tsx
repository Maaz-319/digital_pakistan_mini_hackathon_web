import { useLocale, useTranslations } from "next-intl";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { daysBetween } from "@/features/matching/engine/costs";
import { localizeName } from "@/features/reference/queries";
import { roundRupees } from "@/lib/money";
import type { Booking, BookingReader } from "../queries";
import { BookingActions } from "./BookingActions";

type BookingListProps = {
  rows: Booking[];
  role: BookingReader;
  /** Suspended organizations can only look. */
  canAct: boolean;
  /** False when the goods have already reached the buyer. */
  canPlan?: boolean;
};

/** Requests and bookings, for the agent who asked or the owner of the storage. */
export function BookingList({ rows, role, canAct, canPlan = true }: BookingListProps) {
  const t = useTranslations();
  const locale = useLocale();
  const otherSide = ({ agent, facility }: Booking) =>
    (role === "agent" ? facility?.name : agent?.name) ?? t("matches.removed");
  const agent: Column<Booking> = {
    header: t("storage.bookings.agent"),
    cell: (row) => <bdi>{otherSide(row)}</bdi>,
  };
  const actions: Column<Booking> = {
    header: t("common.actions"),
    isWide: true,
    cell: (row) => (
      <BookingActions
        id={row.id}
        status={row.status}
        role={role}
        canPlan={canPlan}
        name={t("storage.bookings.which", {
          crop: localizeName(row.crop, locale),
          name: otherSide(row),
        })}
      />
    ),
  };
  return (
    <DataTable
      label={t(role === "agent" ? "storage.tabs.bookings" : "storage.tabs.requests")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("trade.crop"),
          cell: ({ crop, facility }) => (
            <span className="inline-flex flex-wrap items-center gap-2 font-medium">
              {localizeName(crop, locale)}
              {facility?.is_sample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t("storage.bookings.facility"),
          cell: ({ facility }) => (
            <>
              <bdi>{facility?.name ?? t("matches.removed")}</bdi>
              {facility && (
                <span className="block text-sm text-muted-foreground">
                  {localizeName(facility.town, locale)}
                </span>
              )}
            </>
          ),
        },
        ...(role === "storage_provider" ? [agent] : []),
        {
          header: t("storage.bookings.quantity"),
          cell: ({ quantity_kg }) => (
            <ConvertedQuantity quantityKg={quantity_kg} unit="maund" />
          ),
        },
        {
          header: t("storage.bookings.period"),
          cell: ({ start_date, end_date }) => (
            <>
              {t.rich("storage.days", {
                count: daysBetween(start_date, end_date),
                n: figure,
              })}
              <span className="block text-sm text-muted-foreground">
                {t.rich("storage.period", {
                  from: () => <DateText value={start_date} />,
                  until: () => <DateText value={end_date} />,
                })}
              </span>
            </>
          ),
        },
        {
          header: t("storage.bookings.cost"),
          cell: ({ quantity_kg, rate_per_kg_day, start_date, end_date }) => (
            <EstimateLabel kind="estimate">
              <Money
                amount={roundRupees(
                  quantity_kg * rate_per_kg_day * daysBetween(start_date, end_date),
                )}
              />
            </EstimateLabel>
          ),
        },
        {
          header: t("account.status"),
          cell: ({ status }) => <StatusBadge status={`allocation.${status}`} />,
        },
        ...(canAct ? [actions] : []),
      ]}
    />
  );
}
