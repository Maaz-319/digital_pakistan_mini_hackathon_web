import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/lib/auth/session";
import type { Dashboard } from "../queries";
import { Capacities, NetComparison, Tiles } from "./Figures";
import { Opportunities } from "./Opportunities";
import { Activity, RecentDeals, RecentLoads } from "./Recent";
import { Section } from "./Section";
import { TaskList } from "./TaskList";

type RoleDashboardProps = {
  role: Exclude<Session["role"], "admin">;
  session: Session;
  dashboard: Dashboard;
};

/** Figures, then what waits for the user, docs/UI_UX_DESIGN_SYSTEM.md section 7.3. */
export function RoleDashboard({ role, session, dashboard }: RoleDashboardProps) {
  const t = useTranslations("dashboard");
  const { userId, organization } = session;
  const { figures } = dashboard;
  const waiting = dashboard.waiting.filter(({ count }) => count > 0);
  const inProgress = dashboard.inProgress.filter(({ count }) => count > 0);

  return (
    <>
      <Tiles figures={figures} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title={t("waiting")}>
            {waiting.length > 0 ? (
              <TaskList tasks={waiting} isUrgent />
            ) : (
              <div className="panel flex items-start gap-3 p-4">
                <CircleCheck
                  aria-hidden
                  className="mt-0.5 size-5 shrink-0 text-good"
                  strokeWidth={1.75}
                />
                <div>
                  <h3 className="font-semibold">{t("nothingWaiting")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t(`roles.${role}.empty`)}
                  </p>
                </div>
              </div>
            )}
          </Section>
          {inProgress.length > 0 && (
            <Section title={t("inProgress")}>
              <TaskList tasks={inProgress} />
            </Section>
          )}
          {role === "storage_provider" &&
            figures.some(({ type }) => type === "capacity") && (
              <Section title={t("space")}>
                <Capacities figures={figures} />
              </Section>
            )}
          {role === "agent" && (
            <Suspense fallback={<Skeleton className="h-60" />}>
              <Opportunities organizationId={organization.id} />
            </Suspense>
          )}
          {(role === "agent" || role === "buyer") && (
            <Suspense fallback={<Skeleton className="h-40" />}>
              <RecentDeals role={role} organizationId={organization.id} />
            </Suspense>
          )}
          {role === "transport_provider" && (
            <Suspense fallback={<Skeleton className="h-40" />}>
              <RecentLoads organizationId={organization.id} />
            </Suspense>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <NetComparison figures={figures} />
          <Suspense fallback={<Skeleton className="h-40" />}>
            <Activity userId={userId} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
