"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { localeNames, routing, type AppLocale } from "@/i18n/routing";

type SwitcherProps = {
  /** Also saves the choice to the profile of someone who is signed in. */
  onChoose?: (locale: AppLocale) => unknown;
};

function LanguageLinks({ query, onChoose }: SwitcherProps & { query: string }) {
  const t = useTranslations("common");
  const pathname = usePathname();
  const current = useLocale();

  return (
    <nav aria-label={t("language")}>
      <ul className="flex items-center gap-0.5 rounded-lg bg-secondary p-0.5">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              href={query ? `${pathname}?${query}` : pathname}
              locale={locale}
              lang={locale}
              hrefLang={locale}
              scroll={false}
              onClick={() => onChoose?.(locale)}
              aria-current={locale === current ? "true" : undefined}
              className="flex min-h-10 min-w-11 items-center justify-center rounded-md px-2 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground aria-[current]:bg-card aria-[current]:font-semibold aria-[current]:text-primary aria-[current]:shadow-panel md:min-h-8 md:px-3"
            >
              {localeNames[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function LanguageLinksWithQuery(props: SwitcherProps) {
  return <LanguageLinks query={useSearchParams().toString()} {...props} />;
}

/** Keeps the page and its filters. next-intl remembers the choice in a cookie. */
export function LanguageSwitcher(props: SwitcherProps) {
  return (
    <Suspense fallback={<LanguageLinks query="" {...props} />}>
      <LanguageLinksWithQuery {...props} />
    </Suspense>
  );
}
