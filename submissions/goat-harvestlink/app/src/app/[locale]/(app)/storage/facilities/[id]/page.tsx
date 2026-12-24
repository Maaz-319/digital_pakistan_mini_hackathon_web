import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { DetailList } from "@/components/shared/DetailList";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { localizeName } from "@/features/reference/queries";
import { BookingList } from "@/features/storage/components/BookingList";
import { CapacityBar } from "@/features/storage/components/CapacityBar";
import { Charge } from "@/features/storage/components/Charge";
import { getFacility, listBookings } from "@/features/storage/queries";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("storage") };
}

type Props = PageProps<"/[locale]/storage/facilities/[id]">;

async function FacilityDetails({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { organization } = await requirePageRole("storage_provider");
  const [t, locale, { id }, search] = await Promise.all([
    getTranslations(),
    getLocale(),
    params,
    searchParams,
  ]);
  const page = pageSchema.parse(search.page);
  const facility = await getFacility(organization.id, id);
  if (!facility) notFound();
  const { rows, pageCount } = await listBookings(
    { role: "storage_provider", organizationId: organization.id },
    { view: "all", facilityId: id },
    page,
  );
  const isApproved = organization.status === "approved";
  return (
    <>
      <PageHeader
        title={facility.name}
        back={{ href: "/storage", label: t("nav.storage") }}
        action={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={`facility.${facility.status}`} />
            {facility.is_sample && <SampleTag />}
          </span>
        }
      />
      <ApprovalNotice status={organization.status} />
      <section className="flex flex-col gap-4 panel p-4 md:p-6">
        <h2 className="text-lg font-semibold">{t("storage.capacity.title")}</h2>
        <CapacityBar
          totalKg={facility.capacity_total_kg}
          externalKg={facility.capacity_external_kg}
          reservedKg={facility.capacity_reserved_kg}
        />
      </section>
      <DetailList
        details={[
          { label: t("auth.fields.town"), value: localizeName(facility.town, locale) },
          {
            label: t("storage.facilities.type"),
            value: t(`storageTypes.${facility.storage_type}`),
          },
          {
            label: t("storage.facilities.crops"),
            value: (
              <ul className="flex flex-wrap gap-x-3">
                {facility.crops.map(({ crop }) => (
                  <li key={crop.code}>{localizeName(crop, locale)}</li>
                ))}
              </ul>
            ),
          },
          {
            label: t("storage.facilities.charge"),
            value: <Charge ratePerKgDay={facility.rate_per_kg_day} />,
          },
          {
            label: t("storage.facilities.phone"),
            value: facility.contact_phone && (
              <bdi dir="ltr">{facility.contact_phone}</bdi>
            ),
          },
        ]}
      />
      {isApproved && (
        <Button asChild variant="outline" className="self-start">
          <Link href={`/storage/facilities/${id}/edit`}>
            {t("storage.facilities.edit")}
          </Link>
        </Button>
      )}
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{t("storage.facilities.history")}</h2>
        {rows.length > 0 ? (
          <BookingList rows={rows} role="storage_provider" canAct={isApproved} />
        ) : (
          <p>{t("storage.facilities.noHistory")}</p>
        )}
        <Pagination
          page={page}
          pageCount={pageCount}
          pathname={`/storage/facilities/${id}`}
          query={{}}
        />
      </section>
    </>
  );
}

export default function FacilityPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <FacilityDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}
