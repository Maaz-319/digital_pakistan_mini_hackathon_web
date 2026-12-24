import { Building2 } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { OrganizationList } from "@/features/admin/components/OrganizationList";
import { listOrganizations } from "@/features/admin/queries";
import { organizationFilterSchema } from "@/features/admin/schema";
import { requirePageRole } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

const pathname = "/admin/organizations";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("organizations") };
}

type Search = PageProps<"/[locale]/admin/organizations">["searchParams"];

async function Organizations({ searchParams }: { searchParams: Search }) {
  await requirePageRole("admin");
  const [t, params] = await Promise.all([getTranslations(), searchParams]);
  const status = organizationFilterSchema.parse(params.status);
  const page = pageSchema.parse(params.page);
  const { rows, pageCount } = await listOrganizations(status, page);

  return (
    <>
      <LinkTabs
        label={t("account.status")}
        current={status}
        tabs={(["pending", "approved", "suspended"] as const).map((key) => ({
          key,
          label: t(`status.organization.${key}`),
          href: { pathname, query: { status: key } },
        }))}
      />
      {rows.length > 0 ? (
        <OrganizationList rows={rows} />
      ) : (
        <EmptyState
          icon={Building2}
          title={t(`admin.organizations.empty.${status}`)}
          description={t("admin.organizations.emptyText")}
        />
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        pathname={pathname}
        query={{ status }}
      />
    </>
  );
}

export default async function OrganizationsPage({
  searchParams,
}: PageProps<"/[locale]/admin/organizations">) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("nav.organizations")}
        description={t("admin.organizations.intro")}
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Organizations searchParams={searchParams} />
      </Suspense>
    </>
  );
}
