import { Wheat } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { figure } from "@/components/shared/figure";
import { PageHeader } from "@/components/shared/PageHeader";
import { PriceRate } from "@/components/shared/PriceRate";
import { Quantity } from "@/components/shared/Quantity";
import { QuantityShare } from "@/components/shared/QuantityShare";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DealsOf } from "@/features/matches/components/DealsOf";
import { localizeName } from "@/features/reference/queries";
import { RequirementActions } from "@/features/requirements/components/RequirementActions";
import { getRequirement } from "@/features/requirements/queries";
import { ANY_LOT_KG, shownStatus } from "@/features/requirements/schema";
import { Link } from "@/i18n/navigation";
import { requirePageMember } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("requirements");
  return { title: t("requirement") };
}

type Props = PageProps<"/[locale]/requirements/[id]">;

async function RequirementDetails({ params }: Pick<Props, "params">) {
  const { organization } = await requirePageMember("buyer", "agent");
  const [t, locale, { id }] = await Promise.all([getTranslations(), getLocale(), params]);
  const requirement = await getRequirement(id);
  if (!requirement) notFound();
  const unit = requirement.display_unit;
  const status = shownStatus(requirement);
  const isOwn = requirement.buyer.id === organization.id;

  return (
    <>
      <PageHeader
        title={localizeName(requirement.crop, locale)}
        back={{
          href: "/requirements",
          label: t(isOwn ? "nav.myRequirements" : "nav.requirements"),
        }}
        description={isOwn ? undefined : requirement.buyer.name}
        action={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={`requirement.${status}`} />
            {requirement.is_sample && <SampleTag />}
          </span>
        }
      />
      <ApprovalNotice status={organization.status} />
      {isOwn && status === "expired" && (
        <p className="rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
          {t("requirements.expiredText")}
        </p>
      )}
      {isOwn && organization.status === "approved" && (
        <div className="flex flex-wrap items-start gap-2">
          {status === "open" && (
            <Button asChild>
              <Link href={{ pathname: "/harvests", query: { requirement: id } }}>
                <Wheat aria-hidden />
                {t("market.see")}
              </Link>
            </Button>
          )}
          <RequirementActions id={requirement.id} status={status} />
        </div>
      )}
      <QuantityShare
        totalKg={requirement.quantity_required_kg}
        openLabel={t("requirements.remaining")}
        committedKg={requirement.quantity_committed_kg}
        unit={unit}
      />
      <DetailList
        details={[
          {
            label: t("requirements.quantity"),
            value: (
              <ConvertedQuantity
                quantityKg={requirement.quantity_required_kg}
                unit={unit}
              />
            ),
          },
          {
            label: t("requirements.minLotTitle"),
            value:
              requirement.min_lot_kg <= ANY_LOT_KG ? (
                t("requirements.anyQuantity")
              ) : (
                <Quantity quantityKg={requirement.min_lot_kg} unit={unit} />
              ),
          },
          {
            label: t("requirements.minGrade"),
            value: t(`trade.gradeNames.${requirement.min_grade}`),
          },
          {
            label: t("requirements.offeredPrice"),
            value: (
              <PriceRate pricePerKg={requirement.offered_price_per_kg} unit={unit} />
            ),
          },
          {
            label: t("requirements.town"),
            value: localizeName(requirement.town, locale),
          },
          {
            label: t("requirements.delivery"),
            value: t(`requirements.deliveryModes.${requirement.delivery_mode}`),
          },
          {
            label: t("requirements.maxDistanceTitle"),
            value:
              requirement.max_distance_km === null
                ? t("requirements.anyDistance")
                : t.rich("requirements.kilometres", {
                    value: requirement.max_distance_km,
                    n: figure,
                  }),
          },
          {
            label: t("requirements.neededFrom"),
            value: <DateText value={requirement.needed_from} />,
          },
          {
            label: t("requirements.deadline"),
            value: <DateText value={requirement.purchase_deadline} />,
          },
          {
            label: t("trade.notesTitle"),
            value: requirement.notes && <span dir="auto">{requirement.notes}</span>,
          },
        ]}
      />
      {isOwn && (
        <DealsOf
          reader={{ role: "buyer", organizationId: organization.id }}
          record={{ requirementId: id }}
        />
      )}
    </>
  );
}

export default function RequirementPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <RequirementDetails params={params} />
    </Suspense>
  );
}
