import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { listFarmChoices, toFarmChoices } from "@/features/farmers/queries";
import { HarvestForm } from "@/features/harvests/components/HarvestForm";
import { getHarvest } from "@/features/harvests/queries";
import { getReferenceData, toChoices, withCurrent } from "@/features/reference/queries";
import { requirePageRole } from "@/lib/auth/session";
import { fromPricePerKg } from "@/lib/money";
import { toFieldValue } from "@/lib/units";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("harvests");
  return { title: t("edit") };
}

type Props = PageProps<"/[locale]/harvests/[id]/edit">;

async function Form({ params }: Pick<Props, "params">) {
  const { organization } = await requirePageRole("agent");
  const { id } = await params;
  const [locale, lot, farms, { crops, towns }] = await Promise.all([
    getLocale(),
    getHarvest(organization.id, id),
    listFarmChoices(),
    getReferenceData(),
  ]);
  if (!lot) notFound();
  const unit = lot.display_unit;
  return (
    <HarvestForm
      key={lot.id + lot.updated_at}
      lot={{ id: lot.id, status: lot.status }}
      farms={toFarmChoices(farms, locale)}
      crops={toChoices(withCurrent(crops, lot.crop), locale)}
      towns={toChoices(towns, locale)}
      initial={{
        // An archived farm cannot be used again, so another one has to be chosen.
        farmId: farms.some((farm) => farm.id === lot.farmId) ? lot.farmId : "",
        cropCode: lot.crop.code,
        quantity: toFieldValue(lot.quantity_total_kg, unit),
        unit,
        grade: lot.grade,
        harvestDate: lot.harvest_date,
        minPrice:
          lot.minPricePerKg === null
            ? ""
            : String(fromPricePerKg(lot.minPricePerKg, unit)),
        notes: lot.notes ?? "",
      }}
    />
  );
}

export default async function EditHarvestPage({ params }: Props) {
  const t = await getTranslations("harvests");
  return (
    <>
      <PageHeader title={t("edit")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}
