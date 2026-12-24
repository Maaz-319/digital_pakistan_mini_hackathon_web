import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { figure } from "./figure";

type PaginationProps = {
  page: number;
  pageCount: number;
  pathname: string;
  /** Filters to keep. */
  query?: Record<string, string>;
};

export function Pagination({ page, pageCount, pathname, query }: PaginationProps) {
  const t = useTranslations("common");
  if (pageCount <= 1) return null;
  const to = (target: number) => ({ pathname, query: { ...query, page: target } });

  return (
    <nav aria-label={t("pages")} className="flex flex-wrap items-center gap-3 text-sm">
      {page > 1 && (
        <Button asChild variant="outline">
          <Link href={to(page - 1)}>
            <ChevronLeft aria-hidden className="rtl:rotate-180" />
            {t("previousPage")}
          </Link>
        </Button>
      )}
      <p>{t.rich("pageOf", { page, count: pageCount, n: figure })}</p>
      {page < pageCount && (
        <Button asChild variant="outline">
          <Link href={to(page + 1)}>
            {t("nextPage")}
            <ChevronRight aria-hidden className="rtl:rotate-180" />
          </Link>
        </Button>
      )}
    </nav>
  );
}
