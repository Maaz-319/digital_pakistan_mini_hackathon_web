import { Wheat } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { figure } from "@/components/shared/figure";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Quantity } from "@/components/shared/Quantity";
import { getReferenceData, localizeName, toChoices } from "@/features/reference/queries";
import type { AppLocale } from "@/i18n/routing";
import type { Session } from "@/lib/auth/session";
import { pageRange, pageSchema, readPage } from "@/lib/pagination";
import { formatQuantity, fromKilograms } from "@/lib/units";
import { codeFilterSchema } from "@/lib/validation";
import { createDistance } from "../engine/distance";
import {
  getAssumptions,
  getOwnTown,
  listLotsForRequirement,
  listMarketLots,
  listOpenRequirements,
  type MarketLot,
  type MarketRequirement,
} from "../queries";
import { MarketFilterForm } from "./MarketFilterForm";
import { MarketList } from "./MarketList";

const pathname = "/harvests";
const searchSchema = z.object({
  requirement: z.uuid().or(z.literal("")).catch(""),
  crop: codeFilterSchema,
});

export type MarketSearch = Record<string, string | string[] | undefined>;

/** "Potato, 250 maund, Lahore" for a list to choose from. */
export async function describeRequirement(
  { crop, remainingKg, town, unit }: MarketRequirement,
  locale: AppLocale,
): Promise<string> {
  const t = await getTranslations();
  const count = fromKilograms(remainingKg, unit);
  return t("market.option", {
    crop: localizeName(crop, locale),
    town: localizeName(town, locale),
    quantity: t.markup(`quantity.${unit}`, {
      value: formatQuantity(count),
      count,
      n: (chunks) => chunks,
    }),
  });
}

/** Distances from the buyer's own town, when no requirement says where to. */
async function withDistance(organizationId: string, lots: MarketLot[]) {
  const [ownTown, assumptions] = await Promise.all([
    getOwnTown(organizationId),
    getAssumptions(),
  ]);
  if (!ownTown) return lots.map((lot) => ({ ...lot, distanceKm: null }));
  const distance = createDistance(
    [ownTown, ...lots.map(({ town }) => town)],
    assumptions,
  );
  return lots.map((lot) => ({
    ...lot,
    distanceKm: distance(ownTown.code, lot.town.code),
  }));
}

/** The buyer's view of /harvests, US-21. */
export async function Market({
  organization,
  search,
}: {
  organization: Session["organization"];
  search: MarketSearch;
}) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const { requirement, crop } = searchSchema.parse(search);
  const page = pageSchema.parse(search.page);
  const [requirements, { crops }, coverage] = await Promise.all([
    listOpenRequirements(organization.id),
    getReferenceData(),
    requirement ? listLotsForRequirement(organization.id, requirement) : null,
  ]);
  const chosen = coverage && requirements.find(({ id }) => id === requirement);
  const options = await Promise.all(
    requirements.map(async (item) => ({
      value: item.id,
      label: await describeRequirement(item, locale),
    })),
  );
  const header = (
    <>
      <PageHeader title={t("nav.availableHarvests")} description={t("market.intro")} />
      <ApprovalNotice status={organization.status} />
      <MarketFilterForm
        key={`${chosen?.id} ${crop}`}
        requirement={chosen?.id ?? ""}
        crop={crop}
        requirements={options}
        crops={toChoices(crops, locale)}
      />
    </>
  );

  if (chosen) {
    return (
      <>
        {header}
        {coverage.lots.length === 0 ? (
          <EmptyState
            icon={Wheat}
            title={t("market.noFit")}
            description={t("market.noFitText")}
          />
        ) : (
          <>
            <p className="font-medium">
              {t.rich("market.coverage", {
                count: coverage.lotCount,
                n: figure,
                covered: () => (
                  <Quantity quantityKg={coverage.coveredKg} unit={chosen.unit} />
                ),
                needed: () => (
                  <Quantity quantityKg={chosen.remainingKg} unit={chosen.unit} />
                ),
              })}
            </p>
            <MarketList rows={coverage.lots} requirementId={chosen.id} />
          </>
        )}
      </>
    );
  }

  const { rows, pageCount } = readPage(await listMarketLots(crop, pageRange(page)));
  return (
    <>
      {header}
      {rows.length > 0 ? (
        <MarketList rows={await withDistance(organization.id, rows)} />
      ) : (
        <EmptyState
          icon={Wheat}
          title={t(crop ? "filters.noMatches" : "market.empty")}
          description={t(crop ? "filters.noMatchesText" : "market.emptyText")}
        />
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        pathname={pathname}
        query={{ crop }}
      />
    </>
  );
}
