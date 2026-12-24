import "server-only";
import { mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { DATA_DIR } from "./db";

/**
 * WhatsApp sending. Order of use:
 *  1. Meta WhatsApp Business (WHATSAPP_TOKEN + WHATSAPP_PHONE_ID), the official route.
 *  2. A linked WhatsApp account: an admin scans a QR code once (Admin > Settings). Unofficial, uses WhatsApp Web.
 *  3. FIXLY_WHATSAPP_OUTBOX=1 writes messages to ./data/outbox (tests only).
 * Otherwise sending fails with a clear error.
 */
const AUTH_DIR = path.join(/*turbopackIgnore: true*/ DATA_DIR, "wa-auth");
type Status = "off" | "starting" | "qr" | "open";
type Sock = { sendMessage: (jid: string, c: { text: string }) => Promise<unknown>; onWhatsApp: (...j: string[]) => Promise<{ jid: string; exists: boolean }[] | undefined>; end: (e?: Error) => void; logout: () => Promise<void> };
type St = { status: Status; qr: string | null; sock: Sock | null; starting: Promise<void> | null; stopped: boolean; me: string | null };
const g = globalThis as typeof globalThis & { __fixlyWa?: St };
const st = (): St => (g.__fixlyWa ??= { status: "off", qr: null, sock: null, starting: null, stopped: false, me: null });

const meta = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
const outbox = () => process.env.FIXLY_WHATSAPP_OUTBOX === "1";
export const hasLinkedSession = () => existsSync(path.join(AUTH_DIR, "creds.json"));
/** True when a real send is possible right now or can be started. */
export const whatsappLive = () => meta() || st().status === "open" || hasLinkedSession() || outbox();

export async function whatsappState() {
  const s = st();
  return { status: meta() ? ("meta" as const) : s.status, linked: hasLinkedSession(), qr: s.qr ? await QRCode.toDataURL(s.qr, { margin: 1, width: 280, color: { dark: "#061c16", light: "#ffffff" } }) : null, me: s.me };
}

async function connect(): Promise<void> {
  const s = st(); s.stopped = false; s.status = "starting";
  const B = await import("@whiskeysockets/baileys"); const pino = (await import("pino")).default;
  mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await B.useMultiFileAuthState(AUTH_DIR); const logger = pino({ level: "silent" });
  const sock = B.default({ auth: { creds: state.creds, keys: B.makeCacheableSignalKeyStore(state.keys, logger) }, logger, browser: ["Fixly", "Chrome", "1.0"], markOnlineOnConnect: false, syncFullHistory: false });
  s.sock = sock as unknown as Sock;
  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", (u) => {
    if (u.qr) { s.qr = u.qr; s.status = "qr"; }
    if (u.connection === "open") { s.status = "open"; s.qr = null; s.me = sock.user?.id?.split(":")[0]?.split("@")[0] ?? null; }
    if (u.connection === "close") {
      const code = (u.lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
      s.sock = null; s.qr = null; s.status = "off"; s.me = null; s.starting = null;
      if (code === B.DisconnectReason.loggedOut) { rmSync(AUTH_DIR, { recursive: true, force: true }); return; }
      if (code === B.DisconnectReason.connectionReplaced || s.stopped) return;
      setTimeout(() => { if (!st().sock && !st().stopped) void startWhatsapp().catch((e) => console.error("whatsapp reconnect failed", e)); }, code === B.DisconnectReason.restartRequired ? 0 : 3000);
    }
  });
}
/** Starts (or reuses) the linked-account connection. Without a saved session it shows a QR code to scan. */
export function startWhatsapp(): Promise<void> {
  const s = st(); if (s.sock) return Promise.resolve();
  return (s.starting ??= connect().catch((e) => { s.starting = null; s.status = "off"; throw e; }));
}
export async function stopWhatsapp(logout: boolean) {
  const s = st(); s.stopped = true;
  try { if (logout) await s.sock?.logout(); else s.sock?.end(); } catch { /* already closed */ }
  s.sock = null; s.qr = null; s.status = "off"; s.me = null; s.starting = null;
  if (logout) rmSync(AUTH_DIR, { recursive: true, force: true });
}
async function whenOpen(ms: number) { const s = st(); const t = Date.now(); while (s.status !== "open" && Date.now() - t < ms) await new Promise((r) => setTimeout(r, 250)); return s.status === "open"; }

export { normalizePhone } from "../phone";
export const maskPhone = (p: string) => p.slice(0, 4) + " " + "•".repeat(Math.max(3, p.length - 7)) + p.slice(-3);

export async function sendWhatsApp(to: string, text: string) {
  if (meta()) {
    const r = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace(/\D/g, ""), type: "text", text: { body: text } }),
    });
    if (!r.ok) throw new Error(`WhatsApp API ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return;
  }
  if (outbox()) {
    const dir = path.join(/*turbopackIgnore: true*/ DATA_DIR, "outbox"); mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, `${Date.now()}-whatsapp-${to.replace(/\D/g, "")}.txt`), `To: ${to}\n\n${text}\n`); return;
  }
  if (!hasLinkedSession() && st().status !== "open") throw new Error("NOT_CONNECTED");
  await startWhatsapp();
  if (!(await whenOpen(20000))) throw new Error("NOT_CONNECTED");
  const digits = to.replace(/\D/g, "");
  const found = await st().sock!.onWhatsApp(`${digits}@s.whatsapp.net`).catch(() => undefined);
  if (found && found[0] && !found[0].exists) throw new Error("NOT_ON_WHATSAPP");
  await st().sock!.sendMessage(found?.[0]?.jid ?? `${digits}@s.whatsapp.net`, { text });
}
