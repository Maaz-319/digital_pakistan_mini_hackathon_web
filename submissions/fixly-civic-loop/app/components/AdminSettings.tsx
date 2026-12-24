"use client";
import { useCallback, useEffect, useState } from "react";
import { MessageCircle, SlidersHorizontal, Info, AtSign, Copy, Check } from "lucide-react";
import { api } from "@/lib/api";

function Card({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub: string; children: React.ReactNode }) {
  return (<section className="card acc-sec as-card"><header><span className="acc-ico" aria-hidden="true">{icon}</span><div><h2>{title}</h2><p className="muted">{sub}</p></div></header><div className="acc-body as-body">{children}</div></section>);
}

type WaState = { status: "meta" | "off" | "starting" | "qr" | "open"; linked: boolean; qr: string | null; me: string | null };
/** Link a WhatsApp account by scanning a QR code. Messages to citizens are then sent from that account. */
export function WhatsAppSender() {
  const [w, setW] = useState<WaState | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await api<WaState>("/api/admin/whatsapp"); if (r.ok) setW(r.data); }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!w || (w.status !== "qr" && w.status !== "starting")) return; const t = setInterval(load, 2500); return () => clearInterval(t); }, [w, load]);
  const act = async (method: "POST" | "DELETE") => { setBusy(true); setErr(""); const r = await api<WaState>("/api/admin/whatsapp", {}, method); setBusy(false); if (!r.ok) { setErr(r.error ?? ""); return; } setW(r.data); };
  const st = !w ? { tone: "wait", title: "Checking…", sub: "Looking up the sender status." }
    : w.status === "meta" ? { tone: "on", title: "Connected", sub: "Messages go out through WhatsApp Business." }
    : w.status === "open" ? { tone: "on", title: "Connected", sub: w.me ? `Sending from +${w.me}` : "Ready to send." }
    : w.status === "qr" ? { tone: "wait", title: "Waiting for you to scan", sub: "Scan the code below with the phone you want to send from." }
    : w.status === "starting" ? { tone: "wait", title: "Connecting…", sub: "This takes a few seconds." }
    : w.linked ? { tone: "off", title: "Disconnected", sub: "A saved session exists. Reconnect to start sending again." }
    : { tone: "off", title: "Not linked", sub: "No WhatsApp account is linked yet." };
  return (<Card icon={<MessageCircle size={20} />} title="WhatsApp sender" sub="Codes and updates go to citizens from the WhatsApp account linked here.">
    <div className={`as-st ${st.tone}`} role="status"><span className="as-dot" aria-hidden="true" /><div><b>{st.title}</b><small>{st.sub}</small></div><span className="as-badge">{st.tone === "on" ? "On" : st.tone === "wait" ? "Pending" : "Off"}</span></div>
    {w?.status === "qr" && w.qr && <div className="as-qr">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={w.qr} alt="WhatsApp link code" width={200} height={200} />
      <ol className="as-steps"><li>Open WhatsApp on the phone</li><li>Go to Settings, then Linked devices</li><li>Tap Link a device and scan this code</li></ol></div>}
    {err && <p className="err" role="alert">{err}</p>}
    {w && w.status !== "meta" && <div className="acc-row">
      {w.status !== "open" && w.status !== "qr" && w.status !== "starting" && <button className="btn primary sm" disabled={busy} onClick={() => act("POST")}>{w.linked ? "Reconnect" : "Link WhatsApp"}</button>}
      {(w.status === "open" || w.status === "qr" || w.linked) && <button className="btn ghost sm" disabled={busy} onClick={() => act("DELETE")}>{w.status === "qr" ? "Cancel" : "Unlink"}</button>}</div>}
    <aside className="as-warn"><Info size={16} aria-hidden="true" /><p>WhatsApp does not officially allow apps to use WhatsApp Web. Use a number you can afford to lose, and never send bulk messages.</p></aside>
  </Card>);
}

/** Daily complaint limit and the fast test timers. */
export function LimitsAndTimers() {
  const [s, setS] = useState<{ dailyLimit: number; fast: boolean } | null>(null); const [n, setN] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(true); const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ settings: { dailyLimit: number; fast: boolean } }>("/api/admin").then((r) => { if (r.ok) { setS(r.data.settings); setN(String(r.data.settings.dailyLimit)); } }); }, []);
  if (!s) return <Card icon={<SlidersHorizontal size={20} />} title="Limits and timers" sub="Loading…"><div className="skel" style={{ width: "60%" }} /></Card>;
  const patch = async (b: object, done: string) => { setBusy(true); setMsg(""); const r = await api("/api/admin", b, "PATCH"); setBusy(false); setOk(r.ok); setMsg(r.ok ? done : r.error ?? "Could not save."); if (r.ok) { const g = await api<{ settings: { dailyLimit: number; fast: boolean } }>("/api/admin"); if (g.ok) { setS(g.data.settings); setN(String(g.data.settings.dailyLimit)); } } };
  const v = Math.round(+n); const valid = Number.isFinite(v) && v >= 1 && v <= 50;
  return (<Card icon={<SlidersHorizontal size={20} />} title="Limits and timers" sub="How many complaints one person can file, and an optional fast mode for testing.">
    <form className="as-row" onSubmit={(e) => { e.preventDefault(); if (valid) patch({ daily_limit: v }, "Daily limit saved."); }}>
      <div className="as-rt"><label htmlFor="as-dl"><b>Complaints per person per day</b></label><small>Between 1 and 50.</small></div>
      <div className="as-rc"><input id="as-dl" className="field as-num" type="number" inputMode="numeric" min={1} max={50} value={n} onChange={(e) => { setN(e.target.value); setMsg(""); }} aria-invalid={!valid} /><button className="btn primary sm" disabled={busy || !valid || v === s.dailyLimit}>Save</button></div>
    </form>
    {!valid && <p className="err" role="alert">Enter a whole number from 1 to 50.</p>}
    <div className="as-row"><div className="as-rt"><b>Fast test timers</b><small>2-minute timers, 3 upvotes, 3 complaints a day. Turn off for real use.</small></div>
      <label className="acc-switch"><input type="checkbox" checked={s.fast} disabled={busy} onChange={(e) => patch({ fast_timers: e.target.checked }, e.target.checked ? "Fast test timers are on." : "Fast test timers are off.")} /><span /><em>{s.fast ? "On" : "Off"}</em></label></div>
    {msg && <p className={ok ? "acc-ok" : "err"} role={ok ? "status" : "alert"}>{msg}</p>}
  </Card>);
}

type XS = { configured: boolean; connected: boolean; username: string | null; name: string | null; connectedAt: string | null; callbackUrl: string };
/** Connect the X account that approved drafts are posted from. */
export function XAccount() {
  const [xerr, setXerr] = useState(false); const [x, setX] = useState<XS | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(true); const [copied, setCopied] = useState(false);
  const load = useCallback(async () => { const r = await api<XS>("/api/admin/x"); if (r.ok) { setX(r.data); setXerr(false); } else setXerr(true); }, []);
  useEffect(() => {
    load(); const q = new URLSearchParams(location.search); const r = q.get("x"); if (!r) return;
    if (r === "connected") { setOk(true); setMsg(`Connected as @${q.get("u") ?? "your account"}.`); } else if (r === "denied") { setOk(false); setMsg("You did not allow Fixly on X, so nothing was connected."); } else { setOk(false); setMsg(q.get("m") ?? "Could not connect X."); }
    history.replaceState(null, "", location.pathname);
  }, [load]);
  const connect = async () => { setBusy(true); setMsg(""); const r = await api<{ url: string }>("/api/admin/x/connect", {}); if (!r.ok) { setBusy(false); setOk(false); setMsg(r.error ?? "Could not start."); return; } location.href = r.data.url; };
  const disconnect = async () => { if (!confirm(`Disconnect @${x?.username}? Approved drafts will go back to "Open in X" until you connect again.`)) return; setBusy(true); const r = await api("/api/admin/x", undefined, "DELETE"); setBusy(false); setOk(r.ok); setMsg(r.ok ? "X account disconnected." : r.error ?? "Could not disconnect."); load(); };
  const copy = async () => { if (!x) return; try { await navigator.clipboard.writeText(x.callbackUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };
  const tone = xerr && !x ? "off" : !x ? "wait" : x.connected ? "on" : "off";
  return (<Card icon={<AtSign size={20} />} title="X account" sub="Approved drafts can be posted to this account with one click.">
    <div className={`as-st ${tone}`} role="status"><span className="as-dot" aria-hidden="true" /><div><b>{!x ? (xerr ? "Could not load" : "Checking…") : x.connected ? `Connected as @${x.username}` : x.configured ? "Not connected" : "Not set up"}</b>
      <small>{!x ? (xerr ? "The server could not read the X settings. Restart the server and reload this page." : "Looking up the connection.") : x.connected ? `${x.name ?? "X account"} · since ${x.connectedAt ? new Date(x.connectedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "today"}` : x.configured ? "Connect the account Fixly should post from." : "The server needs the X app keys first."}</small></div>
      <span className="as-badge">{!x && !xerr ? "…" : x?.connected ? "On" : "Off"}</span></div>
    {x && !x.configured && <ol className="as-steps as-box">
      <li>At developer.x.com, create an app and give it <b>Read and write</b> permission.</li>
      <li>Turn on <b>OAuth 2.0</b> (web app) and add this callback URL:<span className="as-url"><code>{x.callbackUrl}</code><button type="button" className="btn ghost sm" onClick={copy}>{copied ? <><Check size={14} aria-hidden="true" /> Copied</> : <><Copy size={14} aria-hidden="true" /> Copy</>}</button></span></li>
      <li>Put the app&apos;s keys in <code>.env.local</code> as <code>X_CLIENT_ID</code> and <code>X_CLIENT_SECRET</code>, then restart the server.</li></ol>}
    {msg && <p className={ok ? "acc-ok" : "err"} role={ok ? "status" : "alert"}>{msg}</p>}
    {x?.configured && <div className="acc-row">{x.connected
      ? <button className="btn ghost sm" disabled={busy} onClick={disconnect}>Disconnect</button>
      : <button className="btn primary sm" disabled={busy} onClick={connect}>{busy ? "Opening X…" : "Connect X account"}</button>}</div>}
    <aside className="as-warn as-info"><Info size={16} aria-hidden="true" /><p>Fixly asks X only for permission to read your profile and post. Nothing is posted by itself: a post goes out only when an admin approves a draft and presses <b>Post now</b>. You can disconnect here, or remove access in X settings, at any time.</p></aside>
  </Card>);
}
