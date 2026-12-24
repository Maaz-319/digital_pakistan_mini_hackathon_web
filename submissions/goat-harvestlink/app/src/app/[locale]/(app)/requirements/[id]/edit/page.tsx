import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices, withCurrent } from "@/features/reference/queries";
import { RequirementForm } from "@/features/requirements/components/RequirementForm";
import { getRequirement } from "@/features/requirements/queries";
import { toFormValues } from "@/features/requirements/values";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("requirements");
  return { title: t("edit") };
}

type Props = PageProps<"/[locale]/requirements/[id]/edit">;

async function Form({ params }: Pick<Props, "params">) {
  await requirePageRole("buyer");
  const { id } = await params;
  const [locale, requirement, { crops, towns }] = await Promise.all([
    getLocale(),
    getRequirement(id),
    getReferenceData(),
  ]);
  if (!requirement || requirement.status === "closed") notFound();
  return (
    <RequirementForm
      key={requirement.id + requirement.updated_at}
      id={requirement.id}
      initial={toFormValues(requirement)}
      crops={toChoices(withCurrent(crops, requirement.crop), locale)}
      towns={toChoices(withCurrent(towns, requirement.town), locale)}
    />
  );
}

export default async function EditRequirementPage({ params }: Props) {
  const t = await getTranslations("requirements");
  return (
    <>
      <PageHeader title={t("edit")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}
