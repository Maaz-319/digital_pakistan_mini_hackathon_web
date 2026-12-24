import { useTranslations } from "next-intl";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { SkipLink } from "@/components/shell/SkipLink";

export default function PublicLayout({ children }: LayoutProps<"/[locale]">) {
  const t = useTranslations();

  return (
    <>
      <SkipLink />
      <PublicHeader />
      <main id="content" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <footer className="border-t bg-card">
        <p className="mx-auto max-w-[1240px] px-4 py-6 text-sm text-muted-foreground md:px-6">
          {t("landing.footer")}
        </p>
      </footer>
    </>
  );
}
