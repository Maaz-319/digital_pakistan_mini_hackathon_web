import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type PageHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  /** The list that this record belongs to. */
  back?: { href: string; label: string };
};

export function PageHeader({ title, description, action, back }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-1">
      {back && (
        <Link
          href={back.href}
          className="-ms-1 inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-muted-foreground hover:text-primary md:min-h-8"
        >
          <ChevronLeft aria-hidden className="size-4 shrink-0 rtl:rotate-180" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">{title}</h1>
          {description && (
            <p className="mt-1 max-w-prose text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
    </header>
  );
}
