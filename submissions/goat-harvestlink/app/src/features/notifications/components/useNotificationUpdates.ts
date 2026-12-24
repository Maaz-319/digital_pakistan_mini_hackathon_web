"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useEffectEvent, useRef } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * Reads the page again when this user gets a notification. While there is no connection, it
 * is read again on each navigation instead (docs/API_AND_SERVER_ACTIONS.md, section 8).
 */
export function useNotificationUpdates(userId: string): void {
  const router = useRouter();
  const pathname = usePathname();
  const isConnected = useRef(false);

  const refresh = useEffectEvent(() => router.refresh());

  useEffect(() => {
    let isActive = true;
    let leave: (() => void) | undefined;

    async function connect() {
      // Loaded after the page is ready, because the first view does not need it.
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      await supabase.realtime.setAuth();
      if (!isActive) return;
      const channel: RealtimeChannel = supabase
        .channel(`notifications:${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          () => refresh(),
        )
        // "SUBSCRIBED" can come seconds before the database is really followed, and nothing
        // is repeated afterwards. This message says that it is, also after a lost connection.
        .on("system", {}, ({ extension, status }) => {
          if (extension !== "postgres_changes" || status !== "ok") return;
          isConnected.current = true;
          // Something may have arrived before the connection, or while it was down.
          refresh();
        })
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") isConnected.current = false;
        });
      leave = () => void supabase.removeChannel(channel);
    }

    // Without a connection the page still works, so there is nothing to show.
    connect().catch(() => {});
    return () => {
      isActive = false;
      isConnected.current = false;
      leave?.();
    };
  }, [userId]);

  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (!isConnected.current) router.refresh();
  }, [pathname, router]);
}
