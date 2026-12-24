import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listOrganizations } from "@/features/admin/queries";
import { AccountStatus } from "@/features/auth/components/AccountStatus";
import { AdminDashboard } from "@/features/dashboard/components/AdminDashboard";
import { RoleDashboard } from "@/features/dashboard/components/RoleDashboard";
import { getAdminFigures, getDashboard } from "@/features/dashboard/queries";
import { Link } from "@/i18n/navigation";
import { requirePageSession, type Session } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("dashboard") };
}

/** The one thing that each role starts from here. */
const startOf = {
  agent: { href: "/harvests/new", label: "harvests.new" },
  buyer: { href: "/requirements/new", label: "requirements.new" },
  storage_provider: { href: "/storage/facilities/new", label: "storage.facilities.new" },
  transport_provider: { href: "/vehicles/new", label: "vehicles.new" },
} as const;

async function RoleContent(session: Session) {
  const { role, organization } = session;
  if (role === "admin") {
    const [{ rows }, market] = await Promise.all([
      listOrganizations("pending"),
      getAdminFigures(),
    ]);
    return <AdminDashboard pending={rows} {...market} />;
  }
  const dashboard = await getDashboard(role, organization.id);
  return <RoleDashboard role={role} session={session} dashboard={dashboard} />;
}

async function Home() {
  const [session, t] = await Promise.all([requirePageSession(), getTranslations()]);
  if (session.organization.status !== "approved") {
    return <AccountStatus session={session} />;
  }
  const { role } = session;
  const start = role === "admin" ? null : startOf[role];
  return (
    <>
      <PageHeader
        title={t("nav.dashboard")}
        description={t(`dashboard.roles.${session.role}.intro`)}
        action={
          start && (
            <Button asChild className="self-start">
              <Link href={start.href}>
                <Plus aria-hidden />
                {t(start.label)}
              </Link>
            </Button>
          )
        }
      />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <RoleContent {...session} />
      </Suspense>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40" />}>
      <Home />
    </Suspense>
  );
}
