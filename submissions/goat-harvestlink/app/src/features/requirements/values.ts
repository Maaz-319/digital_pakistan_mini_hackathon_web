import { fromPricePerKg } from "@/lib/money";
import { toFieldValue } from "@/lib/units";
import type { RequirementValues } from "./components/RequirementForm";
import type { Requirement } from "./queries";
import { ANY_LOT_KG } from "./schema";

/** A stored requirement as the texts of the form. */
export function toFormValues(requirement: Requirement): RequirementValues {
  const unit = requirement.display_unit;
  return {
    cropCode: requirement.crop.code,
    quantity: toFieldValue(requirement.quantity_required_kg, unit),
    unit,
    minLot:
      requirement.min_lot_kg <= ANY_LOT_KG
        ? ""
        : toFieldValue(requirement.min_lot_kg, unit),
    minGrade: requirement.min_grade,
    price: String(fromPricePerKg(requirement.offered_price_per_kg, unit)),
    townCode: requirement.town.code,
    deliveryMode: requirement.delivery_mode,
    maxDistanceKm: String(requirement.max_distance_km ?? ""),
    neededFrom: requirement.needed_from,
    deadline: requirement.purchase_deadline,
    notes: requirement.notes ?? "",
  };
}

/** For a copy: the same wish, but with days that can still be used. */
export function toCopyValues(requirement: Requirement, today: string): RequirementValues {
  const values = toFormValues(requirement);
  return {
    ...values,
    neededFrom: values.neededFrom < today ? today : values.neededFrom,
    deadline: values.deadline < today ? "" : values.deadline,
  };
}
