import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { VehicleForm } from "@/features/vehicles/components/VehicleForm";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("vehicles");
  return { title: t("new") };
}

async function Form() {
  await requirePageRole("transport_provider");
  const [locale, { towns }] = await Promise.all([getLocale(), getReferenceData()]);
  return (
    <VehicleForm
      towns={toChoices(towns, locale)}
      initial={{
        registration: "",
        type: "",
        capacity: "",
        townCode: "",
        ratePerKm: "",
        baseCharge: "0",
        isRefrigerated: false,
        isAvailable: true,
      }}
    />
  );
}

export default async function NewVehiclePage() {
  const t = await getTranslations("vehicles");
  return (
    <>
      <PageHeader title={t("new")} description={t("newIntro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form />
      </Suspense>
    </>
  );
}
