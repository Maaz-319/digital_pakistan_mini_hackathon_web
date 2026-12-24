import { useLocale, useTranslations } from "next-intl";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";
import type { Facility } from "../queries";
import { CapacityBar } from "./CapacityBar";

/** An owner's own storage, each with its space. */
export function FacilityList({ rows }: { rows: Facility[] }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {rows.map((facility) => (
        <li key={facility.id} className="flex flex-col gap-4 panel p-4 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                <Link
                  href={`/storage/facilities/${facility.id}`}
                  className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
                >
                  <bdi>{facility.name}</bdi>
                </Link>
              </h2>
              <p className="text-sm text-muted-foreground">
                {localizeName(facility.town, locale)}
                {" · "}
                {t(`storageTypes.${facility.storage_type}`)}
              </p>
            </div>
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={`facility.${facility.status}`} />
              {facility.is_sample && <SampleTag />}
            </span>
          </div>
          <CapacityBar
            totalKg={facility.capacity_total_kg}
            externalKg={facility.capacity_external_kg}
            reservedKg={facility.capacity_reserved_kg}
          />
        </li>
      ))}
    </ul>
  );
}
