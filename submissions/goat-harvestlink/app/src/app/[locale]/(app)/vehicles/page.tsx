import { Truck } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewRecordLink } from "@/components/shared/NewRecordLink";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleList } from "@/features/vehicles/components/VehicleList";
import { listVehicles } from "@/features/vehicles/queries";
import { requirePageRole } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("vehicles") };
}

type Props = PageProps<"/[locale]/vehicles">;

async function Vehicles({ searchParams }: Pick<Props, "searchParams">) {
  const { organization } = await requirePageRole("transport_provider");
  const t = await getTranslations("vehicles");
  const page = pageSchema.parse((await searchParams).page);
  const { rows, pageCount } = await listVehicles(organization.id, page);
  const canEdit = organization.status === "approved";
  return (
    <>
      <ApprovalNotice status={organization.status} />
      {rows.length > 0 ? (
        <>
          <VehicleList rows={rows} canEdit={canEdit} />
        </>
      ) : (
        <EmptyState icon={Truck} title={t("empty")} description={t("emptyText")} />
      )}
      <Pagination page={page} pageCount={pageCount} pathname="/vehicles" query={{}} />
    </>
  );
}

export default async function VehiclesPage({ searchParams }: Props) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("nav.vehicles")}
        description={t("vehicles.intro")}
        action={<NewRecordLink href="/vehicles/new" label={t("vehicles.new")} />}
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Vehicles searchParams={searchParams} />
      </Suspense>
    </>
  );
}
