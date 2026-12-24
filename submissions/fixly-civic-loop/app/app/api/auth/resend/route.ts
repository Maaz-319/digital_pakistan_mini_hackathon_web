import { handler, json, requireUser, sameOrigin, rateLimit } from "@/lib/server/http";
import { makeToken } from "@/lib/server/auth";
import { sendMail, appUrl, showDevLinks } from "@/lib/server/mail";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`resend:${me.id}`, 3, 3600);
  if (me.verified) return json({ ok: true, already: true });
  const link = `${appUrl(req)}/verify?token=${makeToken("verify", me.id, 48)}`;
  await sendMail(me.email, "Confirm your Fixly email", `Confirm your email:\n${link}\n\nThe link works for 48 hours.`).catch((e) => console.error("mail failed", e));
  return json({ ok: true, devLink: showDevLinks() ? link : undefined });
});
