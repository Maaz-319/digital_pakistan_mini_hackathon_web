import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, toChoices } from "@/features/reference/queries";
import {
  RequirementForm,
  type RequirementValues,
} from "@/features/requirements/components/RequirementForm";
import { getRequirement } from "@/features/requirements/queries";
import { toCopyValues } from "@/features/requirements/values";
import { requirePageRole } from "@/lib/auth/session";
import { pakistanDay } from "@/lib/dates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("requirements");
  return { title: t("new") };
}

const emptyValues: Omit<RequirementValues, "neededFrom"> = {
  cropCode: "",
  quantity: "",
  unit: "maund",
  minLot: "",
  minGrade: "",
  price: "",
  townCode: "",
  deliveryMode: "delivered",
  maxDistanceKm: "",
  deadline: "",
  notes: "",
};

type Props = PageProps<"/[locale]/requirements/new">;

/** `?copy=` starts with the values of an existing requirement. */
async function Form({ searchParams }: Pick<Props, "searchParams">) {
  await requirePageRole("buyer");
  const [locale, { copy }, { crops, towns }] = await Promise.all([
    getLocale(),
    searchParams,
    getReferenceData(),
  ]);
  const source = typeof copy === "string" ? await getRequirement(copy) : null;
  if (copy && !source) notFound();
  const today = pakistanDay();
  const values = source
    ? toCopyValues(source, today)
    : { ...emptyValues, neededFrom: today };
  // A crop or town that was switched off since cannot be used in a new one.
  const isListed = (items: { code: string }[], code: string) =>
    items.some((item) => item.code === code);
  return (
    <RequirementForm
      key={source?.id ?? "new"}
      crops={toChoices(crops, locale)}
      towns={toChoices(towns, locale)}
      initial={{
        ...values,
        cropCode: isListed(crops, values.cropCode) ? values.cropCode : "",
        townCode: isListed(towns, values.townCode) ? values.townCode : "",
      }}
    />
  );
}

export default async function NewRequirementPage({ searchParams }: Props) {
  const t = await getTranslations("requirements");
  return (
    <>
      <PageHeader title={t("new")} description={t("newIntro")} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
