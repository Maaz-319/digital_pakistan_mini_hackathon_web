import { User } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterForm } from "@/components/shared/FilterForm";
import { SelectField } from "@/components/shared/form/SelectField";
import { TextField } from "@/components/shared/form/TextField";
import { NewRecordLink } from "@/components/shared/NewRecordLink";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmerList } from "@/features/farmers/components/FarmerList";
import { listFarmers } from "@/features/farmers/queries";
import { farmerFilterSchema } from "@/features/farmers/schema";
import { requirePageMember } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

const pathname = "/farmers";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("farmers") };
}

type Search = PageProps<"/[locale]/farmers">["searchParams"];

async function Farmers({ searchParams }: { searchParams: Search }) {
  const { organization } = await requirePageMember("agent");
  const [t, params] = await Promise.all([getTranslations(), searchParams]);
  const filters = farmerFilterSchema.parse(params);
  const page = pageSchema.parse(params.page);
  const { rows, pageCount } = await listFarmers(filters, page);
  const isFiltered = filters.q !== "" || filters.view !== "active";

  return (
    <>
      <ApprovalNotice status={organization.status} />
      {(rows.length > 0 || isFiltered || page > 1) && (
        <>
          <FilterForm
            key={JSON.stringify(filters)}
            pathname={pathname}
            isFiltered={isFiltered}
          >
            <TextField
              name="q"
              label={t("farmers.name")}
              dir="auto"
              autoComplete="off"
              defaultValue={filters.q}
            />
            <SelectField
              name="view"
              label={t("filters.show")}
              defaultValue={filters.view}
            >
              <option value="active">{t("farmers.views.active")}</option>
              <option value="archived">{t("farmers.views.archived")}</option>
            </SelectField>
          </FilterForm>
        </>
      )}
      {rows.length > 0 && <FarmerList rows={rows} />}
      {rows.length === 0 && (
        <EmptyState
          icon={User}
          title={t(isFiltered ? "filters.noMatches" : "farmers.empty")}
          description={t(isFiltered ? "filters.noMatchesText" : "farmers.emptyText")}
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname={pathname} query={filters} />
    </>
  );
}

export default async function FarmersPage({
  searchParams,
}: PageProps<"/[locale]/farmers">) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("nav.farmers")}
        description={t("farmers.intro")}
        action={<NewRecordLink href="/farmers/new" label={t("farmers.add")} />}
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Farmers searchParams={searchParams} />
      </Suspense>
    </>
  );
}
