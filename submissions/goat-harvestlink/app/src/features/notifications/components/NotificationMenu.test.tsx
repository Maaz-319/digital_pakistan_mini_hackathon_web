import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { toast } from "sonner";
import { beforeEach, expect, test, vi } from "vitest";
import en from "../../../../messages/en.json";
import type { NotificationItem } from "../queries";
import { NotificationMenu } from "./NotificationMenu";

const { markNotificationsRead } = vi.hoisted(() => ({ markNotificationsRead: vi.fn() }));
vi.mock("../actions", () => ({ markNotificationsRead }));
vi.mock("./useNotificationUpdates", () => ({ useNotificationUpdates: vi.fn() }));
vi.mock("sonner", () => ({ toast: { info: vi.fn() } }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, ...props }: { href: string }) => <a href={href} {...props} />,
}));

const item = (changes: Partial<NotificationItem>): NotificationItem => ({
  id: crypto.randomUUID(),
  code: "organization.approved",
  href: null,
  read_at: null,
  created_at: "2026-12-23T10:05:00Z",
  ...changes,
});

async function open(items: NotificationItem[], unreadCount: number) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <NotificationMenu userId="user-1" notifications={{ items, unreadCount }} />
    </NextIntlClientProvider>,
  );
  await userEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
}

beforeEach(() => {
  markNotificationsRead.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

test("says when there is nothing yet", async () => {
  await open([], 0);
  expect(screen.getByText(en.notifications.empty)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull();
});

test("a code without a text still says that something happened", async () => {
  await open([item({ code: "something.new", href: "/unknown/1" })], 1);
  expect(screen.getByText(en.notifications.items.other)).toBeVisible();
  // Its page does not exist, so it is not a link.
  expect(screen.queryByRole("link")).toBeNull();
});

test("pressing a notification marks only that one", async () => {
  const first = item({});
  await open([first, item({ code: "organization.suspended" })], 2);
  await userEvent.click(screen.getByText(en.notifications.items.organization.approved));
  expect(markNotificationsRead).toHaveBeenCalledExactlyOnceWith({ ids: [first.id] });
});

test("shows a failure instead of pretending it worked", async () => {
  markNotificationsRead.mockResolvedValue({ ok: false, code: "UNAUTHENTICATED" });
  await open([item({})], 1);
  await userEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
  expect(await screen.findByText(en.errors.UNAUTHENTICATED)).toBeVisible();
});

test("announces what is new in the list once, but not what was there before", () => {
  const menu = (items: NotificationItem[]) => (
    <NextIntlClientProvider locale="en" messages={en}>
      <NotificationMenu userId="user-1" notifications={{ items, unreadCount: 1 }} />
    </NextIntlClientProvider>
  );
  const old = item({ code: "organization.pending" });
  const added = item({});
  const { rerender } = render(menu([old]));
  expect(toast.info).not.toHaveBeenCalled();
  rerender(menu([added, old]));
  rerender(menu([{ ...added }, old]));
  expect(toast.info).toHaveBeenCalledExactlyOnceWith(
    en.notifications.items.organization.approved,
  );
});
