import { Waypoints } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { figure } from "@/components/shared/figure";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { NetworkFilterForm } from "@/features/network/components/NetworkFilterForm";
import { NetworkView } from "@/features/network/components/NetworkView";
import { getNetwork } from "@/features/network/queries";
import { networkFilterSchema } from "@/features/network/schema";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { requirePageSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("network") };
}

type Props = PageProps<"/[locale]/network">;

async function NetworkContent({ searchParams }: Pick<Props, "searchParams">) {
  const session = await requirePageSession();
  const [t, locale, search] = await Promise.all([
    getTranslations(),
    getLocale(),
    searchParams,
  ]);
  const filters = networkFilterSchema.parse(search);
  const [network, { crops }] = await Promise.all([
    getNetwork(session, filters, locale),
    getReferenceData(),
  ]);
  const { nodes, routes, nodeCount } = network;
  const isFiltered = Object.values(filters).some(Boolean);
  const isEmpty = nodes.length === 0 && routes.length === 0;
  return (
    <>
      <ApprovalNotice status={session.organization.status} />
      {(!isEmpty || isFiltered) && (
        <NetworkFilterForm
          key={JSON.stringify(filters)}
          filters={filters}
          isFiltered={isFiltered}
          crops={toChoices(crops, locale)}
        />
      )}
      {isEmpty ? (
        <EmptyState
          icon={Waypoints}
          title={t(isFiltered ? "filters.noMatches" : "network.empty")}
          description={t(isFiltered ? "filters.noMatchesText" : "network.emptyText")}
        />
      ) : (
        <>
          <p>
            {t.rich("network.count", {
              places: nodes.length,
              routes: routes.length,
              n: figure,
            })}
          </p>
          {nodeCount > nodes.length && (
            <p className="rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
              {t.rich("network.limited", {
                shown: nodes.length,
                total: nodeCount,
                n: figure,
              })}
            </p>
          )}
          <NetworkView network={network} />
        </>
      )}
    </>
  );
}

export default async function NetworkPage({ searchParams }: Props) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("nav.network")} description={t("network.intro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <NetworkContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
