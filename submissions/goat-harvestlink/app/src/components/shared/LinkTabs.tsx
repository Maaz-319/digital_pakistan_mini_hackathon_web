import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";

type Tab = {
  key: string;
  label: string;
  href: ComponentProps<typeof Link>["href"];
};

/** Views of one page. The choice lives in the address, so these are links. */
export function LinkTabs({
  label,
  tabs,
  current,
}: {
  label: string;
  tabs: Tab[];
  current: string;
}) {
  return (
    <nav aria-label={label} className="max-w-full self-start">
      <ul className="flex flex-wrap gap-1 rounded-lg border bg-secondary p-1">
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              aria-current={tab.key === current ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-primary aria-[current=page]:shadow-panel md:min-h-9 md:px-4"
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
