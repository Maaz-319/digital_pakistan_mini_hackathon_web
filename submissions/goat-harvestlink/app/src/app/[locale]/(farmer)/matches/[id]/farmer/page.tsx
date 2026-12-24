import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { Suspense } from "react";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentEstimate, getMatch } from "@/features/matches/queries";
import { FarmerOffer } from "@/features/matching/components/FarmerOffer";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requirePageMember } from "@/lib/auth/session";
import { pakistanDay } from "@/lib/dates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farmerView");
  return { title: t("titleOne") };
}

type Props = PageProps<"/[locale]/matches/[id]/farmer">;

async function Offer({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { organization } = await requirePageMember("agent");
  const [t, { id }, { from }] = await Promise.all([
    getTranslations("farmerView"),
    params,
    searchParams,
  ]);
  const match = await getMatch({ role: "agent", organizationId: organization.id }, id);
  // An offer that is already decided has nothing left to ask.
  if (!match || match.status !== "proposed" || match.farmer_decision !== "pending") {
    notFound();
  }
  const current = await getCurrentEstimate(match, {
    quantityKg: match.quantity_kg,
    pricePerKg: match.price_per_kg,
  });
  if (!current) notFound();
  /** The agent's own language, for the way back. */
  const locale = hasLocale(routing.locales, from) ? from : routing.defaultLocale;
  const pathname = `/matches/${id}`;

  return (
    <>
      <h1 className="text-2xl font-semibold">{t("titleOne")}</h1>
      {match.lot.is_sample && <SampleTag />}
      <FarmerOffer
        town={match.requirement.town}
        crop={match.lot.crop}
        neededFrom={match.requirement.needed_from}
        today={pakistanDay()}
        unit={match.lot.display_unit}
        quantityKg={match.quantity_kg}
        estimate={current.estimate}
      />
      <p className="text-lg">{t("estimate")}</p>
      <p className="text-lg font-medium">{t("free")}</p>
      {/* The same size and colour, so that neither answer is pushed. */}
      <div className="grid gap-3 sm:grid-cols-2">
        {(["accepted", "declined"] as const).map((farmer) => (
          <Button key={farmer} asChild variant="outline" className="min-h-16 text-lg">
            <Link
              href={{ pathname, query: { farmer }, hash: "decision" }}
              locale={locale}
            >
              {t(farmer === "accepted" ? "accept" : "decline")}
            </Link>
          </Button>
        ))}
      </div>
      <Button asChild variant="ghost" className="self-start">
        <Link href={pathname} locale={locale}>
          {t("back")}
        </Link>
      </Button>
    </>
  );
}

export default function FarmerMatchPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Offer params={params} searchParams={searchParams} />
    </Suspense>
  );
}
