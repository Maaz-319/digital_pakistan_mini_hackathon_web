import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { localizeName } from "@/features/reference/queries";
import type { Match, Reader } from "../queries";

export function MatchList({ rows, role }: { rows: Match[]; role: Reader["role"] }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <DataTable
      label={t("nav.matches")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("trade.crop"),
          cell: ({ id, lot }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <RecordLink href={`/matches/${id}`}>
                {localizeName(lot.crop, locale)}
              </RecordLink>
              {lot.is_sample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t(role === "agent" ? "matches.buyer" : "matches.agent"),
          cell: ({ buyer, agent }) => (
            <bdi>{(role === "agent" ? buyer : agent)?.name ?? t("matches.removed")}</bdi>
          ),
        },
        {
          header: t("matches.quantity"),
          isNumber: true,
          cell: ({ quantity_kg, lot }) => (
            <Quantity quantityKg={quantity_kg} unit={lot.display_unit} />
          ),
        },
        {
          header: t("matches.price"),
          isNumber: true,
          cell: ({ price_per_kg, lot }) => (
            <PriceRate pricePerKg={price_per_kg} unit={lot.display_unit} />
          ),
        },
        {
          header: t("matches.farmerDecision"),
          cell: ({ farmer_decision }) => (
            <StatusBadge status={`decision.${farmer_decision}`} />
          ),
        },
        {
          header: t("matches.buyerDecision"),
          cell: ({ buyer_decision }) => (
            <StatusBadge status={`decision.${buyer_decision}`} />
          ),
        },
        {
          header: t("account.status"),
          cell: ({ status }) => <StatusBadge status={`match.${status}`} />,
        },
      ]}
    />
  );
}
