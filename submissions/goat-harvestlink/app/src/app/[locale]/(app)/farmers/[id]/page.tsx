import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { DetailList } from "@/components/shared/DetailList";
import { figure } from "@/components/shared/figure";
import { PageHeader } from "@/components/shared/PageHeader";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmForm } from "@/features/farmers/components/EditForms";
import { ArchiveFarmerButton, FarmList } from "@/features/farmers/components/FarmList";
import { getFarmer, type Farm, type Farmer } from "@/features/farmers/queries";
import {
  getReferenceData,
  localizeName,
  toChoices,
  withCurrent,
} from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import { localeNames } from "@/i18n/routing";
import { requirePageMember } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farmers");
  return { title: t("farmer") };
}

async function EditFarm({ farmer, farm }: { farmer: Farmer; farm?: Farm }) {
  const [t, locale, { towns }] = await Promise.all([
    getTranslations("farmers"),
    getLocale(),
    getReferenceData(),
  ]);
  return (
    <>
      <PageHeader
        title={t(farm ? "editFarm" : "addFarm")}
        description={farmer.full_name}
      />
      <FarmForm
        key={farm ? farm.id + farm.updated_at : `new-${farmer.farms.length}`}
        farmerId={farmer.id}
        farm={farm}
        towns={toChoices(withCurrent(towns, farm?.location), locale)}
      />
    </>
  );
}

type Props = PageProps<"/[locale]/farmers/[id]">;

/** `?farm=` opens the form for one farm, or for a new one. */
async function FarmerDetails({ params, searchParams }: Props) {
  const { organization } = await requirePageMember("agent");
  const [t, locale, { id }, { farm: farmId }] = await Promise.all([
    getTranslations(),
    getLocale(),
    params,
    searchParams,
  ]);
  const farmer = await getFarmer(id);
  if (!farmer) notFound();
  const canEdit = organization.status === "approved";
  const farms = farmer.farms.filter(({ archived_at }) => !archived_at);

  if (farmId && canEdit) {
    const farm = farms.find((candidate) => candidate.id === farmId);
    if (!farm && farmId !== "new") notFound();
    return <EditFarm farmer={farmer} farm={farm} />;
  }

  const isArchived = farmer.archived_at !== null;
  return (
    <>
      <PageHeader
        title={farmer.full_name}
        back={{ href: "/farmers", label: t("nav.farmers") }}
        description={isArchived ? t("farmers.isArchived") : undefined}
        action={
          farmer.is_sample && (
            <span>
              <SampleTag />
            </span>
          )
        }
      />
      <ApprovalNotice status={organization.status} />
      {canEdit && (
        <div className="flex flex-wrap items-start gap-2">
          {!isArchived && farms[0] && (
            <Button asChild>
              <Link href={{ pathname: "/harvests/new", query: { farm: farms[0].id } }}>
                {t("harvests.new")}
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={`/farmers/${id}/edit`}>{t("common.edit")}</Link>
          </Button>
          <ArchiveFarmerButton id={id} name={farmer.full_name} isArchived={isArchived} />
        </div>
      )}
      <DetailList
        details={[
          {
            label: t("auth.fields.phone"),
            value: farmer.phone && figure(farmer.phone),
          },
          {
            label: t("farmers.language"),
            value: (
              <span lang={farmer.preferred_locale}>
                {localeNames[farmer.preferred_locale]}
              </span>
            ),
          },
          {
            label: t("trade.notesTitle"),
            value: farmer.notes && <span dir="auto">{farmer.notes}</span>,
          },
        ]}
      />
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{t("farmers.farms")}</h2>
        {farms.length > 0 ? (
          <FarmList
            farmerId={id}
            canEdit={canEdit}
            farms={farms.map((farm) => ({
              id: farm.id,
              name: [farm.village, localizeName(farm.location, locale)]
                .filter(Boolean)
                .join(", "),
              area: farm.area_acres,
            }))}
          />
        ) : (
          <p className="text-muted-foreground">{t("farmers.noFarms")}</p>
        )}
        {canEdit && !isArchived && (
          <Button asChild variant="outline" className="self-start">
            <Link href={{ pathname: `/farmers/${id}`, query: { farm: "new" } }}>
              {t("farmers.addFarm")}
            </Link>
          </Button>
        )}
      </section>
      <Link
        href={{ pathname: "/harvests", query: { farmer: id } }}
        className="inline-flex min-h-11 items-center self-start text-primary underline-offset-4 hover:underline"
      >
        {t("farmers.seeHarvests")}
      </Link>
    </>
  );
}

export default function FarmerPage(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <FarmerDetails {...props} />
    </Suspense>
  );
}
