import "server-only";
import { cache } from "react";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type NotificationItem = Pick<
  Tables<"notifications">,
  "id" | "code" | "href" | "read_at" | "created_at"
>;

export type Notifications = { items: NotificationItem[]; unreadCount: number };

const LATEST = 20;

/** The bell and the dashboard both ask for it during one request. */
export const getNotifications = cache(async (userId: string): Promise<Notifications> => {
  const supabase = await createClient();
  const [latest, unread] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, code, href, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LATEST),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
  ]);
  if (latest.error) {
    throw new Error(`Could not read notifications (${latest.error.code})`);
  }
  if (unread.error) throw new Error(`Could not count notifications (${unread.status})`);
  return { items: latest.data, unreadCount: unread.count ?? 0 };
});
