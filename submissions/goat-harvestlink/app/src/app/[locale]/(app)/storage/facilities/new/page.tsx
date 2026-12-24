import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { FacilityForm } from "@/features/storage/components/FacilityForm";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storage.facilities");
  return { title: t("new") };
}

async function Form() {
  await requirePageRole("storage_provider");
  const [locale, { crops, towns }] = await Promise.all([getLocale(), getReferenceData()]);
  return (
    <FacilityForm
      crops={toChoices(crops, locale)}
      towns={toChoices(towns, locale)}
      initial={{
        name: "",
        townCode: "",
        storageType: "",
        crops: [],
        total: "",
        external: "0",
        charge: "",
        phone: "",
        isActive: true,
      }}
    />
  );
}

export default async function NewFacilityPage() {
  const t = await getTranslations("storage.facilities");
  return (
    <>
      <PageHeader title={t("new")} description={t("newIntro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form />
      </Suspense>
    </>
  );
}
