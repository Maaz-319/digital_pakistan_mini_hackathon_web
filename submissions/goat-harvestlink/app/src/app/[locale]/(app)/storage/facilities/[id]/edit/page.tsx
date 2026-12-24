import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices, withCurrent } from "@/features/reference/queries";
import { FacilityForm } from "@/features/storage/components/FacilityForm";
import { getFacility } from "@/features/storage/queries";
import { requirePageRole } from "@/lib/auth/session";
import { fromPricePerKg } from "@/lib/money";
import { toFieldValue } from "@/lib/units";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storage.facilities");
  return { title: t("edit") };
}

type Props = PageProps<"/[locale]/storage/facilities/[id]/edit">;

async function Form({ params }: Pick<Props, "params">) {
  const { organization } = await requirePageRole("storage_provider");
  const { id } = await params;
  const [locale, facility, { crops, towns }] = await Promise.all([
    getLocale(),
    getFacility(organization.id, id),
    getReferenceData(),
  ]);
  if (!facility) notFound();
  const cropChoices = facility.crops.reduce(
    (choices, { crop }) => withCurrent(choices, crop),
    crops,
  );
  return (
    <FacilityForm
      key={facility.id + facility.updated_at}
      id={facility.id}
      crops={toChoices(cropChoices, locale)}
      towns={toChoices(withCurrent(towns, facility.town), locale)}
      initial={{
        name: facility.name,
        townCode: facility.town.code,
        storageType: facility.storage_type,
        crops: facility.crops.map(({ crop }) => crop.code),
        total: toFieldValue(facility.capacity_total_kg, "tonne"),
        external: toFieldValue(facility.capacity_external_kg, "tonne"),
        charge: String(fromPricePerKg(facility.rate_per_kg_day, "maund")),
        phone: facility.contact_phone ?? "",
        isActive: facility.status === "active",
      }}
    />
  );
}

export default async function EditFacilityPage({ params }: Props) {
  const t = await getTranslations("storage.facilities");
  return (
    <>
      <PageHeader title={t("edit")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}
