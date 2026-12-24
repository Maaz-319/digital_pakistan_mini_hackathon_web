"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { accountHome } from "@/lib/home";
import { SiteNav } from "@/components/SiteChrome";
import { PasswordInput } from "@/components/PasswordInput";
import { Scene } from "@/components/Scene";

function Form() {
  const r = useRouter(); const q = useSearchParams(); const { refresh, me } = useAuth();
  // already signed in: go straight to the account instead of showing the form
  useEffect(() => { if (me) { const n = q.get("next"); r.replace(n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : accountHome(me.role)); } }, [me, q, r]);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");   const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await api<{ role?: string }>("/api/auth/login", { email, password });
    setBusy(false);
    if (!res.ok) { setErr(res.error ?? ""); return; }
    await refresh(); const next = q.get("next"); r.push(next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : res.data.role === "admin" ? "/admin" : res.data.role === "department" ? "/dashboard" : "/nearby");
  };
  return (
    <form className="authcard" onSubmit={go} noValidate autoComplete="off">
      <h1 className="d">Log in</h1>
      <div><label className="label" htmlFor="e">Email</label><input id="e" className="field" type="email" autoComplete="off" value={email} onChange={(x) => setEmail(x.target.value)} required /></div>
      <div><label className="label" htmlFor="p">Password</label><PasswordInput id="p" className="field" autoComplete="new-password" value={password} onChange={(x) => setPassword(x.target.value)} required /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary block" disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
      <p className="muted"><Link href="/forgot" style={{ color: "var(--lime-400)", fontWeight: 600 }}>Forgot your password?</Link></p>
      <p className="muted">New here? <Link href={`/signup${q.get("next") ? `?next=${encodeURIComponent(q.get("next")!)}` : ""}`} style={{ color: "var(--lime-400)", fontWeight: 600 }}>Create an account</Link></p>
    </form>
  );
}
export default function Page() {
  return (<><SiteNav /><Scene /><main id="main" className="authwrap"><Suspense><Form /></Suspense></main></>);
}
