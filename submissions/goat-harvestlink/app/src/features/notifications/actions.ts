"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { databaseError, validationError, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { markReadSchema } from "./schema";

export async function markNotificationsRead(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = markReadSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  let update = supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.session.userId)
    .is("read_at", null);
  if (parsed.data.ids) update = update.in("id", parsed.data.ids);
  const { error } = await update;
  if (error) return databaseError(error);
  refresh();
  return { ok: true, data: undefined };
}
