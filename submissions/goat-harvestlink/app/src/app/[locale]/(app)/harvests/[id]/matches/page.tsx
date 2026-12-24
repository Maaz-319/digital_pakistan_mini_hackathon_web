import { Handshake } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { DetailList } from "@/components/shared/DetailList";
import { EmptyState } from "@/components/shared/EmptyState";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProposeButton } from "@/features/matches/components/ProposeButton";
import { BuyerOption } from "@/features/matching/components/BuyerOption";
import { OtherBuyers } from "@/features/matching/components/OtherBuyers";
import { SplitPlan } from "@/features/matching/components/SplitPlan";
import { matchingEngine } from "@/features/matching/engine/engine";
import { getMatchingInput } from "@/features/matching/queries";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import { requirePageMember } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("matching");
  return { title: t("title") };
}

type Props = PageProps<"/[locale]/harvests/[id]/matches">;

async function Buyers({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { organization } = await requirePageMember("agent");
  const [t, locale, { id }, { sort }] = await Promise.all([
    getTranslations(),
    getLocale(),
    params,
    searchParams,
  ]);
  const matching = await getMatchingInput(organization.id, id);
  if (!matching) notFound();
  const { lot, input, buyers, openMatches } = matching;
  const result = matchingEngine.rank(input);
  const byRate = sort === "rate";
  const options = byRate
    ? result.options.toSorted((a, b) => b.estimate.netPerKg - a.estimate.netPerKg)
    : result.options;
  const highestPrice = Math.max(...options.map(({ estimate }) => estimate.pricePerKg));
  const towns = new Map([...buyers.values()].map(({ town }) => [town.code, town]));
  const isPublished = lot.status === "available";
  const canPropose = isPublished && organization.status === "approved";
  const farmerView = `/harvests/${id}/matches/farmer`;
  const pathname = `/harvests/${id}/matches`;

  return (
    <>
      <PageHeader
        title={t("matching.title")}
        back={{ href: `/harvests/${id}`, label: localizeName(lot.crop, locale) }}
        description={t("matching.intro")}
        action={lot.isSample && <SampleTag />}
      />
      <ApprovalNotice status={organization.status} />
      <DetailList
        details={[
          { label: t("trade.crop"), value: localizeName(lot.crop, locale) },
          { label: t("trade.grade"), value: t(`trade.gradeNames.${lot.grade}`) },
          {
            label: t("trade.quantity"),
            value: <Quantity quantityKg={lot.availableKg} unit={lot.unit} />,
          },
          { label: t("auth.fields.town"), value: localizeName(lot.town, locale) },
          { label: t("harvests.farmer"), value: <bdi>{lot.farmer.name}</bdi> },
        ]}
      />
      {!isPublished && (
        <p className="rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
          {t("matching.notPublished")}
        </p>
      )}
      {options.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title={t("matching.empty")}
          description={t(lot.availableKg > 0 ? "matching.emptyText" : "matching.soldOut")}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <LinkTabs
              label={t("matching.sort.label")}
              current={byRate ? "rate" : "total"}
              tabs={[
                { key: "total", label: t("matching.sort.total"), href: pathname },
                {
                  key: "rate",
                  label: t("matching.sort.rate"),
                  href: { pathname, query: { sort: "rate" } },
                },
              ]}
            />
            <Button asChild variant="outline">
              <Link
                href={{ pathname: farmerView, query: { from: locale } }}
                locale={lot.farmer.locale}
              >
                {t("matching.showBest")}
              </Link>
            </Button>
          </div>
          <ol className="flex flex-col gap-4">
            {options.map((option, index) => {
              const buyer = buyers.get(option.requirementId);
              if (!buyer) return null;
              const openMatch = openMatches.get(option.requirementId);
              return (
                <BuyerOption
                  key={option.requirementId}
                  position={index + 1}
                  option={option}
                  buyer={buyer}
                  unit={lot.unit}
                  towns={towns}
                  hasHighestPrice={
                    options.length > 1 && option.estimate.pricePerKg === highestPrice
                  }
                >
                  {openMatch ? (
                    <Button asChild>
                      <Link href={`/matches/${openMatch}`}>
                        {t("matching.openOffer")}
                      </Link>
                    </Button>
                  ) : (
                    canPropose && (
                      <ProposeButton
                        lotId={id}
                        requirementId={option.requirementId}
                        buyer={buyer.name}
                        quantityKg={option.estimate.quantityKg}
                        pricePerKg={option.estimate.pricePerKg}
                      />
                    )
                  )}
                  <Button asChild variant="outline">
                    <Link
                      href={{
                        pathname: farmerView,
                        query: { from: locale, offer: option.requirementId },
                      }}
                      locale={lot.farmer.locale}
                      aria-label={t("matching.showFarmerOf", { buyer: buyer.name })}
                    >
                      {t("matching.showFarmer")}
                    </Link>
                  </Button>
                </BuyerOption>
              );
            })}
          </ol>
          <SplitPlan plan={matchingEngine.split(input)} buyers={buyers} unit={lot.unit} />
        </>
      )}
      <OtherBuyers result={result} buyers={buyers} unit={lot.unit} />
    </>
  );
}

export default function HarvestMatchesPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Buyers params={params} searchParams={searchParams} />
    </Suspense>
  );
}
