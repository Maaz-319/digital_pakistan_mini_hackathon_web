"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { accountHome } from "@/lib/home";
import { SiteNav } from "@/components/SiteChrome";
import { phoneProblem } from "@/lib/phone";
import { PasswordInput } from "@/components/PasswordInput";
import { Scene } from "@/components/Scene";

function Form() {
  const r = useRouter(); const q = useSearchParams(); const { refresh, me } = useAuth();
  // already signed in: go straight to the account instead of showing the form
  useEffect(() => { if (me) { const n = q.get("next"); r.replace(n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : accountHome(me.role)); } }, [me, q, r]);
  const [f, setF] = useState({ name: "", email: "", password: "", phone: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [sent, setSent] = useState<string | null>(null); const [wa, setWa] = useState<{ phone: string; devCode?: string } | null>(null); const [code, setCode] = useState(""); const [waMsg, setWaMsg] = useState(""); const [waOk, setWaOk] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await api<{ devLink?: string; phone?: string; devCode?: string }>("/api/auth/signup", { ...f, phone: f.phone.trim() || undefined }); setBusy(false);
    if (!res.ok) { setErr(res.error ?? ""); return; }
    await refresh(); if (res.data.phone) setWa({ phone: res.data.phone, devCode: res.data.devCode }); setSent(res.data.devLink ?? "");
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const confirm = async (e: React.FormEvent) => { e.preventDefault(); const r2 = await api("/api/me/phone", { code }, "PUT"); if (!r2.ok) { setWaOk(false); setWaMsg(r2.error ?? ""); return; } setWaOk(true); setWaMsg("WhatsApp number confirmed. Updates are on."); setWa(null); };
  const next = q.get("next"); const dest = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/nearby";
  if (sent !== null) return (<div className="authcard"><h1 className="d">Check your email</h1><p className="muted">We sent a confirmation link to {f.email}. You can look around now, and report or upvote once it is confirmed.</p>
    {sent && <p className="notice">No mail server is set up. <Link href={sent.replace(/^https?:\/\/[^/]+/, "")} style={{ textDecoration: "underline" }}>Open the confirmation link</Link></p>}
    {wa && <form onSubmit={confirm} className="acc-form" style={{ marginTop: 14 }}><p className="muted">We sent a 6-digit code to {wa.phone} on WhatsApp. Enter it to get updates there.</p>
      <label className="label" htmlFor="wc">WhatsApp code</label><input id="wc" className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
      {waMsg && <p className="err" role="alert">{waMsg}</p>}<button className="btn ghost sm" disabled={code.length !== 6}>Confirm number</button><p className="muted" style={{ fontSize: 13.5 }}>You can also skip this and confirm later from Profile.</p></form>}
    {!wa && waMsg && <p className={waOk ? "acc-ok" : "err"} role="status" style={{ marginTop: 10 }}>{waMsg}</p>}
    {!wa && !waMsg && f.phone.trim() && <p className="muted" style={{ marginTop: 10 }}>We could not send the WhatsApp code just now. Add the number again from Profile.</p>}
    <button className="btn primary block" onClick={() => r.push(dest)} style={{ marginTop: 14 }}>Continue</button></div>);
  return (
    <form className="authcard" onSubmit={go} noValidate autoComplete="off">
      <h1 className="d">Create an account</h1>
      <div><label className="label" htmlFor="n">Name</label><input id="n" className="field" autoComplete="off" value={f.name} onChange={set("name")} required /><p className="muted" style={{ marginTop: 6 }}>Only you and an admin ever see it.</p></div>
      <div><label className="label" htmlFor="e">Email</label><input id="e" className="field" type="email" autoComplete="off" value={f.email} onChange={set("email")} required /></div>
      <div><label className="label" htmlFor="p">Password</label><PasswordInput id="p" className="field" autoComplete="new-password" minLength={8} value={f.password} onChange={set("password")} required /><p className="muted" style={{ marginTop: 6 }}>8 or more characters.</p></div>
      <div><label className="label" htmlFor="ph">WhatsApp number <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label><input id="ph" className="field" type="tel" inputMode="tel" autoComplete="off" placeholder="0300 1234567" value={f.phone} onChange={set("phone")} maxLength={30} aria-invalid={!!phoneProblem(f.phone)} />{phoneProblem(f.phone) && <p className="err" role="alert" style={{ marginTop: 6 }}>{phoneProblem(f.phone)}</p>}<p className="muted" style={{ marginTop: 6 }}>Get complaint updates on WhatsApp. We send a code to confirm it is yours.</p></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary block" disabled={busy || !!phoneProblem(f.phone)}>{busy ? "Creating…" : "Create account"}</button>
      <p className="muted">Already have one? <Link href="/login" style={{ color: "var(--lime-400)", fontWeight: 600 }}>Log in</Link></p>
    </form>
  );
}
export default function Page() { return (<><SiteNav /><Scene /><main id="main" className="authwrap"><Suspense><Form /></Suspense></main></>); }
