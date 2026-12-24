import { useTranslations } from "next-intl";
import type { QuantityUnit } from "@/lib/units";
import { Quantity } from "./Quantity";

type QuantityShareProps = {
  totalKg: number;
  committedKg: number;
  unit: QuantityUnit;
  /** What the rest is called: still for sale, or still needed. */
  openLabel: string;
};

/** How much of a harvest or a requirement is already agreed. */
export function QuantityShare(props: QuantityShareProps) {
  const { totalKg, committedKg, unit, openLabel } = props;
  const t = useTranslations("trade");
  const share = totalKg > 0 ? Math.min(1, committedKg / totalKg) : 0;
  const parts = [
    { label: t("committed"), quantityKg: committedKg, color: "bg-primary" },
    {
      label: openLabel,
      quantityKg: Math.max(0, totalKg - committedKg),
      color: "bg-secondary border border-input",
    },
  ];
  return (
    <section className="panel flex flex-col gap-3 p-4 md:px-6">
      <span aria-hidden className="block h-3 overflow-hidden rounded-sm bg-secondary">
        <span
          className="block h-full bg-primary"
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        {parts.map(({ label, quantityKg, color }) => (
          <div key={label} className="flex items-center gap-2">
            <span aria-hidden className={`size-3 shrink-0 rounded-sm ${color}`} />
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold">
              <Quantity quantityKg={quantityKg} unit={unit} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
