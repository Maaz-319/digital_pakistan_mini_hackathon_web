import { MailX } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { isPasswordRecoveryAvailable } from "@/features/auth/recovery";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.forgot");
  return { title: t("title") };
}

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");
  if (isPasswordRecoveryAvailable) {
    return (
      <>
        <PageHeader title={t("forgot.title")} description={t("forgot.intro")} />
        <ForgotPasswordForm />
      </>
    );
  }
  return (
    <EmptyState
      icon={MailX}
      headingLevel="h1"
      title={t("forgot.unavailableTitle")}
      description={t("forgot.unavailableText")}
      action={
        <Button asChild>
          <Link href="/sign-in">{t("signIn.title")}</Link>
        </Button>
      }
    />
  );
}
