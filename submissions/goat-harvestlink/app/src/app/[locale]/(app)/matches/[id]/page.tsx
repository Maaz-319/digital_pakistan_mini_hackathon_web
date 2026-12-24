import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { PriceRate } from "@/components/shared/PriceRate";
import { NextNotice } from "@/components/shared/Notice";
import { SampleTag } from "@/components/shared/SampleTag";
import { Stepper } from "@/components/shared/Stepper";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { BuyerAnswer } from "@/features/matches/components/BuyerAnswer";
import { CancelButton } from "@/features/matches/components/CancelButton";
import { Completion } from "@/features/matches/components/Completion";
import { CounterForm } from "@/features/matches/components/CounterForm";
import { DeliveryFailed } from "@/features/matches/components/DeliveryFailed";
import { FarmerSide } from "@/features/matches/components/FarmerSide";
import { Feedback } from "@/features/matches/components/Feedback";
import { MatchHistory } from "@/features/matches/components/MatchHistory";
import { getMatch, listMatchEvents, type Match } from "@/features/matches/queries";
import { hasArrived, hasDeliveryFailed } from "@/features/matches/result";
import { localizeName } from "@/features/reference/queries";
import { SaleShipments } from "@/features/shipments/components/SaleShipments";
import { listSaleShipments, type Shipment } from "@/features/shipments/queries";
import { SaleStorage } from "@/features/storage/components/SaleStorage";
import { requirePageMember } from "@/lib/auth/session";
import { roundRupees } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("matches");
  return { title: t("match") };
}

type Props = PageProps<"/[locale]/matches/[id]">;

/** What has to happen now, for the reader's own side. */
function nextStep(match: Match, side: "agent" | "buyer", loads: Shipment[]) {
  const { status, farmer_decision, buyer_decision } = match;
  if (status === "confirmed") {
    if (side === "buyer") return "confirmed";
    if (hasDeliveryFailed(loads)) return "failed";
    if (match.requirement.delivery_mode === "buyer_pickup") return "collect";
    return hasArrived(loads, match.quantity_kg) ? "complete" : "deliver";
  }
  if (status !== "proposed") return null;
  if (side === "buyer") return buyer_decision === "pending" ? "buyer" : "waitFarmer";
  if (farmer_decision !== "pending") return "waitBuyer";
  return buyer_decision === "pending" ? "both" : "farmer";
}

const saleSteps = ["offer", "agreement", "delivery", "completed"] as const;

async function MatchDetails({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { organization, role } = await requirePageMember("agent", "buyer");
  const side = role === "agent" ? "agent" : "buyer";
  const [t, locale, { id }, { farmer }] = await Promise.all([
    getTranslations(),
    getLocale(),
    params,
    searchParams,
  ]);
  const match = await getMatch({ role: side, organizationId: organization.id }, id);
  if (!match) notFound();
  const { lot, requirement, status, quantity_kg, price_per_kg } = match;
  const isSale = ["confirmed", "completed", "delivery_failed"].includes(status);
  const [events, shipments] = await Promise.all([
    listMatchEvents(id),
    isSale ? listSaleShipments(id) : [],
  ]);
  const unit = lot.display_unit;
  const isApproved = organization.status === "approved";
  const isOpen = status === "proposed";
  const isPickup = requirement.delivery_mode === "buyer_pickup";
  const active = shipments.filter((load) => load.status !== "cancelled");
  const hasFailed = hasDeliveryFailed(shipments);
  // Goods that left cannot be called back, so the database refuses to cancel.
  const hasLeft = active.some((load) =>
    ["in_transit", "delivered"].includes(load.status),
  );
  const step = nextStep(match, side, shipments);
  // Ended offers have no steps left to show.
  const progress = { proposed: 1, confirmed: 2, completed: saleSteps.length }[
    status as string
  ];
  // The estimate, the farmer's decision or an answer stands beside the terms.
  const hasDecision = side === "agent" || (isOpen && isApproved);
  // Nothing is left to store or to send once the goods have reached the buyer.
  const canArrange =
    side === "agent" && status === "confirmed" && isApproved && step !== "complete";
  const terms = { matchId: id, quantityKg: quantity_kg, pricePerKg: price_per_kg };
  const answer = farmer === "accepted" || farmer === "declined" ? farmer : undefined;
  const termsKey = `${price_per_kg} ${quantity_kg} ${match.farmer_decision}`;

  // What the sale brought takes the place of the estimate.
  const result = status === "completed" && (
    <Feedback
      matchId={id}
      organizationId={organization.id}
      side={side}
      canRate={isApproved}
    />
  );

  return (
    <>
      <PageHeader
        title={localizeName(lot.crop, locale)}
        back={{ href: "/matches", label: t("nav.matches") }}
        description={
          (side === "agent" ? match.buyer : match.agent)?.name ?? t("matches.removed")
        }
        action={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={`match.${status}`} />
            {lot.is_sample && <SampleTag />}
          </span>
        }
      />
      <ApprovalNotice status={organization.status} />
      {progress !== undefined && (
        <Stepper
          label={t("account.status")}
          steps={saleSteps.map((key) => t(`matches.steps.${key}`))}
          current={progress}
        />
      )}
      {step && <NextNotice>{t(`matches.next.${step}`)}</NextNotice>}
      <div
        className={
          hasDecision
            ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
            : "contents"
        }
      >
        <div className={hasDecision ? "min-w-0 lg:order-last" : "contents"}>
          <DetailList
            isNarrow={hasDecision}
            details={[
              {
                label: t("matches.price"),
                value: <PriceRate pricePerKg={price_per_kg} unit={unit} />,
              },
              {
                label: t("matches.quantity"),
                value: <ConvertedQuantity quantityKg={quantity_kg} unit={unit} />,
              },
              {
                label: t("matches.worth"),
                value: <Money amount={roundRupees(price_per_kg * quantity_kg)} />,
              },
              ...(match.delivered_kg === null
                ? []
                : [
                    {
                      label: t("shipments.delivered"),
                      value: (
                        <ConvertedQuantity quantityKg={match.delivered_kg} unit={unit} />
                      ),
                    },
                  ]),
              { label: t("trade.grade"), value: t(`trade.gradeNames.${lot.grade}`) },
              { label: t("matches.from"), value: localizeName(lot.town, locale) },
              { label: t("matches.to"), value: localizeName(requirement.town, locale) },
              {
                label: t("requirements.neededFrom"),
                value: <DateText value={requirement.needed_from} />,
              },
              {
                label: t("matches.farmerDecision"),
                value: <StatusBadge status={`decision.${match.farmer_decision}`} />,
              },
              {
                label: t("matches.buyerDecision"),
                value: <StatusBadge status={`decision.${match.buyer_decision}`} />,
              },
            ]}
          />
        </div>
        {hasDecision && (
          <div className="flex min-w-0 flex-col gap-6">
            {side === "buyer" && isApproved && step === "buyer" && (
              <BuyerAnswer key={termsKey} {...terms} />
            )}
            {side === "agent" && (
              <FarmerSide match={match} canDecide={isApproved} answer={answer} />
            )}
            {result}
            {isOpen && isApproved && (
              <section className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold">{t("matches.counter.title")}</h2>
                <CounterForm key={termsKey} {...terms} role={side} unit={unit} />
              </section>
            )}
          </div>
        )}
      </div>
      {side === "agent" && isSale && (
        <SaleStorage
          organizationId={organization.id}
          matchId={id}
          canArrange={canArrange}
          canAct={isApproved}
        />
      )}
      {isSale && (
        <SaleShipments
          rows={shipments}
          matchId={id}
          role={side}
          isPickup={isPickup}
          canPlan={canArrange}
        />
      )}
      {side === "agent" && status === "confirmed" && isApproved && hasFailed && (
        <DeliveryFailed matchId={id} />
      )}
      {side === "agent" && status === "confirmed" && isApproved && !hasFailed && (
        <Completion
          matchId={id}
          unit={unit}
          isPickup={isPickup}
          deliveredKg={active
            .filter(({ leg }) => leg !== "farm_to_storage")
            .reduce((total, load) => total + (load.delivered_kg ?? 0), 0)}
          hasOpenLoads={active.some((load) => load.status !== "delivered")}
        />
      )}
      {!hasDecision && result}
      <MatchHistory rows={events} unit={unit} />
      {/* A buyer who still has to answer ends the offer with "Decline". */}
      {(isOpen ? step !== "buyer" : status === "confirmed" && !hasLeft) && isApproved && (
        <CancelButton matchId={id} isSale={!isOpen} />
      )}
    </>
  );
}

export default function MatchPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <MatchDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}
