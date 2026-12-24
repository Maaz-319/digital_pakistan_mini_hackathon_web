import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { figure } from "@/components/shared/figure";
import { PageHeader } from "@/components/shared/PageHeader";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { describeRequirement } from "@/features/matching/components/Market";
import { createDistance } from "@/features/matching/engine/distance";
import {
  getAssumptions,
  getMarketLot,
  getOwnTown,
  listOpenRequirements,
} from "@/features/matching/queries";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import type { Session } from "@/lib/auth/session";
import { formatQuantity } from "@/lib/units";
import { findOpenMatch } from "../queries";
import { RequestForm, type RequestChoice } from "./RequestForm";

/** One harvest as a buyer sees it, US-21 and US-22. */
export async function MarketHarvest({
  organization,
  id,
  requirement,
}: {
  organization: Session["organization"];
  id: string;
  /** Chosen in the list before. */
  requirement: string;
}) {
  const [t, locale, lot] = await Promise.all([
    getTranslations(),
    getLocale(),
    getMarketLot(id),
  ]);
  if (!lot) notFound();
  const [ownTown, assumptions, requirements, openMatch] = await Promise.all([
    getOwnTown(organization.id),
    getAssumptions(),
    listOpenRequirements(organization.id),
    findOpenMatch(organization.id, id),
  ]);
  const distanceKm =
    ownTown &&
    createDistance([ownTown, lot.town], assumptions)(ownTown.code, lot.town.code);
  const [first, ...others] = await Promise.all(
    requirements
      .filter(({ crop }) => crop.code === lot.crop.code)
      .map(async (item): Promise<RequestChoice> => ({
        requirementId: item.id,
        label: await describeRequirement(item, locale),
        remainingKg: item.remainingKg,
        pricePerKg: item.pricePerKg,
      })),
  );
  const canAsk = organization.status === "approved" && lot.availableKg > 0;

  function renderRequest() {
    if (openMatch) {
      return (
        <>
          <p>{t("market.ask.existing")}</p>
          <Button asChild className="self-start">
            <Link href={`/matches/${openMatch}`}>{t("matching.openOffer")}</Link>
          </Button>
        </>
      );
    }
    if (!first) {
      return (
        <>
          <p>{t("market.ask.none")}</p>
          <Button asChild variant="outline" className="self-start">
            <Link href="/requirements/new">{t("requirements.new")}</Link>
          </Button>
        </>
      );
    }
    return (
      <RequestForm
        lotId={id}
        availableKg={lot?.availableKg ?? 0}
        unit={lot?.unit ?? "maund"}
        choices={[first, ...others]}
        chosenId={requirement}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={localizeName(lot.crop, locale)}
        action={lot.isSample && <SampleTag />}
      />
      <ApprovalNotice status={organization.status} />
      <DetailList
        details={[
          {
            label: t("trade.quantity"),
            value: <ConvertedQuantity quantityKg={lot.availableKg} unit={lot.unit} />,
          },
          { label: t("trade.grade"), value: t(`trade.gradeNames.${lot.grade}`) },
          { label: t("auth.fields.town"), value: localizeName(lot.town, locale) },
          {
            label: t("market.distance"),
            value:
              distanceKm &&
              t.rich("matching.kilometres", {
                value: formatQuantity(distanceKm),
                n: figure,
              }),
          },
          {
            label: t("trade.harvestDate"),
            value: <DateText value={lot.harvestDate} />,
          },
        ]}
      />
      {canAsk && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold">{t("market.ask.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("market.ask.text")}</p>
          </div>
          {renderRequest()}
        </section>
      )}
    </>
  );
}
