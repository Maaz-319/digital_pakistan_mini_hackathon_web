import { useLocale, useTranslations } from "next-intl";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { localizeName } from "@/features/reference/queries";
import type { Requirement } from "../queries";
import { shownStatus } from "../schema";

type RequirementListProps = {
  rows: Requirement[];
  /** Agents see who buys. Buyers see the status of their own. */
  reader: "agent" | "buyer";
};

export function RequirementList({ rows, reader }: RequirementListProps) {
  const t = useTranslations();
  const locale = useLocale();
  const buyer: Column<Requirement> = {
    header: t("roles.buyer"),
    cell: (row) => <bdi>{row.buyer.name}</bdi>,
  };
  const status: Column<Requirement> = {
    header: t("account.status"),
    cell: (row) => <StatusBadge status={`requirement.${shownStatus(row)}`} />,
  };
  return (
    <DataTable
      label={t(reader === "agent" ? "nav.requirements" : "nav.myRequirements")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("trade.crop"),
          cell: ({ id, crop, is_sample }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink href={`/requirements/${id}`}>
                {localizeName(crop, locale)}
              </RecordLink>
              {is_sample && <SampleTag />}
            </span>
          ),
        },
        ...(reader === "agent" ? [buyer] : []),
        {
          header: t("requirements.town"),
          cell: ({ town }) => localizeName(town, locale),
        },
        {
          header: t("requirements.remaining"),
          isNumber: true,
          cell: ({ quantity_remaining_kg, display_unit }) => (
            <Quantity quantityKg={quantity_remaining_kg ?? 0} unit={display_unit} />
          ),
        },
        {
          header: t("requirements.minGrade"),
          cell: ({ min_grade }) => <bdi lang="en">{min_grade}</bdi>,
        },
        {
          header: t("requirements.offeredPrice"),
          isNumber: true,
          cell: ({ offered_price_per_kg, display_unit }) => (
            <PriceRate pricePerKg={offered_price_per_kg} unit={display_unit} />
          ),
        },
        {
          header: t("requirements.deadline"),
          cell: ({ purchase_deadline }) => <DateText value={purchase_deadline} />,
        },
        ...(reader === "buyer" ? [status] : []),
      ]}
    />
  );
}
