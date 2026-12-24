"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Check } from "lucide-react";
import { useAuth } from "@/components/Auth";
import { api, ago } from "@/lib/api";

type N = { id: number; text: string; link: string | null; read: number; created_at: string };
/** Bell in the navbar: shows the unread count and opens a menu with the latest notifications. */
export function NotifMenu() {
  const { unread, refresh } = useAuth(); const [open, setOpen] = useState(false); const [items, setItems] = useState<N[] | null>(null); const box = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => { const r = await api<{ items: N[] }>("/api/notifications"); if (r.ok) setItems(r.data.items); }, []);
  useEffect(() => { if (open) load(); }, [open, load]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector<HTMLButtonElement>(".bell")?.focus(); } };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const readAll = async () => { await api("/api/notifications", {}); await load(); refresh(); };
  const shown = items; const count = unread > 99 ? "99+" : String(unread);
  return (
    <div className="nm" ref={box}>
      <button type="button" className={`bell ${open ? "on" : ""}`} aria-haspopup="true" aria-expanded={open} aria-controls="nm-panel" onClick={() => setOpen(!open)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}><Bell size={18} aria-hidden="true" />{unread > 0 && <i aria-hidden="true">{count}</i>}</button>
      {open && <div id="nm-panel" className="nm-panel" role="region" aria-label="Notifications">
        <header><h2>Notifications</h2>{unread > 0 && <button type="button" className="nm-all" onClick={readAll}><Check size={14} aria-hidden="true" /> Mark all read</button>}</header>
        {!shown ? <p className="muted nm-empty">Loading…</p> : shown.length === 0 ? <div className="nm-empty"><BellOff size={22} aria-hidden="true" /><b>No notifications yet</b><span>Status changes and requests for your answer show up here.</span></div> :
          <ul>{shown.map((n) => <li key={n.id}><Link href={n.link ?? "/"} className={n.read ? "" : "new"} onClick={() => setOpen(false)}><span className="nm-dot" aria-hidden="true" /><span className="nm-t"><b>{n.text}</b><small>{ago(n.created_at)} ago{n.read ? "" : " · new"}</small></span></Link></li>)}</ul>}
        <footer><Link href="/alerts" onClick={() => setOpen(false)}>See all notifications</Link></footer>
      </div>}
    </div>
  );
}
