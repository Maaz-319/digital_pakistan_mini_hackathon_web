"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Gate, useAuth } from "@/components/Auth";
import { AdminDash } from "@/components/AdminDash";
import { DeptDash } from "@/components/DeptDash";
import { Skeleton, Retry, Empty, StatusChip } from "@/components/Bits";
import { api } from "@/lib/api";
import type { Item } from "@/lib/types";

const ACTIVE = ["submitted", "processing", "reopened", "admin_review", "marked_solved"];
const FIXED = ["confirmed", "closed_by_admin"];
const DAY = 86400_000;
const ts = (s: unknown) => Date.parse(s as string);
const fmt = (d: unknown) => new Date(typeof d === "number" ? d : ts(d)).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Dash() {
  const [items, setItems] = useState<Item[] | null>(null); const [err, setErr] = useState("");
  const [at, setAt] = useState<Date | null>(null);
  const load = useCallback(async () => { const r = await api<{ items: Item[] }>("/api/mine"); if (!r.ok) { setErr((e) => e || (r.error ?? "")); return; } setErr(""); setItems(r.data.items); setAt(new Date()); }, []);
  // Live: refetch every 15 s while the tab is visible, and as soon as it comes back into view.
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden) load(); }, 15000); const vis = () => { if (!document.hidden) load(); }; document.addEventListener("visibilitychange", vis); return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); }; }, [load]);
  if (err) return <Retry error={err} onRetry={load} />;
  if (!items) return <Skeleton />;
  if (items.length === 0) return <Empty title="Nothing to show yet" text="Your dashboard fills in once you report your first issue."><Link href="/report" className="btn primary">Report an issue</Link></Empty>;

  const now = Date.now();
  const active = items.filter((c) => ACTIVE.includes(c.status)); const fixed = items.filter((c) => FIXED.includes(c.status));
  const closed = items.length - active.length - fixed.length;
  const overdue = active.filter((c) => c.overdue); const need = items.filter((c) => c.status === "marked_solved");
  const votes = items.reduce((t, c) => t + c.votes, 0);
  const rate = Math.round((fixed.length / items.length) * 100);
  const confirmed = items.filter((c) => c.status === "confirmed");
  const avg = confirmed.length ? Math.max(0, Math.round((confirmed.reduce((t, c) => t + (ts(c.updatedAt) - ts(c.createdAt)), 0) / confirmed.length / DAY) * 10) / 10) : null;
  const oldest = active.length ? Math.floor((now - Math.min(...active.map((c) => ts(c.createdAt)))) / DAY) : null;

  const kpis: [string, string, string][] = [
    ["Reports filed", String(items.length), `${active.length} still open`],
    ["Fixed", `${rate}%`, `${fixed.length} of ${items.length} reports`],
    ["Avg. time to fix", avg == null ? "–" : `${avg} d`, confirmed.length ? `across ${confirmed.length} confirmed` : "No confirmed repairs yet"],
    ["Upvotes received", String(votes), `${(votes / items.length).toFixed(1)} per report`],
    ["Overdue", String(overdue.length), overdue.length ? "Past the response time" : "Nothing overdue"],
    ["Oldest open", oldest == null ? "–" : `${oldest} d`, oldest == null ? "All reports closed" : "Days since it was filed"],
  ];

  const parts: [string, number, string][] = [["Active", active.length, "#9DBCFF"], ["Fixed", fixed.length, "#c6f36b"], ["Closed", closed, "#7d8f87"]];

  const cats = Object.entries(items.reduce<Record<string, number>>((m, c) => { m[c.category] = (m[c.category] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const cmax = Math.max(...cats.map((c) => c[1]));

  const W = 8; const wk = Array.from({ length: W }, (_, i) => ({ from: now - (W - i) * 7 * DAY, n: 0 }));
  items.forEach((c) => { const a = now - ts(c.createdAt); if (a >= 0 && a < W * 7 * DAY) wk[W - 1 - Math.floor(a / (7 * DAY))].n++; });
  const wmax = Math.max(1, ...wk.map((w) => w.n));

  const top = [...items].sort((a, b) => b.votes - a.votes || ts(b.createdAt) - ts(a.createdAt));
  const attn = [...need, ...overdue.filter((c) => c.status !== "marked_solved")];

  return (<>
    <p className="db-live" role="status"><i aria-hidden="true" />Live{at ? ` · updated ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}</p>
    <div className="db-kpis">{kpis.map(([l, v, s]) => <div className={`card db-k${l === "Overdue" && overdue.length ? " warn" : ""}`} key={l}><div className="db-kl">{l}</div><div className="db-kv d">{v}</div><div className="db-ks">{s}</div></div>)}</div>

    <div className="db-grid">
      <section className="card db-c" aria-label="Status breakdown">
        <h2 className="db-h">Where your reports stand</h2>
        <div className="db-stack" role="img" aria-label={parts.map(([l, n]) => `${l} ${n}`).join(", ")}>{parts.map(([l, n, c]) => n > 0 ? <i key={l} style={{ flex: n, background: c }} /> : null)}</div>
        <ul className="db-leg">{parts.map(([l, n, c]) => <li key={l}><i style={{ background: c }} /><span>{l}</span><b>{n}</b><em>{Math.round((n / items.length) * 100)}%</em></li>)}</ul>
      </section>

      <section className="card db-c" aria-label="Reports per week">
        <h2 className="db-h">Filed in the last 8 weeks</h2>
        <div className="db-cols" role="img" aria-label={wk.map((w) => `week of ${fmt(w.from)}: ${w.n}`).join(", ")}>
          {wk.map((w, i) => <div key={i} className="db-col"><b>{w.n || ""}</b><span style={{ height: `${(w.n / wmax) * 100}%` }} className={w.n ? "" : "z"} /><em>{fmt(w.from)}</em></div>)}
        </div>
      </section>

      <section className="card db-c" aria-label="By category">
        <h2 className="db-h">By category <span className="nb-count">{cats.length}</span></h2>
        <ul className="db-bars db-scroll" tabIndex={0}>{cats.map(([c, n]) => <li key={c}><span>{c}</span><i><b style={{ width: `${(n / cmax) * 100}%` }} /></i><em>{n}</em></li>)}</ul>
      </section>

      <section className="card db-c" aria-label="Needs attention">
        <h2 className="db-h">Needs attention <span className="nb-count">{attn.length}</span></h2>
        {attn.length === 0 ? <p className="muted">Nothing needs you right now.</p>
          : <ul className="db-list db-scroll" tabIndex={0}>{attn.map((c) => <li key={c.id}><Link href={`/complaint/${c.id}`}><b>{c.title}</b><span className="muted">{c.id} · filed {fmt(c.createdAt)}</span></Link><StatusChip status={c.status} overdue={c.overdue} /></li>)}</ul>}
      </section>

      <section className="card db-c db-wide" aria-label="Most upvoted">
        <h2 className="db-h">Most upvoted <span className="nb-count">{top.length}</span></h2>
        <ul className="db-list db-scroll" tabIndex={0}>{top.map((c) => <li key={c.id}><Link href={`/complaint/${c.id}`}><b>{c.title}</b><span className="muted">{c.id} · {c.department ?? "Not assigned yet"}</span></Link><span className="db-up">{c.votes}<small> upvotes</small></span></li>)}</ul>
      </section>
    </div>
  </>);
}
function Switch() { const { me } = useAuth(); return me?.role === "admin" ? <AdminDash /> : me?.role === "department" ? <DeptDash /> : <Dash />; }
export default function Dashboard() { const { me } = useAuth(); const admin = me?.role === "admin"; return <Shell><div className="mc-head"><div><p className="muted">{admin ? "Whole app · live" : me?.role === "department" ? "Your department · live" : "Only you can see this"}</p><h1 className="d">{admin ? "Admin Dashboard" : "Dashboard"}</h1></div></div><Gate roles={["citizen", "admin", "department"]}><Switch /></Gate></Shell>; }
