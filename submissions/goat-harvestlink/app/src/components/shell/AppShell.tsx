"use client";

import { Ellipsis, LogOut, Menu } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Brand, BrandMark } from "./Brand";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { navigationByRole, type NavigationItem, type UserRole } from "./navigation";
import { NavigationList } from "./NavigationList";
import { SkipLink } from "./SkipLink";

const BOTTOM_BAR_ITEMS = 4;

/** Server Actions for the signed-in person. The development gallery has none. */
export type AccountActions = {
  saveLocale: (locale: AppLocale) => Promise<unknown>;
  signOut: (locale: AppLocale) => Promise<void>;
};

type MenuProps = { items: readonly NavigationItem[]; account?: AccountActions };

function SignOutButton({ account }: { account: AccountActions }) {
  const t = useTranslations("common");
  const locale = useLocale();
  return (
    <form action={account.signOut.bind(null, locale)}>
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-start text-sm hover:bg-sidebar-foreground/10"
      >
        <LogOut aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
        {t("signOut")}
      </button>
    </form>
  );
}

function MenuSheet({ items, account, trigger }: MenuProps & { trigger: ReactNode }) {
  const t = useTranslations("common");
  const pathname = usePathname();
  // Remembering where it was opened closes the menu after navigation.
  const [openedOn, setOpenedOn] = useState<string | null>(null);

  return (
    <Sheet
      open={openedOn === pathname}
      onOpenChange={(open) => setOpenedOn(open ? pathname : null)}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        aria-describedby={undefined}
        className="gap-4 bg-sidebar p-3 text-sidebar-foreground [&_[data-slot=button]]:text-sidebar-foreground [&_[data-slot=button]]:hover:bg-sidebar-foreground/10"
      >
        <SheetTitle className="flex min-h-11 items-center px-3 pe-12 text-lg font-semibold">
          {t("menu")}
        </SheetTitle>
        <NavigationList items={items} />
        {account && <SignOutButton account={account} />}
      </SheetContent>
    </Sheet>
  );
}

function BottomBar({ items, account }: MenuProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const cell =
    "flex min-h-14 w-full flex-col items-center gap-0.5 border-t-2 border-transparent px-1 pt-1.5 text-center text-xs text-muted-foreground";

  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card shadow-overlay md:hidden"
    >
      <ul className="flex items-stretch">
        {items.slice(0, BOTTOM_BAR_ITEMS).map(({ label, href, icon: Icon, planned }) => (
          <li key={href} className="min-w-0 flex-1">
            {planned ? (
              <span className={`${cell} text-muted-foreground`}>
                <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                {t(`nav.${label}`)}
                <span className="sr-only">{t("common.planned")}</span>
              </span>
            ) : (
              <Link
                href={href}
                aria-current={pathname.startsWith(href) ? "page" : undefined}
                className={`${cell} aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary`}
              >
                <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                {t(`nav.${label}`)}
              </Link>
            )}
          </li>
        ))}
        <li className="min-w-0 flex-1">
          <MenuSheet
            items={items}
            account={account}
            trigger={
              <button type="button" className={cell}>
                <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
                {t("common.more")}
              </button>
            }
          />
        </li>
      </ul>
    </nav>
  );
}

type AppShellProps = {
  role: UserRole;
  account?: AccountActions;
  /** The bell at the end of the top bar. */
  notifications?: ReactNode;
  /** Whose account this is. */
  member?: { organization: string };
  children: ReactNode;
};

/** Signed-in layout. The role comes from the session. */
export function AppShell(props: AppShellProps) {
  const { role, account, notifications, member, children } = props;
  const t = useTranslations();
  const items = navigationByRole[role];

  return (
    <div className="lg:ps-64">
      <SkipLink />
      <aside className="fixed inset-y-0 start-0 hidden w-64 flex-col gap-5 overflow-y-auto bg-sidebar p-3 text-sidebar-foreground lg:flex">
        <Brand className="min-h-11 px-3" />
        <nav aria-label={t("nav.main")} className="flex-1">
          <NavigationList items={items} />
        </nav>
        {account && (
          <div className="border-t border-sidebar-foreground/15 pt-3">
            <SignOutButton account={account} />
          </div>
        )}
      </aside>
      <div className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b bg-card px-4 md:px-6">
        <div className="hidden md:block lg:hidden">
          <MenuSheet
            items={items}
            account={account}
            trigger={
              <Button variant="ghost" size="icon" aria-label={t("common.menu")}>
                <Menu aria-hidden />
              </Button>
            }
          />
        </div>
        <p className="font-semibold lg:hidden">
          {/* Three languages and the bell leave no room for the name on small phones. */}
          <span className="flex items-center gap-2">
            <BrandMark />
            <bdi lang="en" className="max-sm:sr-only">
              {t("common.appName")}
            </bdi>
          </span>
        </p>
        {member && (
          <p className="hidden min-w-0 text-sm lg:block">
            <bdi className="font-semibold">{member.organization}</bdi>
            <span className="text-muted-foreground">
              {" · "}
              {t(`roles.${role}`)}
            </span>
          </p>
        )}
        <div className="ms-auto flex items-center gap-1">
          <LanguageSwitcher onChoose={account?.saveLocale} />
          {notifications}
        </div>
      </div>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 pt-5 pb-32 outline-none md:px-6 md:pt-8 md:pb-16"
      >
        {children}
      </main>
      <BottomBar items={items} account={account} />
    </div>
  );
}
