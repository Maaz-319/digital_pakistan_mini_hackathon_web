import { useLocale, useTranslations } from "next-intl";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { Tag } from "@/components/shared/Tag";
import { figure } from "@/components/shared/figure";
import { localizeName } from "@/features/reference/queries";
import { countLoads } from "../plan";
import type { VehicleOption } from "../queries";
import { AssignButton } from "./AssignButton";

type VehicleOptionsProps = {
  shipmentId: string;
  quantityKg: number;
  options: { fitting: VehicleOption[]; tooSmall: VehicleOption[] };
};

/** Vehicles an agent can give this load to, cheapest first. */
export function VehicleOptions({ shipmentId, quantityKg, options }: VehicleOptionsProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { fitting, tooSmall } = options;
  const largestKg = Math.max(0, ...tooSmall.map(({ capacity_kg }) => capacity_kg));
  const card = (vehicle: VehicleOption, fits: boolean) => (
    <li key={vehicle.id} className="flex flex-col items-start gap-3 panel p-4">
      <div>
        <h3 className="flex flex-wrap items-center gap-2 font-semibold">
          <bdi dir="ltr">{vehicle.registration_number}</bdi>
          {vehicle.is_refrigerated && <Tag>{t("vehicles.cooled")}</Tag>}
          {vehicle.is_sample && <SampleTag />}
        </h3>
        <p className="text-sm">
          {t(`vehicles.types.${vehicle.vehicle_type}`)}
          {" · "}
          <Quantity quantityKg={vehicle.capacity_kg} unit="tonne" />
          {" · "}
          {localizeName(vehicle.base, locale)}
        </p>
        <p className="text-sm text-muted-foreground">
          <bdi>{vehicle.owner.name}</bdi>
        </p>
      </div>
      {fits ? (
        <>
          <EstimateLabel kind="estimate">
            <Money amount={vehicle.cost} />
          </EstimateLabel>
          <AssignButton
            shipmentId={shipmentId}
            vehicleId={vehicle.id}
            registration={vehicle.registration_number}
          />
        </>
      ) : (
        <p className="text-sm font-medium text-problem">{t("shipments.assign.small")}</p>
      )}
    </li>
  );

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("shipments.assign.title")}</h2>
        {fitting.length > 0 && (
          <p className="text-sm text-muted-foreground">{t("shipments.assign.text")}</p>
        )}
      </div>
      {fitting.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fitting.map((vehicle) => card(vehicle, true))}
        </ul>
      ) : (
        <p className="rounded-md bg-waiting-tint px-4 py-2 text-waiting">
          {largestKg > 0
            ? t.rich("shipments.assign.split", {
                count: countLoads(quantityKg, largestKg),
                n: figure,
                largest: () => <Quantity quantityKg={largestKg} unit="tonne" />,
              })
            : t("shipments.assign.none")}
        </p>
      )}
      {tooSmall.length > 0 && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-primary underline-offset-4 hover:underline">
            {t("shipments.assign.tooSmall")}
          </summary>
          <ul className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tooSmall.map((vehicle) => card(vehicle, false))}
          </ul>
        </details>
      )}
    </section>
  );
}
