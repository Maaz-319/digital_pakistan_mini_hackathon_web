import { useTranslations } from "next-intl";
import { Suspense, type ReactNode } from "react";
import { SampleBanner } from "@/components/shared/SampleBanner";
import { AppShell } from "@/components/shell/AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { setLocale, signOut } from "@/features/auth/actions";
import { NotificationMenu } from "@/features/notifications/components/NotificationMenu";
import { getNotifications } from "@/features/notifications/queries";
import { requirePageSession } from "@/lib/auth/session";

async function NotificationArea({ userId }: { userId: string }) {
  const notifications = await getNotifications(userId);
  return <NotificationMenu userId={userId} notifications={notifications} />;
}

async function SignedInShell({ children }: { children: ReactNode }) {
  const { role, userId, organization } = await requirePageSession();
  return (
    <AppShell
      role={role}
      member={{ organization: organization.name }}
      account={{ saveLocale: setLocale, signOut }}
      notifications={
        <Suspense fallback={<Skeleton className="size-11 md:size-10" />}>
          <NotificationArea key={userId} userId={userId} />
        </Suspense>
      }
    >
      {organization.isSample && <SampleBanner />}
      {children}
    </AppShell>
  );
}

function ShellSkeleton() {
  const t = useTranslations("common");
  return (
    <div role="status" className="mx-auto max-w-[1200px] px-4 pt-20 lg:ps-72">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-40" />
    </div>
  );
}

/** Every page checks the session again, because a layout is not re-run on navigation. */
export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <SignedInShell>{children}</SignedInShell>
    </Suspense>
  );
}
