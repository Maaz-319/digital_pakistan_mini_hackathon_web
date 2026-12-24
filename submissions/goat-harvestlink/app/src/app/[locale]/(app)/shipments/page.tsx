import { Truck } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ShipmentList } from "@/features/shipments/components/ShipmentList";
import { listShipments, type ShipmentReader } from "@/features/shipments/queries";
import { shipmentViews, shipmentViewSchema } from "@/features/shipments/schema";
import { requirePageMember } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("shipments") };
}

type Props = PageProps<"/[locale]/shipments">;

async function Shipments({ searchParams }: Pick<Props, "searchParams">) {
  const session = await requirePageMember("agent", "buyer", "transport_provider");
  const { organization } = session;
  // requirePageMember() sends every other role away.
  const role = session.role as ShipmentReader["role"];
  const [t, search] = await Promise.all([getTranslations(), searchParams]);
  const view = shipmentViewSchema.parse(search.view);
  const page = pageSchema.parse(search.page);
  const { rows, pageCount } = await listShipments(
    { role, organizationId: organization.id },
    view,
    page,
  );
  const isAll = view === "all";
  return (
    <>
      <PageHeader title={t("nav.shipments")} description={t(`shipments.intro.${role}`)} />
      <ApprovalNotice status={organization.status} />
      {(rows.length > 0 || !isAll || page > 1) && (
        <LinkTabs
          label={t("filters.show")}
          current={view}
          tabs={shipmentViews.map((key) => ({
            key,
            label: t(`shipments.views.${key}`),
            href: { pathname: "/shipments", query: key === "all" ? {} : { view: key } },
          }))}
        />
      )}
      {rows.length > 0 ? (
        <ShipmentList rows={rows} />
      ) : (
        <EmptyState
          icon={Truck}
          title={t(isAll ? "shipments.empty" : "filters.noMatches")}
          description={t(isAll ? `shipments.emptyText.${role}` : "filters.noMatchesText")}
        />
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        pathname="/shipments"
        query={isAll ? {} : { view }}
      />
    </>
  );
}

export default function ShipmentsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Shipments searchParams={searchParams} />
    </Suspense>
  );
}
