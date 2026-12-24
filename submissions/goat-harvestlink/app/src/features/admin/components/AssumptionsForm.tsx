"use client";

import { useTranslations } from "next-intl";
import { TextField } from "@/components/shared/form/TextField";
import { saveAssumptions } from "../actions";
import type { Assumptions } from "../queries";
import { assumptionsSchema } from "../schema";
import { ReferenceForm } from "./ReferenceForm";

export function AssumptionsForm({ assumptions }: { assumptions: Assumptions }) {
  const t = useTranslations("admin.assumptions");
  const fields = {
    roadFactor: assumptions.road_factor,
    minHaulKm: assumptions.min_haul_km,
    averageSpeedKmh: assumptions.average_speed_kmh,
    fallbackRatePerTonneKm: assumptions.fallback_rate_per_tonne_km,
    handlingCostPerKg: assumptions.handling_cost_per_kg,
    commissionPct: assumptions.commission_pct,
    maxLossPct: assumptions.max_loss_pct,
  } as const;
  const names = Object.keys(fields) as (keyof typeof fields)[];

  return (
    <ReferenceForm schema={assumptionsSchema} action={saveAssumptions}>
      {(errors) =>
        names.map((name) => (
          <TextField
            key={name}
            name={name}
            label={t(`${name}.label`)}
            hint={t(`${name}.hint`)}
            inputMode="decimal"
            dir="ltr"
            defaultValue={fields[name]}
            error={errors[name]}
          />
        ))
      }
    </ReferenceForm>
  );
}
