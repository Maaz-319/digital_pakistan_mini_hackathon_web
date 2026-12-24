import { ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewRecordLink } from "@/components/shared/NewRecordLink";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { RequirementFilterForm } from "@/features/requirements/components/RequirementFilterForm";
import { RequirementList } from "@/features/requirements/components/RequirementList";
import { listRequirements } from "@/features/requirements/queries";
import { requirementFilterSchema } from "@/features/requirements/schema";
import { requirePageMember } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

const pathname = "/requirements";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("requirements");
  return { title: t("title") };
}

type Search = PageProps<"/[locale]/requirements">["searchParams"];

/** A buyer's own requirements, or for an agent what all buyers need now. */
async function Requirements({ searchParams }: { searchParams: Search }) {
  const { role, organization } = await requirePageMember("buyer", "agent");
  const [t, locale, params] = await Promise.all([
    getTranslations(),
    getLocale(),
    searchParams,
  ]);
  const reader = role === "buyer" ? "buyer" : "agent";
  const parsed = requirementFilterSchema.parse(params);
  const filters = reader === "buyer" ? parsed : { ...parsed, status: "" as const };
  const page = pageSchema.parse(params.page);
  const [{ rows, pageCount }, { crops, towns }] = await Promise.all([
    listRequirements(
      reader === "buyer"
        ? { role: "buyer", organizationId: organization.id }
        : { role: "agent" },
      filters,
      page,
    ),
    getReferenceData(),
  ]);
  const isFiltered = Boolean(filters.crop || filters.town || filters.status);

  return (
    <>
      <PageHeader
        title={t(reader === "buyer" ? "nav.myRequirements" : "nav.requirements")}
        description={t(`requirements.intro.${reader}`)}
        action={
          reader === "buyer" && (
            <NewRecordLink href="/requirements/new" label={t("requirements.new")} />
          )
        }
      />
      <ApprovalNotice status={organization.status} />
      {(rows.length > 0 || isFiltered || page > 1) && (
        <>
          <RequirementFilterForm
            key={JSON.stringify(filters)}
            filters={filters}
            isFiltered={isFiltered}
            hasStatus={reader === "buyer"}
            crops={toChoices(crops, locale)}
            towns={toChoices(towns, locale)}
          />
        </>
      )}
      {rows.length > 0 && <RequirementList rows={rows} reader={reader} />}
      {rows.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={t(isFiltered ? "filters.noMatches" : `requirements.empty.${reader}`)}
          description={t(
            isFiltered ? "filters.noMatchesText" : `requirements.emptyText.${reader}`,
          )}
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname={pathname} query={filters} />
    </>
  );
}

export default function RequirementsPage({
  searchParams,
}: PageProps<"/[locale]/requirements">) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Requirements searchParams={searchParams} />
    </Suspense>
  );
}
