"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Skeleton, Retry, Empty } from "@/components/Bits";
import { api } from "@/lib/api";
import type { Item } from "@/lib/types";

const TODO = ["submitted", "reopened"];
const DOING = ["processing"];
const WAIT = ["marked_solved"];
const FIXED = ["confirmed", "closed_by_admin"];
const DAY = 86400_000;
const ts = (s: unknown) => Date.parse(s as string);
const fmt = (d: number | string) => new Date(typeof d === "number" ? d : ts(d)).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ago = (s: string) => { const d = Math.floor((Date.now() - ts(s)) / DAY); return d <= 0 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`; };

/** Department dashboard: the numbers for this department only, live. */
export function DeptDash() {
  const [items, setItems] = useState<Item[] | null>(null); const [name, setName] = useState(""); const [err, setErr] = useState(""); const [at, setAt] = useState<Date | null>(null);
  const load = useCallback(async () => { const r = await api<{ items: Item[]; name: string }>("/api/desk"); if (!r.ok) { setErr((e) => e || (r.error ?? "")); return; } setErr(""); setItems(r.data.items); setName(r.data.name); setAt(new Date()); }, []);
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden) load(); }, 15000); const vis = () => { if (!document.hidden) load(); }; document.addEventListener("visibilitychange", vis); return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); }; }, [load]);
  if (err) return <Retry error={err} onRetry={load} />;
  if (!items) return <Skeleton />;
  if (items.length === 0) return <Empty title="No complaints yet" text="Your numbers appear here as soon as citizens report problems for your department." />;

  const now = Date.now();
  const todo = items.filter((c) => TODO.includes(c.status)), doing = items.filter((c) => DOING.includes(c.status)), wait = items.filter((c) => WAIT.includes(c.status));
  const fixed = items.filter((c) => FIXED.includes(c.status)), rejected = items.filter((c) => c.status === "rejected");
  const active = [...todo, ...doing, ...wait, ...rejected]; const overdue = items.filter((c) => c.overdue && [...TODO, ...DOING].includes(c.status));
  const confirmed = items.filter((c) => c.status === "confirmed");
  const avg = confirmed.length ? Math.max(0, Math.round((confirmed.reduce((t, c) => t + (ts(c.updatedAt) - ts(c.createdAt)), 0) / confirmed.length / DAY) * 10) / 10) : null;
  const rate = Math.round((fixed.length / items.length) * 100);
  const votes = [...todo, ...doing, ...wait].reduce((t, c) => t + c.votes, 0);
  const oldestOpen = [...todo, ...doing]; const oldest = oldestOpen.length ? Math.floor((now - Math.min(...oldestOpen.map((c) => ts(c.createdAt)))) / DAY) : null;

  const kpis: [string, string, string, boolean?][] = [
    ["Received", String(items.length), `${active.length} still open`],
    ["Waiting for you", String(todo.length), todo.length ? "New or sent back, not started" : "Nothing waiting", todo.length > 0],
    ["In progress", String(doing.length), `${wait.length} waiting for the reporter`],
    ["Resolved", `${rate}%`, `${fixed.length} of ${items.length} complaints`],
    ["Avg. time to fix", avg == null ? "–" : `${avg} d`, confirmed.length ? `across ${confirmed.length} confirmed` : "No confirmed repairs yet"],
    ["Overdue", String(overdue.length), overdue.length ? "Past the response time" : "Nothing overdue", overdue.length > 0],
  ];
  const parts: [string, number, string][] = [["Waiting", todo.length, "#9DBCFF"], ["In progress", doing.length, "#FFC878"], ["Waiting for reporter", wait.length, "#c9a8ff"], ["Rejected", rejected.length, "#7d8f87"], ["Resolved", fixed.length, "#c6f36b"]];
  const W = 8; const wk = Array.from({ length: W }, (_, i) => ({ from: now - (W - i) * 7 * DAY, got: 0, fix: 0 }));
  items.forEach((c) => { const a = now - ts(c.createdAt); if (a >= 0 && a < W * 7 * DAY) wk[W - 1 - Math.floor(a / (7 * DAY))].got++; if (c.status === "confirmed") { const b = now - ts(c.updatedAt); if (b >= 0 && b < W * 7 * DAY) wk[W - 1 - Math.floor(b / (7 * DAY))].fix++; } });
  const wmax = Math.max(1, ...wk.map((w) => Math.max(w.got, w.fix)));
  const urgent = [...todo, ...doing].sort((a, b) => b.score - a.score || ts(a.createdAt) - ts(b.createdAt)).slice(0, 30);
  const top = [...todo, ...doing, ...wait].sort((a, b) => b.votes - a.votes).filter((c) => c.votes > 0).slice(0, 30);
  const open = (id: string) => `/desk/${id}`;

  return (<>
    <p className="db-live" role="status"><i aria-hidden="true" />Live{at ? ` · updated ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""} · {name}</p>
    <div className="db-kpis">{kpis.map(([l, v, s, w]) => <div className={`card db-k${w ? " warn" : ""}`} key={l}><div className="db-kl">{l}</div><div className="db-kv d">{v}</div><div className="db-ks">{s}</div></div>)}</div>
    <div className="db-grid">
      <section className="card db-c" aria-label="Status breakdown">
        <h2 className="db-h">Where your complaints stand</h2>
        <div className="db-stack" role="img" aria-label={parts.map(([l, n]) => `${l} ${n}`).join(", ")}>{parts.map(([l, n, c]) => n > 0 ? <i key={l} style={{ flex: n, background: c }} /> : null)}</div>
        <ul className="db-leg">{parts.map(([l, n, c]) => <li key={l}><i style={{ background: c }} /><span>{l}</span><b>{n}</b><em>{Math.round((n / items.length) * 100)}%</em></li>)}</ul>
      </section>
      <section className="card db-c" aria-label="Received and fixed per week">
        <h2 className="db-h">Last 8 weeks <span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>received · fixed</span></h2>
        <div className="db-cols ad-pair" role="img" aria-label={wk.map((w) => `week of ${fmt(w.from)}: ${w.got} received, ${w.fix} fixed`).join(", ")}>
          {wk.map((w, i) => <div key={i} className="db-col" title={`${w.got} received, ${w.fix} fixed`}><div className="ad-two" style={{ height: "100%" }}><span style={{ height: `${(w.got / wmax) * 100}%`, background: "#9DBCFF" }} /><span style={{ height: `${(w.fix / wmax) * 100}%`, background: "#c6f36b" }} /></div><em>{fmt(w.from)}</em></div>)}
        </div>
      </section>
      <section className="card db-c" aria-label="Most urgent">
        <h2 className="db-h">Most urgent <span className="nb-count">{urgent.length}</span></h2>
        {urgent.length === 0 ? <p className="muted">Nothing open right now.</p>
          : <ul className="db-list db-scroll" tabIndex={0}>{urgent.map((c) => <li key={c.id}><Link href={open(c.id)}><b>{c.title}</b><span className="muted">{c.id} · {c.severity} · {c.votes} upvotes · filed {ago(c.createdAt)}{c.overdue ? " · overdue" : ""}</span></Link></li>)}</ul>}
      </section>
      <section className="card db-c" aria-label="Most upvoted">
        <h2 className="db-h">Most upvoted open complaints <span className="nb-count">{top.length}</span></h2>
        {top.length === 0 ? <p className="muted">No upvotes on open complaints yet.</p>
          : <ul className="db-list db-scroll" tabIndex={0}>{top.map((c) => <li key={c.id}><Link href={open(c.id)}><b>{c.title}</b><span className="muted">{c.id} · {c.area ?? "Lahore"} · filed {fmt(c.createdAt)}</span></Link><span className="chip lime">{c.votes} upvotes</span></li>)}</ul>}
      </section>
    </div>
    <p className="muted" style={{ marginTop: 14, fontSize: 13.5 }}>Oldest open complaint: {oldest == null ? "none" : `${oldest} days`} · upvotes on open complaints: {votes}</p>
  </>);
}
