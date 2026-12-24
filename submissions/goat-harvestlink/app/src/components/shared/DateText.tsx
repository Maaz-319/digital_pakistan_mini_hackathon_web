import { useLocale } from "next-intl";
import { formatDate, formatTime } from "@/lib/dates";
import { figure } from "./figure";

type DateTextProps = { value: string; showTime?: boolean };

export function DateText({ value, showTime = false }: DateTextProps) {
  const [day, month, year] = formatDate(value, useLocale()).split(" ");

  return (
    <time dateTime={value}>
      <bdi>
        {figure(day)} {month} {figure(year)}
        {showTime && <> {figure(formatTime(value))}</>}
      </bdi>
    </time>
  );
}
