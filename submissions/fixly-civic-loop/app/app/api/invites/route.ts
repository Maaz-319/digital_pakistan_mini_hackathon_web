import { z } from "zod";
import { handler, json, requireUser, sameOrigin, HttpError, rateLimit } from "@/lib/server/http";
import { makeToken } from "@/lib/server/auth";
import { checkInvite, team, audit } from "@/lib/server/service";
import { sendMail, appUrl, showDevLinks } from "@/lib/server/mail";
const S = z.object({ email: z.string().trim().toLowerCase().email().max(120), departmentId: z.number().int(), branchId: z.number().int().nullable().optional(), head: z.boolean().optional() });
export const GET = handler(async () => json(team(await requireUser("department", "admin"))));
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("department", "admin"); rateLimit(`invite:${me.id}`, 20, 3600);
  const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Enter an email and choose a department.");
  const i = { email: p.data.email, departmentId: p.data.departmentId, branchId: p.data.branchId ?? null, head: !!p.data.head };
  checkInvite(me, i);
  const link = `${appUrl(req)}/invite?token=${makeToken("invite", null, 72, i, me.id)}`;
  await sendMail(i.email, "You are invited to Fixly", `${me.name} invited you to handle complaints on Fixly${i.head ? " as a department head" : ""}.\nAccept and choose a password:\n${link}\n\nThe link works for 72 hours.`).catch((e) => console.error("mail failed", e));
  audit(me, "invite.create", `${i.email} dept ${i.departmentId}${i.head ? " head" : ""}`);
  return json({ ok: true, devLink: showDevLinks() ? link : undefined });
});
