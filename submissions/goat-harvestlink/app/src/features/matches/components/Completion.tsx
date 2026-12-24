import { useTranslations } from "next-intl";
import { Quantity } from "@/components/shared/Quantity";
import type { QuantityUnit } from "@/lib/units";
import { CompletionForm } from "./CompletionForm";

type CompletionProps = {
  matchId: string;
  unit: QuantityUnit;
  /** The buyer collects the goods, so there is no load to count. */
  isPickup: boolean;
  deliveredKg: number;
  hasOpenLoads: boolean;
};

/** The last step of a sale. Possible when nothing is on the way any more. */
export function Completion(props: CompletionProps) {
  const { matchId, unit, isPickup, deliveredKg, hasOpenLoads } = props;
  const t = useTranslations("matches.completion");
  const isReady = !hasOpenLoads && (isPickup || deliveredKg > 0);
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t(isReady ? "text" : "wait")}</p>
      </div>
      {deliveredKg > 0 && !isPickup && (
        <p>
          {t.rich("delivered", {
            quantity: () => <Quantity quantityKg={deliveredKg} unit={unit} />,
          })}
        </p>
      )}
      {isReady && <CompletionForm matchId={matchId} unit={unit} isPickup={isPickup} />}
    </section>
  );
}
