import type { AppLocale } from "@/i18n/routing";

const PAKISTAN_TIME_ZONE = "Asia/Karachi";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Roman Urdu uses English dates, because browsers have no data for it. */
const dateLocale: Record<AppLocale, string> = {
  en: "en-GB",
  ur: "ur-PK-u-nu-latn",
  "ur-Latn": "en-GB",
};

/** Hours and minutes in Pakistan, such as "15:05". */
export function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: PAKISTAN_TIME_ZONE,
  }).format(new Date(value));
}

/** The calendar day in Pakistan, like private.today_pk() in the database. */
export function pakistanDay(offsetDays = 0): string {
  const moment = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: PAKISTAN_TIME_ZONE }).format(
    moment,
  );
}

/**
 * Day, month name, year. A calendar date such as "2026-12-23" is shown unchanged;
 * a moment in time is shown as the day it was in Pakistan.
 */
export function formatDate(value: string, locale: AppLocale): string {
  const parts = new Intl.DateTimeFormat(dateLocale[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: DATE_ONLY.test(value) ? "UTC" : PAKISTAN_TIME_ZONE,
  }).formatToParts(new Date(value));
  const part = (type: "day" | "month" | "year") =>
    parts.find((candidate) => candidate.type === type)?.value;

  return `${part("day")} ${part("month")} ${part("year")}`;
}
