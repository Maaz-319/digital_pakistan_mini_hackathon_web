"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Gate } from "@/components/Auth";
import { Ring } from "@/components/Ring";
import { StatusChip, StatusRing, Empty, Skeleton, Retry } from "@/components/Bits";
import { api } from "@/lib/api";
import type { Item } from "@/lib/types";

const ACTIVE = ["submitted", "processing", "reopened", "admin_review", "marked_solved"];
const FIXED = ["confirmed", "closed_by_admin"];
type F = "all" | "active" | "resolved" | "closed";
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function List() {
  const [items, setItems] = useState<Item[] | null>(null); const [err, setErr] = useState("");
  const [f, setF] = useState<F>("all"); const [order, setOrder] = useState<"new" | "old">("new");
  const load = useCallback(async () => { setErr(""); const r = await api<{ items: Item[] }>("/api/mine"); if (!r.ok) setErr(r.error ?? ""); else setItems(r.data.items); }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <Retry error={err} onRetry={load} />;
  if (!items) return <Skeleton />;
  const need = items.filter((c) => c.status === "marked_solved");
  const cnt = { all: items.length, active: items.filter((c) => ACTIVE.includes(c.status)).length, resolved: items.filter((c) => FIXED.includes(c.status)).length, closed: 0 };
  cnt.closed = cnt.all - cnt.active - cnt.resolved;
  const t = (c: Item) => Date.parse(c.createdAt as string);
  const shown = items.filter((c) => f === "all" || (f === "active" ? ACTIVE.includes(c.status) : f === "resolved" ? FIXED.includes(c.status) : !ACTIVE.includes(c.status) && !FIXED.includes(c.status))).sort((a, b) => (order === "new" ? t(b) - t(a) : t(a) - t(b)));
  return (<>
    {need.length > 0 ? need.map((c) => <div className="attn" key={c.id} style={{ marginTop: 18 }}><Ring step={3} size={64} tone="lime" /><div style={{ flex: 1, minWidth: 200 }}><b style={{ fontSize: 18 }}>A repair needs your answer</b><div style={{ color: "#A9BDB4" }}>{c.title}</div></div><Link href={`/complaint/${c.id}`} className="btn lime sm">Review</Link></div>)
      : <div className="card mc-ok"><b>Nothing needs you right now.</b><span className="muted"> We will alert you when a department marks a repair as solved.</span></div>}
    {items.length === 0 ? <Empty title="You have not reported anything" text="Report a broken drain, road or light. It takes about a minute."><Link href="/report" className="btn primary">Report an issue</Link></Empty>
      : <section className="nb-panel card mc-panel" style={{ marginTop: 18 }} aria-label="Your complaints">
        <div className="nb-ph">
          <h2 className="nb-h">Your reports <span className="nb-count">{shown.length}</span></h2>
          <div className="nb-tools">
            <div className="nb-seg" role="tablist" aria-label="Status">{([["all", "All"], ["active", "Active"], ["resolved", "Resolved"], ["closed", "Closed"]] as [F, string][]).map(([k, l]) => <button key={k} role="tab" aria-selected={f === k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{l}<em>{cnt[k]}</em></button>)}</div>
            <div className="nb-seg" role="tablist" aria-label="Sort by date"><button role="tab" aria-selected={order === "new"} className={order === "new" ? "on" : ""} onClick={() => setOrder("new")}>Newest</button><button role="tab" aria-selected={order === "old"} className={order === "old" ? "on" : ""} onClick={() => setOrder("old")}>Oldest</button></div>
          </div>
        </div>
        {shown.length === 0 ? <p className="muted mc-none">No reports in this view.</p>
          : <div className="mc-items" tabIndex={0}>{shown.map((c) => <Link key={c.id} href={`/complaint/${c.id}`} className="item hov"><StatusRing status={c.status} /><div style={{ flex: 1, minWidth: 0 }}><h2 className="h4">{c.title}</h2><div className="meta">{c.id} · {c.department ?? "Not assigned yet"} · {fmt(c.createdAt as string)}</div><StatusChip status={c.status} overdue={c.overdue} /></div><div className="up" style={{ cursor: "default" }} title="Upvotes"><b>{c.votes}</b></div></Link>)}</div>}
      </section>}
  </>);
}
export default function Mine() { return <Shell><div className="mc-page"><div className="mc-head"><div><p className="muted">Only you can see this list</p><h1 className="d">My complaints</h1></div></div><Gate roles={["citizen", "admin"]}><List /></Gate></div></Shell>; }
