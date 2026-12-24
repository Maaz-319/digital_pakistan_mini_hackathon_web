import { Handshake, Lock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { QuantityShare } from "@/components/shared/QuantityShare";
import { PageHeader } from "@/components/shared/PageHeader";
import { PriceRate } from "@/components/shared/PriceRate";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { HarvestActions } from "@/features/harvests/components/HarvestActions";
import { getHarvest } from "@/features/harvests/queries";
import { shownLotStatus } from "@/features/harvests/schema";
import { DealsOf } from "@/features/matches/components/DealsOf";
import { MarketHarvest } from "@/features/matches/components/MarketHarvest";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import { requirePageMember, type Session } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("harvests");
  return { title: t("harvest") };
}

type Props = PageProps<"/[locale]/harvests/[id]">;

async function HarvestDetails({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { organization, role } = await requirePageMember("agent", "buyer");
  const { id } = await params;
  if (role === "buyer") {
    const { requirement } = await searchParams;
    return (
      <MarketHarvest
        organization={organization}
        id={id}
        requirement={typeof requirement === "string" ? requirement : ""}
      />
    );
  }
  return <OwnHarvest organization={organization} id={id} />;
}

async function OwnHarvest({
  organization,
  id,
}: {
  organization: Session["organization"];
  id: string;
}) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const lot = await getHarvest(organization.id, id);
  if (!lot) notFound();
  const unit = lot.display_unit;
  const status = shownLotStatus(lot);
  const town = localizeName(lot.location, locale);

  return (
    <>
      <PageHeader
        title={localizeName(lot.crop, locale)}
        back={{ href: "/harvests", label: t("nav.harvests") }}
        action={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={`lot.${status}`} />
            {lot.is_sample && <SampleTag />}
          </span>
        }
      />
      <ApprovalNotice status={organization.status} />
      <div className="flex flex-wrap items-start gap-2">
        {status !== "sold" && (
          <Button asChild>
            <Link href={`/harvests/${lot.id}/matches`}>
              <Handshake aria-hidden />
              {t("matching.find")}
            </Link>
          </Button>
        )}
        {organization.status === "approved" && (
          <HarvestActions id={lot.id} status={lot.status} />
        )}
      </div>
      <QuantityShare
        totalKg={lot.quantity_total_kg}
        openLabel={t("trade.quantity")}
        committedKg={lot.quantity_committed_kg}
        unit={unit}
      />
      <DetailList
        details={[
          {
            label: t("trade.total"),
            value: <ConvertedQuantity quantityKg={lot.quantity_total_kg} unit={unit} />,
          },
          { label: t("trade.grade"), value: t(`trade.gradeNames.${lot.grade}`) },
          {
            label: t("trade.harvestDate"),
            value: <DateText value={lot.harvest_date} />,
          },
          {
            label: t("harvests.place"),
            value: <bdi>{[lot.village, town].filter(Boolean).join(", ")}</bdi>,
          },
        ]}
      />
      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Lock aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
          {t("harvests.private")}
        </h2>
        <DetailList
          details={[
            {
              label: t("harvests.farmer"),
              value: (
                <Link
                  href={`/farmers/${lot.farmer.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  <bdi>{lot.farmer.full_name}</bdi>
                </Link>
              ),
            },
            {
              label: t("harvests.minPriceTitle"),
              value:
                lot.minPricePerKg === null ? (
                  t("harvests.noMinPrice")
                ) : (
                  <PriceRate pricePerKg={lot.minPricePerKg} unit={unit} />
                ),
            },
            {
              label: t("trade.notesTitle"),
              value: lot.notes && <span dir="auto">{lot.notes}</span>,
            },
          ]}
        />
      </section>
      <DealsOf
        reader={{ role: "agent", organizationId: organization.id }}
        record={{ lotId: lot.id }}
      />
    </>
  );
}

export default function HarvestPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <HarvestDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}
