"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { SiteNav } from "@/components/SiteChrome";
import { Scene } from "@/components/Scene";
function Body() {
  const t = useSearchParams().get("token") ?? ""; const { refresh } = useAuth(); const [s, setS] = useState<"wait" | "ok" | string>("wait");
  useEffect(() => { api("/api/auth/verify", { token: t }).then((r) => { if (r.ok) { setS("ok"); refresh(); } else setS(r.error ?? "That link is not valid."); }); }, [t, refresh]);
  return <div className="authcard"><h1 className="d">{s === "wait" ? "Checking…" : s === "ok" ? "Email confirmed" : "Could not confirm"}</h1>
    <p className="muted" role="status">{s === "ok" ? "You can report issues and upvote now." : s === "wait" ? "One moment." : s}</p>
    {s !== "wait" && <Link className="btn primary" href={s === "ok" ? "/nearby" : "/account"}>{s === "ok" ? "Go to Nearby" : "Open my account"}</Link>}</div>;
}
export default function Page() { return <><SiteNav /><Scene /><main id="main" className="authwrap"><Suspense><Body /></Suspense></main></>; }
