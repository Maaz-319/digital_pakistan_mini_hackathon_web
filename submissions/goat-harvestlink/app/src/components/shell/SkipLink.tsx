import { useTranslations } from "next-intl";

/** The page content must be a <main id="content">. */
export function SkipLink() {
  const t = useTranslations("common");
  return (
    <a
      href="#content"
      className="sr-only z-50 rounded-md bg-card px-4 py-2 focus:not-sr-only focus:absolute focus:start-4 focus:top-2"
    >
      {t("skipToContent")}
    </a>
  );
}
