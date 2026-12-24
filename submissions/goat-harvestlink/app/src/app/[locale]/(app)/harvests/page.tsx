import { Wheat } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewRecordLink } from "@/components/shared/NewRecordLink";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { listFarmerNames } from "@/features/farmers/queries";
import { HarvestFilterForm } from "@/features/harvests/components/HarvestFilterForm";
import { HarvestList } from "@/features/harvests/components/HarvestList";
import { listHarvests } from "@/features/harvests/queries";
import { harvestFilterSchema } from "@/features/harvests/schema";
import { Market } from "@/features/matching/components/Market";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { requirePageMember, type Session } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

const pathname = "/harvests";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("harvests") };
}

type Search = PageProps<"/[locale]/harvests">["searchParams"];

/** An agent's own harvests, or what a buyer can ask for. */
async function Harvests({ searchParams }: { searchParams: Search }) {
  const { organization, role } = await requirePageMember("agent", "buyer");
  if (role === "buyer") {
    return <Market organization={organization} search={await searchParams} />;
  }
  return <OwnHarvests organization={organization} searchParams={searchParams} />;
}

async function OwnHarvests({
  organization,
  searchParams,
}: {
  organization: Session["organization"];
  searchParams: Search;
}) {
  const [t, locale, params] = await Promise.all([
    getTranslations(),
    getLocale(),
    searchParams,
  ]);
  const filters = harvestFilterSchema.parse(params);
  const page = pageSchema.parse(params.page);
  const [{ rows, pageCount }, farmers, { crops }] = await Promise.all([
    listHarvests(organization.id, filters, page),
    listFarmerNames(),
    getReferenceData(),
  ]);
  const { crop, status, farmer } = filters;
  const isFiltered = Boolean(crop || status || farmer);

  return (
    <>
      <PageHeader
        title={t("nav.harvests")}
        description={t("harvests.intro")}
        action={<NewRecordLink href="/harvests/new" label={t("harvests.new")} />}
      />
      <ApprovalNotice status={organization.status} />
      {(rows.length > 0 || isFiltered || page > 1) && (
        <>
          <HarvestFilterForm
            key={JSON.stringify(filters)}
            filters={filters}
            isFiltered={isFiltered}
            crops={toChoices(crops, locale)}
            farmers={farmers.map(({ id, full_name }) => ({
              value: id,
              label: full_name,
            }))}
          />
        </>
      )}
      {rows.length > 0 && <HarvestList rows={rows} />}
      {rows.length === 0 && (
        <EmptyState
          icon={Wheat}
          title={t(isFiltered ? "filters.noMatches" : "harvests.empty")}
          description={t(isFiltered ? "filters.noMatchesText" : "harvests.emptyText")}
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname={pathname} query={filters} />
    </>
  );
}

export default function HarvestsPage({ searchParams }: PageProps<"/[locale]/harvests">) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Harvests searchParams={searchParams} />
    </Suspense>
  );
}
