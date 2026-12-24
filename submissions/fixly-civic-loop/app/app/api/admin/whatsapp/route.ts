import { handler, json, requireUser, sameOrigin } from "@/lib/server/http";
import { whatsappState, startWhatsapp, stopWhatsapp } from "@/lib/server/whatsapp";
import { audit } from "@/lib/server/service";
/** Status and QR code of the linked WhatsApp account. Admin only. */
export const GET = handler(async () => { await requireUser("admin"); return json(await whatsappState()); });
/** Start the connection. With no saved session this produces a QR code to scan. */
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); await startWhatsapp(); audit(me, "whatsapp.connect", "start"); return json(await whatsappState());
});
/** Unlink the account and delete the saved session. */
export const DELETE = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); await stopWhatsapp(true); audit(me, "whatsapp.unlink", "unlinked"); return json(await whatsappState());
});
