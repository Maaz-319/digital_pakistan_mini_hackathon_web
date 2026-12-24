import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { NewFarmer } from "@/features/farmers/components/NewFarmer";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farmers");
  return { title: t("add") };
}

async function Form() {
  await requirePageRole("agent");
  const [locale, { towns }] = await Promise.all([getLocale(), getReferenceData()]);
  return <NewFarmer towns={toChoices(towns, locale)} />;
}

export default async function NewFarmerPage() {
  const t = await getTranslations("farmers");
  return (
    <>
      <PageHeader title={t("add")} description={t("newIntro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form />
      </Suspense>
    </>
  );
}
