import { Wheat } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { AppShell } from "@/components/shell/AppShell";
import { userRoles } from "@/components/shell/navigation";

export function generateStaticParams() {
  return userRoles.map((role) => ({ role }));
}

/** Development only: shows the signed-in layout of every role without an account. */
export default async function ShellPreviewPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: requested } = await params;
  const role = userRoles.find((candidate) => candidate === requested);
  if (!role) notFound();
  const t = await getTranslations();

  return (
    <AppShell role={role}>
      <PageHeader title={t("nav.dashboard")} />
      <EmptyState
        icon={Wheat}
        title={t("dashboard.nothingWaiting")}
        description={t(`dashboard.roles.${role}.empty`)}
      />
    </AppShell>
  );
}
