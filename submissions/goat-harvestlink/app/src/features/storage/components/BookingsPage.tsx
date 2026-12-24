import { Warehouse } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { LinkTabs } from "@/components/shared/LinkTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import type { Session } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";
import { listBookings, type BookingReader } from "../queries";
import { bookingViews, bookingViewSchema } from "../schema";
import { BookingList } from "./BookingList";
import { StorageTabs } from "./StorageTabs";

/** /storage/allocations for an agent and /storage/requests for an owner. */
export async function BookingsPage({
  organization,
  role,
  search,
}: {
  organization: Session["organization"];
  role: BookingReader;
  search: Record<string, string | string[] | undefined>;
}) {
  const t = await getTranslations();
  const pathname = role === "agent" ? "/storage/allocations" : "/storage/requests";
  const view = bookingViewSchema.parse(search.view);
  const page = pageSchema.parse(search.page);
  const { rows, pageCount } = await listBookings(
    { role, organizationId: organization.id },
    { view },
    page,
  );
  const isAll = view === "all";
  const query: Record<string, string> = isAll ? {} : { view };
  return (
    <>
      <PageHeader
        title={t(role === "agent" ? "storage.tabs.bookings" : "storage.tabs.requests")}
        description={t(`storage.bookings.intro.${role}`)}
      />
      <ApprovalNotice status={organization.status} />
      <StorageTabs role={role} current="bookings" />
      {(rows.length > 0 || !isAll || page > 1) && (
        <LinkTabs
          label={t("filters.show")}
          current={view}
          tabs={bookingViews.map((key) => ({
            key,
            label: t(`storage.bookings.views.${key}`),
            href: { pathname, query: key === "all" ? {} : { view: key } },
          }))}
        />
      )}
      {rows.length > 0 ? (
        <BookingList
          rows={rows}
          role={role}
          canAct={organization.status === "approved"}
        />
      ) : (
        <EmptyState
          icon={Warehouse}
          title={t(isAll ? "storage.bookings.empty" : "filters.noMatches")}
          description={t(
            isAll ? `storage.bookings.emptyText.${role}` : "filters.noMatchesText",
          )}
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname={pathname} query={query} />
    </>
  );
}
