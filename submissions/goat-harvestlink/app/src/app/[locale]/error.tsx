"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

type ErrorPageProps = { error: Error & { digest?: string }; retry: () => void };

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations();
  return (
    <main role="alert" className="mx-auto max-w-[640px] px-4 py-12">
      <EmptyState
        icon={TriangleAlert}
        headingLevel="h1"
        title={t("pages.errorTitle")}
        description={t("pages.errorText")}
        action={<Button onClick={() => retry()}>{t("common.tryAgain")}</Button>}
      />
      {error.digest && (
        <p className="mt-4 text-xs text-muted-foreground">
          {t("pages.errorReference", { id: error.digest })}
        </p>
      )}
    </main>
  );
}
