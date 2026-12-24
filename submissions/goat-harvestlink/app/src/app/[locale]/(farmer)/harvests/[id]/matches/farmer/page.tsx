import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { Suspense } from "react";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmerOffer } from "@/features/matching/components/FarmerOffer";
import { matchingEngine } from "@/features/matching/engine/engine";
import { getMatchingInput } from "@/features/matching/queries";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requirePageMember } from "@/lib/auth/session";

/** More would be hard to remember when read aloud. */
const MAX_OPTIONS = 3;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farmerView");
  return { title: t("title") };
}

type Props = PageProps<"/[locale]/harvests/[id]/matches/farmer">;

async function Options({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { organization } = await requirePageMember("agent");
  const [t, { id }, { from, offer }] = await Promise.all([
    getTranslations("farmerView"),
    params,
    searchParams,
  ]);
  const matching = await getMatchingInput(organization.id, id);
  if (!matching) notFound();
  const { lot, input, buyers } = matching;
  const options = matchingEngine
    .rank(input)
    .options.filter(({ requirementId }) => !offer || requirementId === offer)
    .slice(0, MAX_OPTIONS);
  if (options.length === 0) notFound();
  /** The agent's own language, for the way back. */
  const locale = hasLocale(routing.locales, from) ? from : routing.defaultLocale;

  return (
    <>
      <h1 className="text-2xl font-semibold">{t(offer ? "titleOne" : "title")}</h1>
      {lot.isSample && <SampleTag />}
      <ol className="flex flex-col gap-4">
        {options.map(({ requirementId, estimate }) => {
          const buyer = buyers.get(requirementId);
          return (
            buyer && (
              <li key={requirementId}>
                <FarmerOffer
                  town={buyer.town}
                  crop={lot.crop}
                  neededFrom={buyer.neededFrom}
                  today={input.today}
                  unit={lot.unit}
                  quantityKg={estimate.quantityKg}
                  estimate={estimate}
                />
              </li>
            )
          );
        })}
      </ol>
      <p className="text-lg">{t("estimate")}</p>
      <p className="text-lg font-medium">{t("free")}</p>
      <Button asChild variant="outline" className="self-start">
        <Link href={`/harvests/${id}/matches`} locale={locale}>
          {t("back")}
        </Link>
      </Button>
    </>
  );
}

export default function FarmerOptionsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Options params={params} searchParams={searchParams} />
    </Suspense>
  );
}
