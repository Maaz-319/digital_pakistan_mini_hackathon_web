"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api, type Me } from "@/lib/api";
import { Scene, SceneBox } from "./Scene";
import { Ring } from "./Ring";

const Ctx = createContext<{ me: Me; unread: number; ready: boolean; refresh: () => Promise<void>; logout: () => Promise<void> }>({ me: null, unread: 0, ready: false, refresh: async () => {}, logout: async () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me>(null); const [unread, setUnread] = useState(0); const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => { const r = await api<{ user: Me; unread: number }>("/api/me"); setMe(r.data.user ?? null); setUnread(r.data.unread ?? 0); setReady(true); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const logout = async () => { await api("/api/auth/logout", {}); setMe(null); setUnread(0); location.href = "/"; };
  return <Ctx.Provider value={{ me, unread, ready, refresh, logout }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);

/** Wrap a page that needs a signed-in user (optionally a specific role). */
export function Gate({ roles, redirect = false, children }: { roles?: ("citizen" | "department" | "admin")[]; redirect?: boolean; children: ReactNode }) {
  const { me, ready } = useAuth(); const path = usePathname(); const router = useRouter();
  useEffect(() => { if (redirect && ready && !me) router.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`); }, [redirect, ready, me, router]);
  if (!ready || (redirect && !me)) return <div className="card" style={{ padding: 28 }}><div className="skel" style={{ width: "40%", marginBottom: 12 }} /><div className="skel" style={{ width: "70%" }} /></div>;
  if (!me) return <><Scene /><SceneBox><div className="card gate"><span className="gate-ring"><Ring step={3} size={76} stroke={9} tone="lime" label="" text="" /></span><h2 className="d">Log in to continue</h2><p className="muted">You need an account to do this. Your typed text is kept.</p><div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}><Link className="btn primary" href={`/login?next=${encodeURIComponent(path)}`}>Log in</Link><Link className="btn ghost" href={`/signup?next=${encodeURIComponent(path)}`}>Create an account</Link></div></div></SceneBox></>;
  if (roles && !roles.includes(me.role)) return <><Scene /><SceneBox><div className="card gate"><h2 className="d">This page is for {roles.join(" or ")} accounts</h2><p className="muted">You are signed in as {me.name} ({me.role}).</p></div></SceneBox></>;
  return <>{children}</>;
}

export function VerifyBanner() {
  const { me } = useAuth(); const [msg, setMsg] = useState(""); const [link, setLink] = useState("");
  if (!me || me.verified) return null;
  const resend = async () => { const r = await api<{ devLink?: string }>("/api/auth/resend", {}); setMsg(r.ok ? "Sent. Check your inbox." : r.error ?? ""); setLink(r.data.devLink ?? ""); };
  return <div className="notice" role="status" style={{ marginBottom: 16 }}>Confirm your email ({me.email}) to report and upvote. <button className="btn ghost sm" style={{ marginInlineStart: 8 }} onClick={resend}>Send the link again</button> {msg}
    {link && <div style={{ marginTop: 8 }}>No mail server is set up: <Link href={link.replace(/^https?:\/\/[^/]+/, "")} style={{ textDecoration: "underline" }}>open the confirmation link</Link></div>}</div>;
}
