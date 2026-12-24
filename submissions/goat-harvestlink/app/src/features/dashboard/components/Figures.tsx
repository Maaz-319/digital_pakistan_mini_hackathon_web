import {
  ClipboardList,
  MapPin,
  PackageCheck,
  Truck,
  Warehouse,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { figure } from "@/components/shared/figure";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { Link } from "@/i18n/navigation";
import type { Figure } from "../queries";

type Tile = Extract<Figure, { type: "count" | "quantity" }>;

const icons: Record<Tile["key"], LucideIcon> = {
  available: Wheat,
  activeLots: Wheat,
  required: ClipboardList,
  openRequirements: ClipboardList,
  confirmed: PackageCheck,
  delivered: PackageCheck,
  loadsDelivered: PackageCheck,
  freeStorage: Warehouse,
  ownFreeStorage: Warehouse,
  totalStorage: Warehouse,
  storagePlaces: MapPin,
  ownVehicles: Truck,
  vehicles: Truck,
  vehiclesToday: Truck,
};

/** Figures that lead to the records behind them. */
export function Tiles({ figures }: { figures: Figure[] }) {
  const t = useTranslations("dashboard.figures");
  const tiles = figures.filter(
    (item): item is Tile => item.type === "count" || item.type === "quantity",
  );
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] md:gap-4">
      {tiles.map((item) => {
        const Icon = icons[item.key];
        return (
          <div
            key={item.key}
            className="panel relative flex min-w-0 flex-col gap-1 p-4 transition-[border-color] duration-150 hover:border-primary/50"
          >
            <dt className="flex items-start justify-between gap-2 text-sm text-muted-foreground">
              <Link href={item.href} className="min-w-0 after:absolute after:inset-0">
                {t(item.key)}
              </Link>
              <Icon
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-secondary-action"
                strokeWidth={1.75}
              />
            </dt>
            <dd className="mt-auto text-lg font-semibold md:text-2xl">
              {item.type === "count" ? (
                figure(item.count)
              ) : (
                <Quantity
                  quantityKg={item.quantityKg}
                  unit={item.key.endsWith("Storage") ? "tonne" : "maund"}
                />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Bar({ share, color }: { share: number; color: string }) {
  return (
    <span aria-hidden className="block h-2.5 overflow-hidden rounded-sm bg-secondary">
      <span
        className={`block h-full rounded-sm ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, share * 100))}%` }}
      />
    </span>
  );
}

function BarRow({
  label,
  value,
  children,
}: {
  label: ReactNode;
  value: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5 text-sm">
      <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
      {/* A list allows only one box around a term, so the bar stands inside the value. */}
      <dd className="contents">
        <span className="font-semibold">{value}</span>
        <span className="w-full">{children}</span>
      </dd>
    </div>
  );
}

/** What was estimated against what farmers received in completed sales. */
export function NetComparison({ figures }: { figures: Figure[] }) {
  const t = useTranslations("dashboard.figures");
  const item = figures.find((candidate) => candidate.type === "comparison");
  if (!item) return null;
  const highest = Math.max(item.estimated, item.confirmed, 1);
  return (
    <section className="panel flex flex-col gap-4 p-4 md:p-6">
      <h2 className="font-semibold">{t("netComparison")}</h2>
      <dl className="flex flex-col gap-4">
        <BarRow label={t("estimatedNet")} value={<Money amount={item.estimated} />}>
          <Bar share={item.estimated / highest} color="bg-input" />
        </BarRow>
        <BarRow label={t("confirmedNet")} value={<Money amount={item.confirmed} />}>
          <Bar share={item.confirmed / highest} color="bg-primary" />
        </BarRow>
      </dl>
    </section>
  );
}

/** The space in use, the fullest storage first. */
export function Capacities({ figures }: { figures: Figure[] }) {
  const t = useTranslations("dashboard.figures");
  const items = figures.filter((item) => item.type === "capacity");
  if (items.length === 0) return null;
  return (
    <dl className="panel flex flex-col gap-5 p-4 md:p-6">
      {items.map(({ id, name, usedKg, totalKg }) => (
        <BarRow
          key={id}
          label={<bdi>{name}</bdi>}
          value={t.rich("capacity", {
            used: () => <Quantity quantityKg={usedKg} unit="tonne" />,
            total: () => <Quantity quantityKg={totalKg} unit="tonne" />,
          })}
        >
          <Bar share={totalKg > 0 ? usedKg / totalKg : 0} color="bg-primary" />
        </BarRow>
      ))}
    </dl>
  );
}
