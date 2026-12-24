import { useTranslations } from "next-intl";
import { Quantity } from "@/components/shared/Quantity";

type CapacityBarProps = { totalKg: number; externalKg: number; reservedKg: number };

/** The bar is a picture of the figures below it, which carry the information. */
export function CapacityBar({ totalKg, externalKg, reservedKg }: CapacityBarProps) {
  const t = useTranslations("storage.capacity");
  const freeKg = Math.max(0, totalKg - externalKg - reservedKg);
  const parts = [
    { key: "external", quantityKg: externalKg, color: "bg-input" },
    { key: "reserved", quantityKg: reservedKg, color: "bg-active" },
    { key: "free", quantityKg: freeKg, color: "bg-good-tint border border-good" },
  ] as const;
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="flex h-3 w-full gap-0.5 overflow-hidden rounded-sm">
        {parts.map(
          ({ key, quantityKg, color }) =>
            quantityKg > 0 && (
              <span key={key} className={color} style={{ flexGrow: quantityKg }} />
            ),
        )}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {parts.map(({ key, quantityKg, color }) => (
          <div key={key} className="flex items-center gap-2">
            <span aria-hidden className={`size-3 shrink-0 rounded-sm ${color}`} />
            <dt className="text-muted-foreground">{t(key)}</dt>
            <dd className="font-medium">
              <Quantity quantityKg={quantityKg} unit="tonne" />
            </dd>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">{t("total")}</dt>
          <dd className="font-medium">
            <Quantity quantityKg={totalKg} unit="tonne" />
          </dd>
        </div>
      </dl>
    </div>
  );
}
