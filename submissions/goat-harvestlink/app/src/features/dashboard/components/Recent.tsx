import { Bell, Handshake, Truck, UserCheck, Warehouse } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { DateText } from "@/components/shared/DateText";
import { Quantity } from "@/components/shared/Quantity";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { hasPage } from "@/components/shell/navigation";
import { listMatches } from "@/features/matches/queries";
import { toNotificationCode } from "@/features/notifications/codes";
import { getNotifications } from "@/features/notifications/queries";
import { localizeName } from "@/features/reference/queries";
import { listShipments } from "@/features/shipments/queries";
import { Link } from "@/i18n/navigation";
import { Section } from "./Section";

const SHOWN = 5;

function Row({
  href,
  title,
  text,
  end,
}: {
  href: string;
  title: ReactNode;
  text: ReactNode;
  end: ReactNode;
}) {
  return (
    <li className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/60">
      <div className="min-w-0">
        <Link href={href} className="font-medium after:absolute after:inset-0">
          {title}
        </Link>
        <p className="text-sm break-words text-muted-foreground">{text}</p>
      </div>
      {end}
    </li>
  );
}

/** The offers and sales that changed last. */
export async function RecentDeals({
  role,
  organizationId,
}: {
  role: "agent" | "buyer";
  organizationId: string;
}) {
  const [t, locale, { rows }] = await Promise.all([
    getTranslations(),
    getLocale(),
    listMatches({ role, organizationId }, "all", 1),
  ]);
  if (rows.length === 0) return null;
  return (
    <Section
      title={t("matches.dealsOf")}
      more={{ href: "/matches", label: t("dashboard.seeAll") }}
    >
      <ul className="panel divide-y">
        {rows.slice(0, SHOWN).map(({ id, lot, buyer, agent, quantity_kg, status }) => (
          <Row
            key={id}
            href={`/matches/${id}`}
            title={
              <>
                {localizeName(lot.crop, locale)}
                {" · "}
                <Quantity quantityKg={quantity_kg} unit={lot.display_unit} />
              </>
            }
            text={
              <bdi>
                {(role === "agent" ? buyer : agent)?.name ?? t("matches.removed")}
              </bdi>
            }
            end={<StatusBadge status={`match.${status}`} />}
          />
        ))}
      </ul>
    </Section>
  );
}

/** A transporter's latest loads. */
export async function RecentLoads({ organizationId }: { organizationId: string }) {
  const [t, locale, { rows }] = await Promise.all([
    getTranslations(),
    getLocale(),
    listShipments({ role: "transport_provider", organizationId }, "all", 1),
  ]);
  if (rows.length === 0) return null;
  return (
    <Section
      title={t("dashboard.latestLoads")}
      more={{ href: "/shipments", label: t("dashboard.seeAll") }}
    >
      <ul className="panel divide-y">
        {rows.slice(0, SHOWN).map((load) => (
          <Row
            key={load.id}
            href={`/shipments/${load.id}`}
            title={t("shipments.fromTo", {
              from: localizeName(load.origin, locale),
              to: localizeName(load.destination, locale),
            })}
            text={
              <>
                {localizeName(load.crop, locale)}
                {" · "}
                <DateText value={load.pickup_date} />
              </>
            }
            end={<StatusBadge status={`shipment.${load.status}`} />}
          />
        ))}
      </ul>
    </Section>
  );
}

const icons = {
  match: Handshake,
  storage: Warehouse,
  shipment: Truck,
  organization: UserCheck,
  other: Bell,
};

/** What others did, from the same notifications as the bell. */
export async function Activity({ userId }: { userId: string }) {
  const [t, { items }] = await Promise.all([getTranslations(), getNotifications(userId)]);
  return (
    <Section title={t("dashboard.activity")}>
      {items.length === 0 ? (
        <p className="panel p-4 text-sm text-muted-foreground">
          {t("notifications.empty")}
        </p>
      ) : (
        <ol className="panel divide-y">
          {items.slice(0, SHOWN).map(({ id, code, href, created_at }) => {
            const key = toNotificationCode(code);
            const Icon = icons[key.split(".")[0] as keyof typeof icons] ?? Bell;
            const text = t(`notifications.items.${key}`);
            return (
              <li
                key={id}
                className="relative flex items-start gap-3 p-4 hover:bg-muted/60"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-good-tint text-good">
                  <Icon aria-hidden className="size-4.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 text-sm">
                  {href && hasPage(href) ? (
                    <Link href={href} className="after:absolute after:inset-0">
                      {text}
                    </Link>
                  ) : (
                    <p>{text}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    <DateText value={created_at} showTime />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Section>
  );
}
