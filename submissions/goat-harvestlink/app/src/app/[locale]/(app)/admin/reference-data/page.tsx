import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { DateText } from "@/components/shared/DateText";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AssumptionsForm } from "@/features/admin/components/AssumptionsForm";
import { CropForm } from "@/features/admin/components/CropForm";
import { CropTable, TownTable } from "@/features/admin/components/ReferenceTables";
import { TownForm } from "@/features/admin/components/TownForm";
import { getAssumptions, listCrops, listTowns } from "@/features/admin/queries";
import { referenceSections, referenceSectionSchema } from "@/features/admin/schema";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth/session";

const pathname = "/admin/reference-data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("referenceData") };
}

/** From the address: `edit` holds a code, `add` opens an empty form. */
type FormRequest = { edit?: string; isNew: boolean };

async function AddLink({ section }: { section: "towns" | "crops" }) {
  const t = await getTranslations("admin.reference");
  return (
    <Button asChild className="self-start">
      <Link href={{ pathname, query: { section, add: "1" } }}>{t(`add.${section}`)}</Link>
    </Button>
  );
}

async function FormHeading({
  name,
  section,
}: {
  name?: string;
  section: "towns" | "crops";
}) {
  const t = await getTranslations("admin.reference");
  return (
    <h2 className="text-lg font-semibold">
      {name ? t("editNamed", { name }) : t(`add.${section}`)}
    </h2>
  );
}

async function Towns({ edit, isNew }: FormRequest) {
  const towns = await listTowns();
  const town = towns.find(({ code }) => code === edit);
  if (edit && !town) notFound();
  if (town || isNew) {
    return (
      <>
        <FormHeading name={town?.name_en} section="towns" />
        <TownForm key={town?.code ?? "new"} town={town} />
      </>
    );
  }
  return (
    <>
      <AddLink section="towns" />
      <TownTable towns={towns} />
    </>
  );
}

async function Crops({ edit, isNew }: FormRequest) {
  const crops = await listCrops();
  const crop = crops.find(({ code }) => code === edit);
  if (edit && !crop) notFound();
  if (crop || isNew) {
    return (
      <>
        <FormHeading name={crop?.name_en} section="crops" />
        <CropForm key={crop?.code ?? "new"} crop={crop} />
      </>
    );
  }
  return (
    <>
      <AddLink section="crops" />
      <CropTable crops={crops} />
    </>
  );
}

async function CostAssumptions() {
  const [t, assumptions] = await Promise.all([
    getTranslations("admin.assumptions"),
    getAssumptions(),
  ]);
  return (
    <>
      <p className="max-w-prose text-muted-foreground">{t("intro")}</p>
      <p className="text-sm text-muted-foreground">
        {t.rich("updated", {
          date: () => <DateText value={assumptions.updated_at} showTime />,
        })}
      </p>
      <AssumptionsForm assumptions={assumptions} />
    </>
  );
}

type Search = PageProps<"/[locale]/admin/reference-data">["searchParams"];

async function ReferenceData({ searchParams }: { searchParams: Search }) {
  await requirePageRole("admin");
  const [t, params] = await Promise.all([
    getTranslations("admin.reference"),
    searchParams,
  ]);
  const section = referenceSectionSchema.parse(params.section);
  const form: FormRequest = {
    edit: typeof params.edit === "string" ? params.edit : undefined,
    isNew: params.add === "1",
  };

  return (
    <>
      <LinkTabs
        label={t("title")}
        current={section}
        tabs={referenceSections.map((key) => ({
          key,
          label: t(`sections.${key}`),
          href: { pathname, query: { section: key } },
        }))}
      />
      {section === "towns" && <Towns {...form} />}
      {section === "crops" && <Crops {...form} />}
      {section === "assumptions" && <CostAssumptions />}
    </>
  );
}

export default async function ReferenceDataPage({
  searchParams,
}: PageProps<"/[locale]/admin/reference-data">) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("nav.referenceData")}
        description={t("admin.reference.intro")}
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <ReferenceData searchParams={searchParams} />
      </Suspense>
    </>
  );
}
