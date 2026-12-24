import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

/** Also for a record or a page that belongs to someone else. Keeps the navigation. */
export default function SignedInNotFound() {
  const t = useTranslations();
  return (
    <EmptyState
      icon={SearchX}
      headingLevel="h1"
      title={t("pages.notFoundTitle")}
      description={t("pages.notFoundText")}
      action={
        <Button asChild>
          <Link href="/dashboard">{t("pages.goToDashboard")}</Link>
        </Button>
      }
    />
  );
}
