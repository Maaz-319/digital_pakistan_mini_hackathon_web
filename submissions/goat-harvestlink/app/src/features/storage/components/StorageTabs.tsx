import { useTranslations } from "next-intl";
import { LinkTabs } from "@/components/shared/LinkTabs";
import type { BookingReader } from "../queries";

export function StorageTabs({
  role,
  current,
}: {
  role: BookingReader;
  current: "first" | "bookings";
}) {
  const t = useTranslations("storage.tabs");
  const isAgent = role === "agent";
  return (
    <LinkTabs
      label={t("label")}
      current={current}
      tabs={[
        {
          key: "first",
          label: t(isAgent ? "find" : "facilities"),
          href: "/storage",
        },
        {
          key: "bookings",
          label: t(isAgent ? "bookings" : "requests"),
          href: isAgent ? "/storage/allocations" : "/storage/requests",
        },
      ]}
    />
  );
}
