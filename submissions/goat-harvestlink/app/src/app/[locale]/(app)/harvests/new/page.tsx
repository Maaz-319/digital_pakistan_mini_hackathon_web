import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { listFarmChoices, toFarmChoices } from "@/features/farmers/queries";
import { HarvestForm } from "@/features/harvests/components/HarvestForm";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import { requirePageRole } from "@/lib/auth/session";
import { pakistanDay } from "@/lib/dates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("harvests");
  return { title: t("new") };
}

type Props = PageProps<"/[locale]/harvests/new">;

/** `?farm=` comes from a farmer's page. */
async function Form({ searchParams }: Pick<Props, "searchParams">) {
  await requirePageRole("agent");
  const [locale, params, farms, { crops, towns }] = await Promise.all([
    getLocale(),
    searchParams,
    listFarmChoices(),
    getReferenceData(),
  ]);
  const farm = farms.find(({ id }) => id === params.farm);
  return (
    <HarvestForm
      key={farm?.id ?? "new"}
      farms={toFarmChoices(farms, locale)}
      crops={toChoices(crops, locale)}
      towns={toChoices(towns, locale)}
      initial={{
        farmId: farm?.id ?? "",
        cropCode: "",
        quantity: "",
        unit: "maund",
        grade: "",
        harvestDate: pakistanDay(),
        minPrice: "",
        notes: "",
      }}
    />
  );
}

export default async function NewHarvestPage({ searchParams }: Props) {
  const t = await getTranslations("harvests");
  return (
    <>
      <PageHeader title={t("new")} description={t("newIntro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
