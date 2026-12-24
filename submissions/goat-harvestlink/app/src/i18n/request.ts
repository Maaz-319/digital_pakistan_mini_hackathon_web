import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: override }) => {
  // Server Actions and Route Handlers cannot read root params, so they pass a locale.
  const locale = override ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = await import(`../../messages/${locale}.json`);
  return { locale, messages: messages.default, timeZone: "Asia/Karachi" };
});
