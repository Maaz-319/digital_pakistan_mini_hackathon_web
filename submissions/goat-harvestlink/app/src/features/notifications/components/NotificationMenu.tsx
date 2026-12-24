"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DateText } from "@/components/shared/DateText";
import { figure } from "@/components/shared/figure";
import { FormError } from "@/components/shared/form/FormMessages";
import { hasPage } from "@/components/shell/navigation";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from "@/i18n/navigation";
import type { Failure } from "@/lib/errors";
import { markNotificationsRead } from "../actions";
import { toNotificationCode } from "../codes";
import type { NotificationItem, Notifications } from "../queries";
import { useNotificationUpdates } from "./useNotificationUpdates";

type NotificationMenuProps = { userId: string; notifications: Notifications };

export function NotificationMenu({ userId, notifications }: NotificationMenuProps) {
  const t = useTranslations();
  const { items, unreadCount } = notifications;
  const [isOpen, setIsOpen] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isPending, startTransition] = useTransition();

  useNotificationUpdates(userId);

  // Announces what was not in the list before, however the list was updated.
  const known = useRef(new Set(items.map(({ id }) => id)));
  const announce = useEffectEvent((code: string) =>
    toast.info(t(`notifications.items.${toNotificationCode(code)}`)),
  );
  useEffect(() => {
    for (const { id, code, read_at } of items) {
      if (known.current.has(id)) continue;
      known.current.add(id);
      if (read_at === null) announce(code);
    }
  }, [items]);

  function markRead(ids?: string[]) {
    setFailure(null);
    startTransition(async () => {
      const result = await markNotificationsRead({ ids });
      if (!result.ok) setFailure(result);
    });
  }

  function renderItem({ id, code, href, read_at, created_at }: NotificationItem) {
    const isUnread = read_at === null;
    const content = (
      <>
        <span className="flex items-start gap-2">
          <span className={isUnread ? "flex-1 font-medium" : "flex-1"}>
            {t(`notifications.items.${toNotificationCode(code)}`)}
          </span>
          {isUnread && (
            <span className="rounded-md bg-active-tint px-3 text-xs font-medium text-active">
              {t("notifications.new")}
            </span>
          )}
        </span>
        <span className="block text-xs text-muted-foreground">
          <DateText value={created_at} showTime />
        </span>
      </>
    );
    const className = "block w-full rounded-md p-2 text-start text-sm hover:bg-muted";
    const markThisRead = () => isUnread && markRead([id]);

    if (href && hasPage(href)) {
      return (
        <Link
          href={href}
          className={className}
          onClick={() => {
            markThisRead();
            setIsOpen(false);
          }}
        >
          {content}
        </Link>
      );
    }
    if (!isUnread) return <div className="p-2 text-sm">{content}</div>;
    return (
      <button type="button" className={className} onClick={markThisRead}>
        {content}
      </button>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("notifications.open", { count: unreadCount })}
        >
          <Bell aria-hidden strokeWidth={1.75} />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute end-0 top-0 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[13px] leading-5 text-primary-foreground"
            >
              {figure(unreadCount > 99 ? "99+" : unreadCount)}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={t("common.notifications")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("common.notifications")}</h2>
          {unreadCount > 0 && (
            <Button variant="outline" pending={isPending} onClick={() => markRead()}>
              {t("notifications.markAllRead")}
            </Button>
          )}
        </div>
        <FormError failure={failure} />
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t("notifications.empty")}</p>
        ) : (
          <ul className="-mx-2 mt-3 flex flex-col divide-y">
            {items.map((item) => (
              <li key={item.id} className="py-1">
                {renderItem(item)}
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
