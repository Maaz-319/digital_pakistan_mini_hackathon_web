"use client";
import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";

export function ContactForm({ topics }: { topics: readonly string[] }) {
  const [topic, setTopic] = useState(topics[0]); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const body = { name: f.get("name"), email: f.get("email") ?? "", topic, message: f.get("message"), website: f.get("website") ?? "" };
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) setDone(true); else setErr((await r.json().catch(() => ({}))).error ?? "Could not send. Please try again.");
    } catch { setErr("No connection. Please try again."); }
    setBusy(false);
  }
  if (done) return (
    <div className="ct-form ct-done" role="status"><CheckCircle2 size={40} aria-hidden="true" /><h2>Message sent</h2><p>Thank you. We have your message. If you left an email, any reply will go there.</p></div>
  );
  return (
    <form className="ct-form" onSubmit={submit} noValidate>
      <h2>Send a message</h2>
      <div className="ct-topics" role="group" aria-label="Topic">
        {topics.map((t) => <button type="button" key={t} aria-pressed={t === topic} className={t === topic ? "on" : ""} onClick={() => setTopic(t)}>{t}</button>)}
      </div>
      <div className="ct-row">
        <div><label className="label" htmlFor="ct-name">Your name</label><input id="ct-name" name="name" className="field" autoComplete="name" required maxLength={80} /></div>
        <div><label className="label" htmlFor="ct-email">Email <span className="muted">(optional, for a reply)</span></label><input id="ct-email" name="email" type="email" className="field" autoComplete="email" maxLength={120} /></div>
      </div>
      <label className="label" htmlFor="ct-msg">Message</label>
      <textarea id="ct-msg" name="message" className="field" rows={6} required minLength={10} maxLength={1500} placeholder="Tell us what you need." />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="ct-hp" />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}><Send size={16} aria-hidden="true" /> {busy ? "Sending…" : "Send message"}</button>
      <p className="ct-note">To report a street problem, use <a href="/report">Report an issue</a> instead.</p>
    </form>
  );
}
