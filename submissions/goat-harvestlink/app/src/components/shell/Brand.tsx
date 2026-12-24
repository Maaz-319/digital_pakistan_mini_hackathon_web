import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** The mark: a leaf on a stem that forks like a route. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      fill="none"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="7" className="fill-secondary-action" />
      <path
        d="M16 26V14m0 6c-5 0-8-3-8-8 5 0 8 3 8 8Zm0-5c0-5 3-8 8-8 0 5-3 8-8 8Z"
        stroke="#fff"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  const t = useTranslations("common");
  return (
    <span className={cn("flex items-center gap-2.5 text-lg font-semibold", className)}>
      <BrandMark />
      <bdi lang="en">{t("appName")}</bdi>
    </span>
  );
}
