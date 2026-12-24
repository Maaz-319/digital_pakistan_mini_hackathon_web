"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { SiteNav } from "@/components/SiteChrome";
import { PasswordInput } from "@/components/PasswordInput";
import { Scene } from "@/components/Scene";
function Form() {
  const t = useSearchParams().get("token") ?? ""; const [pw, setPw] = useState(""); const [ok, setOk] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); const r = await api("/api/auth/reset", { token: t, password: pw }); setBusy(false); if (r.ok) setOk(true); else setErr(r.error ?? ""); };
  if (ok) return <div className="authcard"><h1 className="d">Password changed</h1><p className="muted" role="status">You were logged out everywhere. Log in with the new password.</p><Link className="btn primary" href="/login">Log in</Link></div>;
  return <form className="authcard" onSubmit={go} noValidate><h1 className="d">Choose a new password</h1>
    <div><label className="label" htmlFor="p">New password</label><PasswordInput id="p" className="field" autoComplete="new-password" minLength={8} value={pw} onChange={(x) => setPw(x.target.value)} required /><p className="muted" style={{ marginTop: 6 }}>8 or more characters.</p></div>
    {err && <p className="err" role="alert">{err} <Link href="/forgot" style={{ textDecoration: "underline" }}>Ask for a new link</Link></p>}<button className="btn primary block" disabled={busy}>{busy ? "Saving…" : "Save password"}</button></form>;
}
export default function Page() { return <><SiteNav /><Scene /><main id="main" className="authwrap"><Suspense><Form /></Suspense></main></>; }
