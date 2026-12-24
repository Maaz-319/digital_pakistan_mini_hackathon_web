import { defineRouting } from "next-intl/routing";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["en", "ur", "ur-Latn"],
  defaultLocale: "en",
  localeCookie: { maxAge: ONE_YEAR_IN_SECONDS },
});

export type AppLocale = (typeof routing.locales)[number];

export const localeDirection: Record<AppLocale, "ltr" | "rtl"> = {
  en: "ltr",
  ur: "rtl",
  "ur-Latn": "ltr",
};

/** Each language is named in its own script, so these are not translated. */
export const localeNames: Record<AppLocale, string> = {
  en: "English",
  ur: "اردو",
  "ur-Latn": "Roman Urdu",
};
