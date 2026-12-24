"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { SiteNav } from "@/components/SiteChrome";
import { PasswordInput } from "@/components/PasswordInput";
import { Scene } from "@/components/Scene";
function Form() {
  const t = useSearchParams().get("token") ?? ""; const r = useRouter(); const { refresh } = useAuth();
  const [info, setInfo] = useState<{ email: string; department: string; branch: string | null; head: boolean } | null>(null); const [bad, setBad] = useState("");
  const [name, setName] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { api<typeof info & { error?: string }>(`/api/invites/accept?token=${encodeURIComponent(t)}`).then((x) => (x.ok ? setInfo(x.data) : setBad(x.error ?? ""))); }, [t]);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); const x = await api("/api/invites/accept", { token: t, name, password: pw }); setBusy(false); if (!x.ok) setErr(x.error ?? ""); else { await refresh(); r.push("/desk"); } };
  if (bad) return <div className="authcard"><h1 className="d">Invitation not valid</h1><p className="muted" role="alert">{bad} Ask the person who invited you to send a new one.</p></div>;
  if (!info) return <div className="authcard"><div className="skel" style={{ width: "60%" }} /></div>;
  return <form className="authcard" onSubmit={go} noValidate><h1 className="d">Join {info.department}</h1><p className="muted">{info.head ? "As department head" : info.branch ? `At ${info.branch}` : ""} · {info.email}</p>
    <div><label className="label" htmlFor="n">Your name</label><input id="n" className="field" autoComplete="off" value={name} onChange={(x) => setName(x.target.value)} required /></div>
    <div><label className="label" htmlFor="p">Password</label><PasswordInput id="p" className="field" autoComplete="new-password" minLength={8} value={pw} onChange={(x) => setPw(x.target.value)} required /></div>
    {err && <p className="err" role="alert">{err}</p>}<button className="btn primary block" disabled={busy}>{busy ? "Creating…" : "Accept and continue"}</button></form>;
}
export default function Page() { return <><SiteNav /><Scene /><main id="main" className="authwrap"><Suspense><Form /></Suspense></main></>; }
