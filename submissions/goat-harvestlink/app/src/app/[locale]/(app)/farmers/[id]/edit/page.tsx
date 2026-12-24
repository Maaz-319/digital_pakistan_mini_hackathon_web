import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmerForm } from "@/features/farmers/components/EditForms";
import { getFarmer } from "@/features/farmers/queries";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farmers");
  return { title: t("edit") };
}

type Props = PageProps<"/[locale]/farmers/[id]/edit">;

async function Form({ params }: Pick<Props, "params">) {
  await requirePageRole("agent");
  const { id } = await params;
  const farmer = await getFarmer(id);
  if (!farmer) notFound();
  return <FarmerForm key={farmer.id + farmer.updated_at} farmer={farmer} />;
}

export default async function EditFarmerPage({ params }: Props) {
  const t = await getTranslations("farmers");
  return (
    <>
      <PageHeader title={t("edit")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}
