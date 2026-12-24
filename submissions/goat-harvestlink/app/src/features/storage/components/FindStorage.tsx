import { Warehouse } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { DataTable } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { EmptyState } from "@/components/shared/EmptyState";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { Button } from "@/components/ui/button";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import type { Session } from "@/lib/auth/session";
import { roundRupees } from "@/lib/money";
import { toFieldValue, toKilograms } from "@/lib/units";
import {
  getStorageNeed,
  listStorable,
  listSuitableStores,
  type StorableItem,
  type StorageNeed,
} from "../queries";
import { planSchema, targetSchema, type Target } from "../schema";
import { Charge } from "./Charge";
import { PlanForm } from "./PlanForm";
import { RequestButton } from "./RequestButton";
import { StorageTabs } from "./StorageTabs";

type Search = Record<string, string | string[] | undefined>;
const toAddress = ({ kind, id }: Target) => `${kind}:${id}`;

async function Choices({ items }: { items: StorableItem[] }) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const sales = items.filter(({ sale }) => sale);
  const harvests = items.filter(({ sale }) => !sale);
  const crop = {
    header: t("trade.crop"),
    cell: (item: StorableItem) => (
      <span className="inline-flex flex-wrap items-center gap-2">
        <RecordLink
          href={{ pathname: "/storage", query: { for: toAddress(item.target) } }}
        >
          {localizeName(item.crop, locale)}
        </RecordLink>
        {item.isSample && <SampleTag />}
      </span>
    ),
  };
  const town = {
    header: t("auth.fields.town"),
    cell: (item: StorableItem) => localizeName(item.town, locale),
  };
  const quantity = {
    header: t("storage.bookings.quantity"),
    isNumber: true,
    cell: (item: StorableItem) => (
      <Quantity quantityKg={item.quantityKg} unit={item.unit} />
    ),
  };
  return (
    <>
      {sales.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("storage.find.sales")}</h2>
          <DataTable
            label={t("storage.find.sales")}
            rows={sales}
            rowKey={({ target }) => target.id}
            columns={[
              crop,
              {
                header: t("roles.buyer"),
                cell: ({ sale }) => <bdi>{sale?.buyer ?? t("matches.removed")}</bdi>,
              },
              town,
              quantity,
              {
                header: t("requirements.neededFrom"),
                cell: ({ sale }) => sale && <DateText value={sale.neededFrom} />,
              },
            ]}
          />
        </section>
      )}
      {harvests.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("storage.find.harvests")}</h2>
          <DataTable
            label={t("storage.find.harvests")}
            rows={harvests}
            rowKey={({ target }) => target.id}
            columns={[crop, town, quantity]}
          />
        </section>
      )}
    </>
  );
}

async function Stores({
  need,
  plan,
  canRequest,
}: {
  need: StorageNeed;
  plan: { quantityKg: number; from: string; until: string };
  canRequest: boolean;
}) {
  const [t, locale, stores] = await Promise.all([
    getTranslations(),
    getLocale(),
    listSuitableStores(need, plan),
  ]);
  if (stores.length === 0) {
    return (
      <EmptyState
        icon={Warehouse}
        title={t("storage.find.none")}
        description={t("storage.find.noneText")}
      />
    );
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("storage.find.order")}</p>
      <ul className="flex flex-col gap-4">
        {stores.map(({ facility, days, transport, storage }) => (
          <li key={facility.id} className="flex flex-col gap-4 panel p-4 md:p-6">
            <div>
              <h2 className="text-lg font-semibold">
                <bdi>{facility.name}</bdi>
              </h2>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{localizeName(facility.town, locale)}</span>
                <span>{t(`storageTypes.${facility.storage_type}`)}</span>
                {facility.is_sample && <SampleTag />}
              </p>
            </div>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: t("storage.capacity.free"),
                  value: (
                    <Quantity
                      quantityKg={facility.capacity_available_kg ?? 0}
                      unit="tonne"
                    />
                  ),
                },
                {
                  label: t("storage.facilities.charge"),
                  value: <Charge ratePerKgDay={facility.rate_per_kg_day} />,
                },
                {
                  label: t("storage.facilities.phone"),
                  value: facility.contact_phone ? (
                    <bdi dir="ltr">{facility.contact_phone}</bdi>
                  ) : (
                    "–"
                  ),
                },
                {
                  label: t("storage.find.cost", { days }),
                  value: (
                    <EstimateLabel kind="estimate">
                      <Money amount={storage} />
                    </EstimateLabel>
                  ),
                },
                {
                  label: t(
                    need.destination && !need.destination.isPickup
                      ? "storage.find.transportSale"
                      : "storage.find.transportHarvest",
                  ),
                  value: (
                    <EstimateLabel kind="estimate">
                      <Money amount={transport} />
                    </EstimateLabel>
                  ),
                },
                {
                  label: t("storage.find.sum"),
                  value: (
                    <EstimateLabel kind="estimate">
                      <Money amount={roundRupees(storage + transport)} />
                    </EstimateLabel>
                  ),
                },
              ].map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {canRequest && (
              <div className="flex">
                <RequestButton
                  // Another plan is another request, with its own id.
                  key={`${plan.quantityKg} ${plan.from} ${plan.until}`}
                  facility={{ id: facility.id, name: facility.name }}
                  lotId={need.lot.id}
                  matchId={need.matchId}
                  {...plan}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The agent's view of /storage, US-41. */
export async function FindStorage({
  organization,
  search,
}: {
  organization: Session["organization"];
  search: Search;
}) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const target = targetSchema.parse(search.for ?? null);
  const header = (
    <>
      <PageHeader title={t("storage.tabs.find")} description={t("storage.find.intro")} />
      <ApprovalNotice status={organization.status} />
      <StorageTabs role="agent" current="first" />
    </>
  );
  if (!target) {
    const items = await listStorable(organization.id);
    return (
      <>
        {header}
        {items.length > 0 ? (
          <Choices items={items} />
        ) : (
          <EmptyState
            icon={Warehouse}
            title={t("storage.find.empty")}
            description={t("storage.find.emptyText")}
          />
        )}
      </>
    );
  }

  const need = await getStorageNeed(organization.id, target);
  if (!need) notFound();
  const { lot, sale } = need;
  const parsed = planSchema.safeParse(search);
  const isBooked = need.quantityKg <= 0;
  const plan = parsed.success
    ? {
        quantityKg: toKilograms(parsed.data.quantity, parsed.data.unit),
        from: parsed.data.from,
        until: parsed.data.until,
      }
    : { quantityKg: need.quantityKg, from: need.from, until: need.until };
  const unit = parsed.success ? parsed.data.unit : lot.unit;

  return (
    <>
      {header}
      <section className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {localizeName(lot.crop, locale)}
          {lot.isSample && <SampleTag />}
        </h2>
        {sale && (
          <p>
            {t.rich("storage.find.forSale", {
              buyer: sale.buyer ?? t("matches.removed"),
              date: () => <DateText value={sale.neededFrom} />,
            })}
          </p>
        )}
        <Button asChild variant="outline" className="mt-2 self-start">
          <Link href="/storage">{t("storage.find.another")}</Link>
        </Button>
      </section>
      {isBooked ? (
        <EmptyState
          icon={Warehouse}
          title={t("storage.find.allBooked")}
          description={t("storage.find.allBookedText")}
          action={
            <Button asChild>
              <Link href="/storage/allocations">{t("storage.tabs.bookings")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <PlanForm
            key={`${toAddress(target)} ${JSON.stringify(plan)} ${unit}`}
            target={toAddress(target)}
            initial={{
              quantity: toFieldValue(plan.quantityKg, unit),
              unit,
              from: plan.from,
              until: plan.until,
            }}
          />
          <Stores
            need={need}
            plan={plan}
            canRequest={organization.status === "approved"}
          />
        </>
      )}
    </>
  );
}
