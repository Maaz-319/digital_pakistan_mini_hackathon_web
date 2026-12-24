import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Shipment } from "../queries";
import { ShipmentList } from "./ShipmentList";

type SaleShipmentsProps = {
  rows: Shipment[];
  matchId: string;
  role: "agent" | "buyer";
  /** The buyer collects the goods. */
  isPickup: boolean;
  canPlan: boolean;
};

/** On the page of a sale: its loads, and for the agent the way to plan more. */
export function SaleShipments(props: SaleShipmentsProps) {
  const { rows, matchId, role, isPickup, canPlan } = props;
  const t = useTranslations("shipments.sale");
  const text = isPickup ? "pickup" : rows.length > 0 ? null : role;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        {text && <p className="text-sm text-muted-foreground">{t(text)}</p>}
      </div>
      {rows.length > 0 && <ShipmentList rows={rows} />}
      {canPlan && (
        <Button asChild variant="outline" className="self-start">
          <Link href={{ pathname: "/shipments/new", query: { for: `sale:${matchId}` } }}>
            {t("plan")}
          </Link>
        </Button>
      )}
    </section>
  );
}
