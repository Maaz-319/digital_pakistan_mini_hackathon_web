"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { SiteNav } from "@/components/SiteChrome";
import { Scene } from "@/components/Scene";
export default function Page() {
  const [email, setEmail] = useState(""); const [done, setDone] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); const r = await api<{ devLink?: string }>("/api/auth/forgot", { email }); setBusy(false); if (!r.ok) setErr(r.error ?? ""); else setDone(r.data.devLink ?? ""); };
  return <><SiteNav /><Scene /><main id="main" className="authwrap">{done === null ? (
    <form className="authcard" onSubmit={go} noValidate autoComplete="off"><h1 className="d">Reset your password</h1><p className="muted">Enter your email. If it has an account, we send a link that works for one hour.</p>
      <div><label className="label" htmlFor="e">Email</label><input id="e" className="field" type="email" autoComplete="off" value={email} onChange={(x) => setEmail(x.target.value)} required /></div>
      {err && <p className="err" role="alert">{err}</p>}<button className="btn primary block" disabled={busy}>{busy ? "Sending…" : "Send the link"}</button><p className="muted"><Link href="/login" style={{ color: "var(--lime-400)", fontWeight: 600 }}>Back to log in</Link></p></form>
  ) : <div className="authcard"><h1 className="d">Check your email</h1><p className="muted" role="status">If {email} has an account, a reset link is on its way.</p>
    {done && <p className="notice">No mail server is set up. <Link href={done.replace(/^https?:\/\/[^/]+/, "")} style={{ textDecoration: "underline" }}>Open the reset link</Link></p>}</div>}</main></>;
}
