import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { figure } from "@/components/shared/figure";
import { listFeedback, type Feedback as Rating } from "../queries";
import { FeedbackForm } from "./FeedbackForm";

type FeedbackProps = {
  matchId: string;
  organizationId: string;
  side: "agent" | "buyer";
  /** False while the reader's business is suspended. */
  canRate: boolean;
};

function RatingCard({ title, rating }: { title: string; rating: Rating }) {
  const t = useTranslations("matches.feedback");
  return (
    <div className="flex flex-col gap-1 panel p-4">
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <p className="font-medium">
        {t.rich("value", { rating: rating.rating, n: figure })}
      </p>
      {rating.comment && (
        <p dir="auto" className="break-words">
          {rating.comment}
        </p>
      )}
    </div>
  );
}

/** One rating from each side of a completed sale. Both sides can read both, US-54. */
export async function Feedback(props: FeedbackProps) {
  const { matchId, organizationId, side, canRate } = props;
  const [t, ratings] = await Promise.all([
    getTranslations("matches.feedback"),
    listFeedback(matchId),
  ]);
  const own = ratings.find(({ organization_id }) => organization_id === organizationId);
  const other = ratings.find(({ organization_id }) => organization_id !== organizationId);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      {(own || other) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {own && <RatingCard title={t("own")} rating={own} />}
          {other && (
            <RatingCard
              title={t(side === "agent" ? "fromBuyer" : "fromAgent")}
              rating={other}
            />
          )}
        </div>
      )}
      {!own && canRate && <FeedbackForm matchId={matchId} />}
    </section>
  );
}
