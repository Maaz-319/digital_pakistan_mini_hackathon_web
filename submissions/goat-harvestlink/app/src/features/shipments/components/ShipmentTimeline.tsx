import { useTranslations } from "next-intl";
import { DateText } from "@/components/shared/DateText";
import type { ShipmentEvent, ShipmentReader } from "../queries";

type Step = Pick<ShipmentEvent, "from_status" | "to_status">;

function stepKey({ from_status, to_status }: Step) {
  if (to_status === "pending") return from_status === null ? "planned" : "removed";
  return to_status;
}

/**
 * Names of people in other organizations are not readable, so only their side is shown.
 * Only the agent plans, assigns and cancels. The other steps can come from both.
 */
function otherSide(role: ShipmentReader["role"], step: ReturnType<typeof stepKey>) {
  if (role === "agent") return "carrier";
  if (step === "planned" || step === "assigned" || step === "cancelled") return "agent";
  return role === "transport_provider" && step !== "removed" ? "agent" : "either";
}

/** Every step with its time and who recorded it, US-52. */
export function ShipmentTimeline({
  rows,
  role,
}: {
  rows: ShipmentEvent[];
  role: ShipmentReader["role"];
}) {
  const t = useTranslations("shipments.history");
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <ol className="flex flex-col panel py-2">
        {rows.map((event) => {
          const { id, note, created_at, actor_id, actor } = event;
          const step = stepKey(event);
          return (
            <li
              key={id}
              className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 ps-11 pe-4 before:absolute before:inset-y-0 before:start-5 before:w-px before:bg-border first:before:top-5 last:before:bottom-auto last:before:h-5 after:absolute after:start-4 after:top-5 after:size-2.25 after:rounded-full after:bg-primary md:pe-6"
            >
              <div className="min-w-0">
                <p className="font-medium">{t(step)}</p>
                {actor ? (
                  <p className="text-sm">
                    {t.rich("by", { name: () => <bdi>{actor.full_name}</bdi> })}
                  </p>
                ) : (
                  actor_id && (
                    <p className="text-sm">{t(`others.${otherSide(role, step)}`)}</p>
                  )
                )}
                {note && (
                  <p dir="auto" className="text-sm break-words">
                    {note}
                  </p>
                )}
              </div>
              <span className="text-sm text-muted-foreground">
                <DateText value={created_at} showTime />
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
