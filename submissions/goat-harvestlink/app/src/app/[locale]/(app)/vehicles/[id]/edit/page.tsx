import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices, withCurrent } from "@/features/reference/queries";
import { VehicleForm } from "@/features/vehicles/components/VehicleForm";
import { getVehicle } from "@/features/vehicles/queries";
import { requirePageRole } from "@/lib/auth/session";
import { toFieldValue } from "@/lib/units";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vehicles");
  return { title: t("edit") };
}

type Props = PageProps<"/[locale]/vehicles/[id]/edit">;

async function Form({ params }: Pick<Props, "params">) {
  const { organization } = await requirePageRole("transport_provider");
  const { id } = await params;
  const [locale, vehicle, { towns }] = await Promise.all([
    getLocale(),
    getVehicle(organization.id, id),
    getReferenceData(),
  ]);
  if (!vehicle) notFound();
  return (
    <VehicleForm
      key={vehicle.id + vehicle.updated_at}
      id={vehicle.id}
      towns={toChoices(withCurrent(towns, vehicle.base), locale)}
      initial={{
        registration: vehicle.registration_number,
        type: vehicle.vehicle_type,
        capacity: toFieldValue(vehicle.capacity_kg, "tonne"),
        townCode: vehicle.base.code,
        ratePerKm: String(vehicle.rate_per_km),
        baseCharge: String(vehicle.base_charge),
        isRefrigerated: vehicle.is_refrigerated,
        isAvailable: vehicle.status === "available",
      }}
    />
  );
}

export default async function EditVehiclePage({ params }: Props) {
  const t = await getTranslations("vehicles");
  return (
    <>
      <PageHeader title={t("edit")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}
