import { Lock } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { Button } from "@/components/ui/button";
import {
  Calculation,
  CostBar,
  NetFigure,
} from "@/features/matching/components/Calculation";
import { Link } from "@/i18n/navigation";
import { getCurrentEstimate, getMatchPrivate, type Match } from "../queries";
import { confirmedResult } from "../result";
import { ResultComparison } from "./ResultComparison";
import { FarmerDecisionForm, type Answer } from "./FarmerDecisionForm";

type FarmerSideProps = {
  match: Match;
  canDecide: boolean;
  /** Pressed in the farmer view. */
  answer?: Answer;
};

/** The private half of an offer. Only rendered for the agent who owns the harvest. */
export async function FarmerSide({ match, canDecide, answer }: FarmerSideProps) {
  const terms = { quantityKg: match.quantity_kg, pricePerKg: match.price_per_kg };
  const mustDecide = match.status === "proposed" && match.farmer_decision === "pending";
  const [t, locale, consent, current] = await Promise.all([
    getTranslations(),
    getLocale(),
    getMatchPrivate(match.id),
    mustDecide ? getCurrentEstimate(match, terms) : null,
  ]);
  const { delivered_kg } = match;
  const result =
    consent.costs && delivered_kg !== null
      ? confirmedResult(delivered_kg, terms.pricePerKg, consent.costs)
      : null;
  const estimate = mustDecide ? (current?.estimate ?? null) : consent.estimate;

  return (
    <>
      {result && <ResultComparison estimate={consent.estimate} result={result} />}
      {/* The comparison already has every figure of the estimate. */}
      {!result && (mustDecide || estimate) && (
        <section className="flex flex-col gap-4 panel p-4 md:p-6">
          <div>
            <h2 className="text-lg font-semibold">{t("matches.estimate.title")}</h2>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
              {t("matches.estimate.private")}
            </p>
          </div>
          {estimate ? (
            <>
              <NetFigure estimate={estimate} />
              <CostBar estimate={estimate} />
              {!mustDecide && <p>{t("matches.estimate.shown")}</p>}
              <Calculation estimate={estimate} />
            </>
          ) : (
            <p>{t("matches.estimate.none")}</p>
          )}
          {mustDecide && current && (
            <Button asChild variant="outline" className="self-start">
              <Link
                href={{
                  pathname: `/matches/${match.id}/farmer`,
                  query: { from: locale },
                }}
                locale={current.lot.farmer.locale}
              >
                {t("matching.showFarmer")}
              </Link>
            </Button>
          )}
        </section>
      )}
      {mustDecide && canDecide && (
        <section id="decision" className="flex scroll-mt-20 flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold">{t("matches.decision.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("matches.decision.text")}</p>
          </div>
          <FarmerDecisionForm
            // Other terms need another decision, so nothing chosen before stays.
            key={`${terms.pricePerKg} ${terms.quantityKg} ${estimate?.net} ${answer}`}
            matchId={match.id}
            {...terms}
            net={estimate?.net ?? null}
            answer={answer}
          />
        </section>
      )}
      {consent.method && consent.recordedAt && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("matches.decision.title")}</h2>
          <DetailList
            details={[
              {
                label: t("matches.farmerDecision"),
                value: t(`status.decision.${match.farmer_decision}`),
              },
              {
                label: t("matches.decision.method"),
                value: t(`matches.decision.methods.${consent.method}`),
              },
              {
                label: t("matches.decision.recorded"),
                value: <DateText value={consent.recordedAt} showTime />,
              },
              {
                label: t("trade.notesTitle"),
                value: consent.note && <span dir="auto">{consent.note}</span>,
              },
            ]}
          />
        </section>
      )}
    </>
  );
}
