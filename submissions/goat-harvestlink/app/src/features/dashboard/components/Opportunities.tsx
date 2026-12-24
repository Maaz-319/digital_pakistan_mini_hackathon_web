import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { CostBar } from "@/features/matching/components/Calculation";
import { listOpportunities } from "@/features/matching/opportunities";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import { Section } from "./Section";

/** The agent's latest harvests, each with the buyer that leaves the farmer the most. */
export async function Opportunities({ organizationId }: { organizationId: string }) {
  const [t, locale, rows] = await Promise.all([
    getTranslations(),
    getLocale(),
    listOpportunities(organizationId),
  ]);
  if (rows.length === 0) return null;
  return (
    <Section
      title={t("dashboard.opportunities.title")}
      more={{ href: "/harvests", label: t("dashboard.seeAll") }}
    >
      <ul className="panel divide-y">
        {rows.map(({ lot, best, buyerCount }) => (
          <li key={lot.id} className="relative flex flex-col gap-3 p-4 hover:bg-muted/60">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <Link
                    href={`/harvests/${lot.id}/matches`}
                    className="after:absolute after:inset-0"
                  >
                    {localizeName(lot.crop, locale)}
                    {" · "}
                    <Quantity quantityKg={lot.availableKg} unit={lot.unit} />
                  </Link>
                  {lot.isSample && <SampleTag />}
                </p>
                <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                  {localizeName(lot.town, locale)}
                  {best && (
                    <>
                      <ArrowRight
                        aria-hidden
                        className="size-4 shrink-0 rtl:rotate-180"
                      />
                      <bdi>{best.buyer.name}</bdi>
                      <span>
                        {" · "}
                        {localizeName(best.buyer.town, locale)}
                      </span>
                    </>
                  )}
                </p>
              </div>
              {best ? (
                <div className="sm:text-end">
                  <p className="text-sm text-muted-foreground">{t("matching.net")}</p>
                  <p className="text-lg font-semibold">
                    <EstimateLabel kind="estimate">
                      <Money amount={best.estimate.net} />
                    </EstimateLabel>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("dashboard.opportunities.none")}
                </p>
              )}
            </div>
            {best && (
              <>
                <CostBar estimate={best.estimate} />
                <p className="text-sm text-muted-foreground">
                  {t.rich("dashboard.opportunities.buyers", {
                    count: buyerCount,
                    n: figure,
                  })}
                </p>
              </>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
