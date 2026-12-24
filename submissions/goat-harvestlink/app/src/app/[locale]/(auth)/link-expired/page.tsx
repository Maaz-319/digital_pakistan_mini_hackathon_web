import { Unlink } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.linkExpired");
  return { title: t("title") };
}

export default function LinkExpiredPage() {
  const t = useTranslations("auth");
  return (
    <EmptyState
      icon={Unlink}
      headingLevel="h1"
      title={t("linkExpired.title")}
      description={t("linkExpired.text")}
      action={
        <Button asChild>
          <Link href="/sign-in">{t("signIn.title")}</Link>
        </Button>
      }
    />
  );
}
