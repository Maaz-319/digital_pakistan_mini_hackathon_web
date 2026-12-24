"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { NavigationItem } from "./navigation";

type ListProps = { items: readonly NavigationItem[] };

/** The full list in groups, used in the side navigation and in the menu sheet. */
export function NavigationList({ items }: ListProps) {
  const t = useTranslations("navGroups");
  const groups = [...new Set(items.map(({ group }) => group))];
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group ?? "first"}>
          {group && (
            <p className="px-3 pb-1 text-xs font-medium text-sidebar-muted">{t(group)}</p>
          )}
          <Items items={items.filter((item) => item.group === group)} />
        </div>
      ))}
    </div>
  );
}

function Items({ items }: ListProps) {
  const t = useTranslations();
  const pathname = usePathname();

  return (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ label, href, icon: Icon, planned }) => {
        const content = (
          <>
            <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
            <span className="min-w-0 flex-1">{t(`nav.${label}`)}</span>
          </>
        );
        return (
          <li key={href}>
            {planned ? (
              <span className="flex min-h-11 items-center gap-3 px-3 text-sm">
                {content}
                <span className="rounded-md border border-current px-2 text-xs">
                  {t("common.planned")}
                </span>
              </span>
            ) : (
              <Link
                href={href}
                aria-current={
                  pathname === href || pathname.startsWith(`${href}/`)
                    ? "page"
                    : undefined
                }
                className="relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-150 hover:bg-sidebar-foreground/10 aria-[current=page]:bg-sidebar-foreground/12 aria-[current=page]:font-semibold aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:start-0 aria-[current=page]:before:w-0.75 aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-sidebar-accent lg:min-h-10 aria-[current=page]:[&_svg]:text-sidebar-accent"
              >
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
