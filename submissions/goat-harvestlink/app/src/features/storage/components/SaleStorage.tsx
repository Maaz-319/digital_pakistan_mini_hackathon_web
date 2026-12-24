import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { listSaleBookings } from "../queries";
import { BookingList } from "./BookingList";

type SaleStorageProps = {
  organizationId: string;
  matchId: string;
  /** False for a completed sale and a suspended organization. */
  canArrange: boolean;
  canAct: boolean;
};

/** On the agent's page of a sale: its bookings and the way to more storage. */
export async function SaleStorage(props: SaleStorageProps) {
  const { organizationId, matchId, canArrange, canAct } = props;
  const [t, bookings] = await Promise.all([
    getTranslations("storage"),
    listSaleBookings(organizationId, matchId),
  ]);
  if (bookings.length === 0 && !canArrange) return null;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("sale.title")}</h2>
        {canArrange && <p className="text-sm text-muted-foreground">{t("sale.text")}</p>}
      </div>
      {bookings.length > 0 && (
        <BookingList rows={bookings} role="agent" canAct={canAct} canPlan={canArrange} />
      )}
      {canArrange && (
        <Button asChild variant="outline" className="self-start">
          <Link href={{ pathname: "/storage", query: { for: `sale:${matchId}` } }}>
            {t("tabs.find")}
          </Link>
        </Button>
      )}
    </section>
  );
}
