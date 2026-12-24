"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, CheckCheck, ChevronRight } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Gate, useAuth } from "@/components/Auth";
import { Skeleton } from "@/components/Bits";
import { api, ago } from "@/lib/api";

type N = { id: number; text: string; link: string | null; read: number; created_at: string };
function List() {
  const { refresh } = useAuth(); const [items, setItems] = useState<N[] | null>(null); const [tab, setTab] = useState<"all" | "unread">("all"); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await api<{ items: N[] }>("/api/notifications"); if (r.ok) setItems(r.data.items); }, []);
  useEffect(() => { load(); }, [load]);
  if (!items) return <Skeleton />;
  const unread = items.filter((n) => !n.read).length; const shown = tab === "unread" ? items.filter((n) => !n.read) : items;
  const readAll = async () => { setBusy(true); await api("/api/notifications", {}); await load(); refresh(); setBusy(false); };
  return (<>
    <div className="al-bar">
      <div className="filters" role="tablist" aria-label="Filter notifications">
        <button role="tab" aria-selected={tab === "all"} className={`pill ${tab === "all" ? "on" : ""}`} onClick={() => setTab("all")}>All <span className="al-n">{items.length}</span></button>
        <button role="tab" aria-selected={tab === "unread"} className={`pill ${tab === "unread" ? "on" : ""}`} onClick={() => setTab("unread")}>Unread <span className="al-n">{unread}</span></button>
      </div>
      <button className="btn primary sm al-read" disabled={busy || unread === 0} onClick={readAll}><CheckCheck size={16} aria-hidden="true" /> Mark all as read</button>
    </div>
    <section className="card al-card" aria-label="Notifications">
      {shown.length === 0 ? <div className="al-empty"><span aria-hidden="true">{tab === "unread" ? <CheckCheck size={26} /> : <BellOff size={26} />}</span><b>{tab === "unread" ? "You are all caught up" : "No notifications yet"}</b><p className="muted">{tab === "unread" ? "Nothing new. Switch to All to see older ones." : "Status changes, rejections and requests for your answer will show up here."}</p></div> :
        <ul className="al-list" tabIndex={0} aria-label="Notification list">{shown.map((n) => (
          <li key={n.id}><Link href={n.link ?? "/"} className={n.read ? "" : "new"}>
            <span className="al-ico" aria-hidden="true"><Bell size={17} />{!n.read && <i />}</span>
            <span className="al-t"><b>{n.text}</b><small>{ago(n.created_at)} ago{n.read ? "" : " · new"}</small></span>
            <ChevronRight size={18} className="al-go" aria-hidden="true" /></Link></li>))}</ul>}
    </section>
  </>);
}
export default function Page() { return <Shell><header className="al-head"><h1 className="d">Notifications</h1><p className="muted">Updates on your complaints, newest first.</p></header><Gate><List /></Gate></Shell>; }
