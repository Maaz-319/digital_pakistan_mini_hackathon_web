import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/EmptyState";
import { figure } from "@/components/shared/figure";
import { OrganizationList } from "@/features/admin/components/OrganizationList";
import type { OrganizationRow } from "@/features/admin/queries";
import type { getAdminFigures } from "../queries";
import { Tiles } from "./Figures";
import { Section } from "./Section";

type AdminDashboardProps = Awaited<ReturnType<typeof getAdminFigures>> & {
  pending: OrganizationRow[];
};

export function AdminDashboard({ pending, organizations, figures }: AdminDashboardProps) {
  const t = useTranslations();
  return (
    <>
      <Section title={t("dashboard.waiting")}>
        {pending.length > 0 ? (
          <OrganizationList rows={pending} />
        ) : (
          <EmptyState
            icon={CircleCheck}
            headingLevel="h3"
            title={t("dashboard.nothingWaiting")}
            description={t("dashboard.roles.admin.empty")}
          />
        )}
      </Section>
      <Section title={t("dashboard.approvedOrganizations")}>
        <dl className="grid grid-cols-2 gap-4 panel p-4 sm:grid-cols-4 md:p-6">
          {organizations.map(({ role, count }) => (
            <div key={role}>
              <dt className="text-sm text-muted-foreground">{t(`roles.${role}`)}</dt>
              <dd className="text-2xl font-semibold">{figure(count)}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title={t("dashboard.market")}>
        <Tiles figures={figures} />
      </Section>
    </>
  );
}
