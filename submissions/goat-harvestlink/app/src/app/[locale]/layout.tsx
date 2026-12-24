import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { nastaliq, plexSans } from "@/app/fonts";
import { DirectionProvider } from "@/components/ui/direction";
import { Toaster } from "@/components/ui/sonner";
import { localeDirection, routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: { default: t("common.appName"), template: `%s · ${t("common.appName")}` },
    description: t("meta.description"),
  };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const direction = localeDirection[locale];

  return (
    <html
      lang={locale}
      dir={direction}
      className={cn(plexSans.variable, locale === "ur" && nastaliq.variable)}
    >
      <body>
        <NextIntlClientProvider>
          <DirectionProvider dir={direction}>
            {children}
            <Toaster />
          </DirectionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
