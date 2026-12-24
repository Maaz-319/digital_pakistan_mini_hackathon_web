import { ScrollText } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { AuditLogTable } from "@/features/admin/components/AuditLogTable";
import { listAuditLog } from "@/features/admin/queries";
import { requirePageRole } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.audit");
  return { title: t("title") };
}

type Search = PageProps<"/[locale]/admin/audit-log">["searchParams"];

async function AuditLog({ searchParams }: { searchParams: Search }) {
  await requirePageRole("admin");
  const [t, params] = await Promise.all([getTranslations("admin.audit"), searchParams]);
  const page = pageSchema.parse(params.page);
  const { rows, pageCount } = await listAuditLog(page);

  return (
    <>
      {rows.length > 0 ? (
        <AuditLogTable rows={rows} />
      ) : (
        <EmptyState icon={ScrollText} title={t("empty")} description={t("emptyText")} />
      )}
      <Pagination page={page} pageCount={pageCount} pathname="/admin/audit-log" />
    </>
  );
}

export default async function AuditLogPage({
  searchParams,
}: PageProps<"/[locale]/admin/audit-log">) {
  const t = await getTranslations("admin.audit");
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <AuditLog searchParams={searchParams} />
      </Suspense>
    </>
  );
}
