import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { DateText } from "@/components/shared/DateText";
import { DetailList } from "@/components/shared/DetailList";
import { PageHeader } from "@/components/shared/PageHeader";
import { SampleTag } from "@/components/shared/SampleTag";
import { Stepper } from "@/components/shared/Stepper";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { localizeName } from "@/features/reference/queries";
import { NextStep } from "@/features/shipments/components/NextStep";
import { ReasonDialog } from "@/features/shipments/components/ReasonDialog";
import { ShipmentTimeline } from "@/features/shipments/components/ShipmentTimeline";
import { VehicleOptions } from "@/features/shipments/components/VehicleOptions";
import {
  getRegistration,
  getShipment,
  isSampleShipment,
  listShipmentEvents,
  listVehicleOptions,
  wasOwnShipment,
  type ShipmentReader,
} from "@/features/shipments/queries";
import { Link } from "@/i18n/navigation";
import { requirePageMember } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("shipments");
  return { title: t("load") };
}

type Props = PageProps<"/[locale]/shipments/[id]">;

function Phone({ number }: { number: string }) {
  return (
    <a
      href={`tel:${number}`}
      className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
    >
      <bdi dir="ltr">{number}</bdi>
    </a>
  );
}

/** The goods went to another vehicle. An old message may still lead here. */
async function NotYours() {
  const t = await getTranslations("shipments.gone");
  return (
    <>
      <PageHeader title={t("title")} description={t("text")} />
      <Button asChild className="self-start">
        <Link href="/shipments">{t("back")}</Link>
      </Button>
    </>
  );
}

const shipmentSteps = ["pending", "assigned", "in_transit", "delivered"] as const;

async function ShipmentDetails({ params }: Pick<Props, "params">) {
  const session = await requirePageMember("agent", "buyer", "transport_provider");
  const { organization } = session;
  // requirePageMember() sends every other role away.
  const role = session.role as ShipmentReader["role"];
  const [t, locale, { id }] = await Promise.all([getTranslations(), getLocale(), params]);
  const shipment = await getShipment({ role, organizationId: organization.id }, id);
  if (!shipment) {
    if (role === "transport_provider" && (await wasOwnShipment(organization.id, id))) {
      return <NotYours />;
    }
    notFound();
  }
  const { status, leg, quantity_kg, delivered_kg, match_id, carrier, agent } = shipment;
  const unit = shipment.lot?.display_unit ?? "maund";
  const registration = getRegistration(shipment);
  const canAct = organization.status === "approved" && role !== "buyer";
  const isAgent = role === "agent";
  const [events, options] = await Promise.all([
    listShipmentEvents(id),
    canAct && isAgent && status === "pending" ? listVehicleOptions(shipment) : null,
  ]);
  const contact = isAgent ? carrier : agent;

  return (
    <>
      <PageHeader
        title={t("shipments.fromTo", {
          from: localizeName(shipment.origin, locale),
          to: localizeName(shipment.destination, locale),
        })}
        description={t(`shipments.legs.${leg}`)}
        back={{ href: "/shipments", label: t("nav.shipments") }}
        action={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={`shipment.${status}`} />
            {isSampleShipment(shipment) && <SampleTag />}
          </span>
        }
      />
      <ApprovalNotice status={organization.status} />
      {status !== "cancelled" && (
        <Stepper
          label={t("account.status")}
          steps={shipmentSteps.map((step) => t(`status.shipment.${step}`))}
          current={
            status === "delivered" ? shipmentSteps.length : shipmentSteps.indexOf(status)
          }
        />
      )}
      {canAct && (status === "assigned" || status === "in_transit") && (
        <section className="panel flex flex-col gap-4 border-s-4 border-s-primary p-4 md:p-6">
          <div>
            <h2 className="text-lg font-semibold">{t("shipments.next.title")}</h2>
            <p className="text-sm text-muted-foreground">
              {t(`shipments.next.${status}`)}
            </p>
          </div>
          <NextStep
            key={status}
            shipmentId={id}
            status={status}
            loadedKg={quantity_kg}
            unit={unit}
          />
        </section>
      )}
      <DetailList
        details={[
          { label: t("trade.crop"), value: localizeName(shipment.crop, locale) },
          {
            label: t("shipments.quantity"),
            value: <ConvertedQuantity quantityKg={quantity_kg} unit={unit} />,
          },
          ...(delivered_kg === null
            ? []
            : [
                {
                  label: t("shipments.delivered"),
                  value: <ConvertedQuantity quantityKg={delivered_kg} unit={unit} />,
                },
              ]),
          ...(shipment.booking?.facility
            ? [
                {
                  label: t("storage.bookings.facility"),
                  value: <bdi>{shipment.booking.facility.name}</bdi>,
                },
              ]
            : []),
          {
            label: t("shipments.pickup"),
            value: <DateText value={shipment.pickup_date} />,
          },
          {
            label: t("shipments.vehicle"),
            value: registration && <bdi dir="ltr">{registration}</bdi>,
          },
          {
            label: t(isAgent ? "shipments.carrier" : "matches.agent"),
            value: contact && <bdi>{contact.name}</bdi>,
          },
          {
            label: t("shipments.phone"),
            value: contact?.contact_phone && <Phone number={contact.contact_phone} />,
          },
        ]}
      />
      {options && (
        <VehicleOptions shipmentId={id} quantityKg={quantity_kg} options={options} />
      )}
      {canAct && (status === "pending" || status === "assigned") && (
        <div className="flex flex-wrap gap-2">
          {status === "assigned" && (
            <ReasonDialog shipmentId={id} step={isAgent ? "swap" : "decline"} />
          )}
          {isAgent && <ReasonDialog shipmentId={id} step="cancel" />}
        </div>
      )}
      <ShipmentTimeline rows={events} role={role} />
      {match_id && role !== "transport_provider" && (
        <Button asChild variant="outline" className="self-start">
          <Link href={`/matches/${match_id}`}>{t("shipments.openSale")}</Link>
        </Button>
      )}
    </>
  );
}

export default function ShipmentPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <ShipmentDetails params={params} />
    </Suspense>
  );
}
