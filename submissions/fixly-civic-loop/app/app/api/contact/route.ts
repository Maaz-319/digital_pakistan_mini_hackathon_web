import { z } from "zod";
import { handler, json, sameOrigin, rateLimit, clientIp, HttpError } from "@/lib/server/http";
import { submitContact, CONTACT_TOPICS } from "@/lib/server/service";

const S = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]).default(""),
  topic: z.string().refine((t) => (CONTACT_TOPICS as readonly string[]).includes(t)),
  message: z.string().trim().min(10).max(1500),
  website: z.string().max(0).optional(),
});
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`contact:${clientIp(req)}`, 5, 3600);
  const p = S.safeParse(await req.json().catch(() => ({})));
  if (!p.success) throw new HttpError(400, "Please check your name, the email (if you add one) and write at least a short message.");
  submitContact({ name: p.data.name, email: p.data.email, topic: p.data.topic, message: p.data.message });
  return json({ ok: true }, 201);
});
