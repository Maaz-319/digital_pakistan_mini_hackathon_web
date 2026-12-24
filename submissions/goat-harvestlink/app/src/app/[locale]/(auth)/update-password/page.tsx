import { LogIn } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UpdatePasswordForm } from "@/features/auth/components/UpdatePasswordForm";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.update");
  return { title: t("title") };
}

async function UpdatePassword() {
  const [session, t] = await Promise.all([getSession(), getTranslations("auth")]);
  if (session) return <UpdatePasswordForm />;
  return (
    <EmptyState
      icon={LogIn}
      title={t("update.signedOutTitle")}
      description={t("update.signedOutText")}
      action={
        <Button asChild>
          <Link href="/sign-in">{t("signIn.title")}</Link>
        </Button>
      }
    />
  );
}

export default async function UpdatePasswordPage() {
  const t = await getTranslations("auth.update");
  return (
    <>
      <PageHeader title={t("title")} />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <UpdatePassword />
      </Suspense>
    </>
  );
}
