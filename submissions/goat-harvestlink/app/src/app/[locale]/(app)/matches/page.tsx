import { Handshake } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MatchList } from "@/features/matches/components/MatchList";
import { listMatches } from "@/features/matches/queries";
import { matchViews, matchViewSchema } from "@/features/matches/schema";
import { Link } from "@/i18n/navigation";
import { requirePageMember } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

const pathname = "/matches";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("matches") };
}

type Search = PageProps<"/[locale]/matches">["searchParams"];

async function Matches({ searchParams }: { searchParams: Search }) {
  const { organization, role } = await requirePageMember("agent", "buyer");
  const [t, params] = await Promise.all([getTranslations(), searchParams]);
  const side = role === "agent" ? "agent" : "buyer";
  const view = matchViewSchema.parse(params.view);
  const page = pageSchema.parse(params.page);
  const { rows, pageCount } = await listMatches(
    { role: side, organizationId: organization.id },
    view,
    page,
  );
  const isAll = view === "all";
  const query: Record<string, string> = isAll ? {} : { view };

  return (
    <>
      <PageHeader title={t("nav.matches")} description={t(`matches.intro.${side}`)} />
      <ApprovalNotice status={organization.status} />
      {(rows.length > 0 || !isAll || page > 1) && (
        <LinkTabs
          label={t("filters.show")}
          current={view}
          tabs={matchViews.map((key) => ({
            key,
            label: t(`matches.views.${key}`),
            href: { pathname, query: key === "all" ? {} : { view: key } },
          }))}
        />
      )}
      {rows.length > 0 ? (
        <MatchList rows={rows} role={side} />
      ) : (
        <EmptyState
          icon={Handshake}
          title={t(isAll ? "matches.empty" : "filters.noMatches")}
          description={t(isAll ? `matches.emptyText.${side}` : "filters.noMatchesText")}
          action={
            isAll && (
              <Button asChild>
                <Link href="/harvests">
                  {t(side === "agent" ? "nav.harvests" : "nav.availableHarvests")}
                </Link>
              </Button>
            )
          }
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname={pathname} query={query} />
    </>
  );
}

export default function MatchesPage({ searchParams }: PageProps<"/[locale]/matches">) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Matches searchParams={searchParams} />
    </Suspense>
  );
}
