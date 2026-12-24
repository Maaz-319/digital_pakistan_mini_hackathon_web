"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Gate } from "@/components/Auth";
import { StatusChip, StatusRing, Empty, Skeleton, Retry } from "@/components/Bits";
import { api } from "@/lib/api";
import type { Item } from "@/lib/types";

const DONE = ["confirmed", "closed_by_admin"];
const tone = (l: string) => (l === "Urgent" ? "alert" : l === "High" ? "working" : l === "Medium" ? "reported" : "done");
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const t = (c: Item) => Date.parse(c.createdAt as string);
const needsYou = (s: string) => s === "submitted" || s === "reopened";

function List() {
  const [items, setItems] = useState<Item[] | null>(null); const [name, setName] = useState(""); const [err, setErr] = useState("");
  const [tab, setTab] = useState<"active" | "resolved">("active"); const [sort, setSort] = useState<"urgent" | "new">("urgent"); const [q, setQ] = useState("");
  const load = useCallback(async () => { const r = await api<{ items: Item[]; name: string }>("/api/desk"); if (!r.ok) { setErr((e) => e || (r.error ?? "")); return; } setErr(""); setItems(r.data.items); setName(r.data.name); }, []);
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden) load(); }, 20000); return () => clearInterval(iv); }, [load]);
  if (err) return <Retry error={err} onRetry={load} />;
  if (!items) return <Skeleton />;
  const active = items.filter((c) => !DONE.includes(c.status)), resolved = items.filter((c) => DONE.includes(c.status));
  const needle = q.trim().toLowerCase();
  const shown = (tab === "active" ? active : resolved).filter((c) => !needle || `${c.id} ${c.title} ${c.area ?? ""} ${c.category}`.toLowerCase().includes(needle))
    .sort((a, b) => (tab === "resolved" || sort === "new" ? t(b) - t(a) : Number(needsYou(b.status)) - Number(needsYou(a.status)) || b.score - a.score || t(b) - t(a)));
  const waiting = active.filter((c) => needsYou(c.status)).length;
  return (<>
    <div className="card mc-ok">{waiting > 0 ? <><b>{waiting} {waiting === 1 ? "complaint is" : "complaints are"} waiting for you.</b><span className="muted"> Click a complaint to open it and work on it.</span></> : <><b>Nothing is waiting for you.</b><span className="muted"> New complaints for {name || "your department"} appear here.</span></>}</div>
    <section className="nb-panel card dk-panel" style={{ marginTop: 18 }} aria-label="Complaints">
      <div className="nb-ph">
        <h2 className="nb-h">Complaints <span className="nb-count">{shown.length}</span></h2>
        <div className="nb-tools">
          <input className="field dk-search" type="search" placeholder="Search by title, ID or area" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search complaints" />
          <div className="nb-seg" role="tablist" aria-label="Status">{([["active", "Active", active.length], ["resolved", "Resolved", resolved.length]] as const).map(([k, l, n]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}<em>{n}</em></button>)}</div>
          {tab === "active" && <div className="nb-seg" role="tablist" aria-label="Sort by"><button role="tab" aria-selected={sort === "urgent"} className={sort === "urgent" ? "on" : ""} onClick={() => setSort("urgent")}>Urgent</button><button role="tab" aria-selected={sort === "new"} className={sort === "new" ? "on" : ""} onClick={() => setSort("new")}>Newest</button></div>}
        </div>
      </div>
      {items.length === 0 ? <Empty title="No complaints yet" text="Complaints from citizens for your department will appear here." />
        : shown.length === 0 ? <p className="muted dk-none">{needle ? "No complaint matches your search." : tab === "active" ? "No active complaints." : "Nothing has been resolved yet."}</p>
        : <div className="dk-items db-scroll" tabIndex={0}>{shown.map((c) => <Link key={c.id} href={`/desk/${c.id}`} className="item hov">
          <StatusRing status={c.status} /><div style={{ flex: 1, minWidth: 0 }}><h2 className="h4">{c.title}</h2><div className="meta">{c.id} · {c.area ?? "Lahore"} · {fmt(c.createdAt as string)} · {c.votes} upvotes</div>
            <div className="dk-chips"><StatusChip status={c.status} overdue={c.overdue} />{tab === "active" && <span className={`chip ${tone(c.severity)}`}>{c.severity}</span>}{needsYou(c.status) && <span className="chip lime">Needs you</span>}</div></div>
          <span className="dk-open" aria-hidden="true">Open →</span></Link>)}</div>}
    </section>
  </>);
}
export default function Page() { return <Shell><div className="dk-page"><div className="mc-head"><div><p className="muted">Your department</p><h1 className="d">Complaints</h1></div></div><Gate roles={["department"]}><List /></Gate></div></Shell>; }
