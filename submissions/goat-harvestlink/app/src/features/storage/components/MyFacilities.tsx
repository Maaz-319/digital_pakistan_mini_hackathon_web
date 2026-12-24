import { Warehouse } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ApprovalNotice } from "@/components/shared/ApprovalNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewRecordLink } from "@/components/shared/NewRecordLink";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import type { Session } from "@/lib/auth/session";
import { listFacilities } from "../queries";
import { FacilityList } from "./FacilityList";
import { StorageTabs } from "./StorageTabs";

/** The owner's view of /storage, US-40. */
export async function MyFacilities({
  organization,
  page,
}: {
  organization: Session["organization"];
  page: number;
}) {
  const t = await getTranslations("storage");
  const { rows, pageCount } = await listFacilities(organization.id, page);
  return (
    <>
      <PageHeader
        title={t("tabs.facilities")}
        description={t("facilities.intro")}
        action={
          <NewRecordLink href="/storage/facilities/new" label={t("facilities.new")} />
        }
      />
      <ApprovalNotice status={organization.status} />
      <StorageTabs role="storage_provider" current="first" />
      {rows.length > 0 ? (
        <>
          <FacilityList rows={rows} />
        </>
      ) : (
        <EmptyState
          icon={Warehouse}
          title={t("facilities.empty")}
          description={t("facilities.emptyText")}
        />
      )}
      <Pagination page={page} pageCount={pageCount} pathname="/storage" query={{}} />
    </>
  );
}
