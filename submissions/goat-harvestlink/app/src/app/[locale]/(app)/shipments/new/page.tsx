import { Truck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { figure } from "@/components/shared/figure";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { localizeName } from "@/features/reference/queries";
import { LoadForm } from "@/features/shipments/components/LoadForm";
import { countLoads } from "@/features/shipments/plan";
import { getShipmentPlan } from "@/features/shipments/queries";
import { sourceSchema } from "@/features/shipments/schema";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth/session";
import { toFieldValue } from "@/lib/units";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("shipments.plan");
  return { title: t("title") };
}

type Props = PageProps<"/[locale]/shipments/new">;

async function Plan({ searchParams }: Pick<Props, "searchParams">) {
  const { organization } = await requirePageRole("agent");
  const source = sourceSchema.safeParse((await searchParams).for);
  if (!source.success) notFound();
  const [t, locale, plan] = await Promise.all([
    getTranslations("shipments"),
    getLocale(),
    getShipmentPlan(organization.id, source.data),
  ]);
  if (!plan) notFound();
  const { crop, unit, buyer, routes, largestVehicleKg } = plan;
  const back =
    "matchId" in source.data ? `/matches/${source.data.matchId}` : "/storage/allocations";
  return (
    <>
      <PageHeader
        title={t("plan.title")}
        description={
          buyer
            ? t("plan.forSale", { crop: localizeName(crop, locale), buyer })
            : t("plan.forStore", { crop: localizeName(crop, locale) })
        }
        action={plan.isSample && <SampleTag />}
      />
      <ApprovalNotice status={organization.status} />
      <Button asChild variant="outline" className="self-start">
        <Link href={back}>{t("plan.back")}</Link>
      </Button>
      {routes.length === 0 && (
        <EmptyState
          icon={Truck}
          title={t("plan.nothing")}
          description={t("plan.nothingText")}
        />
      )}
      {organization.status === "approved" &&
        routes.map(
          ({ leg, matchId, allocationId, leftKg, from, to, store, pickupDate }) => {
            const loads = countLoads(leftKg, largestVehicleKg);
            const firstKg = loads > 1 ? largestVehicleKg : leftKg;
            const road = t("fromTo", {
              from: localizeName(from, locale),
              to: localizeName(to, locale),
            });
            return (
              <section
                key={`${leg} ${allocationId} ${leftKg}`}
                className="flex max-w-[820px] flex-col gap-4 panel p-4 md:p-6"
              >
                <div>
                  <h2 className="text-lg font-semibold">{t(`legs.${leg}`)}</h2>
                  <p>
                    {road}
                    {store && (
                      <>
                        {" · "}
                        <bdi>{store}</bdi>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t.rich("plan.left", {
                      quantity: () => <Quantity quantityKg={leftKg} unit={unit} />,
                    })}
                  </p>
                </div>
                {loads > 1 && (
                  <p className="rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
                    {t.rich("plan.split", {
                      count: loads,
                      n: figure,
                      largest: () => (
                        <Quantity quantityKg={largestVehicleKg} unit={unit} />
                      ),
                    })}
                  </p>
                )}
                <LoadForm
                  leg={leg}
                  matchId={matchId}
                  allocationId={allocationId}
                  name={`${t(`legs.${leg}`)}: ${road}`}
                  initial={{ quantity: toFieldValue(firstKg, unit), unit, pickupDate }}
                />
              </section>
            );
          },
        )}
    </>
  );
}

export default function NewShipmentPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Plan searchParams={searchParams} />
    </Suspense>
  );
}
