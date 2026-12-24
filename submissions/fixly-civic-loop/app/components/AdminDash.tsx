"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Skeleton, Retry } from "@/components/Bits";
import { api } from "@/lib/api";
import { statusInfo } from "@/lib/data";

type G = { label: string; n: number };
type O = {
  at: string;
  users: { total: number; citizens: number; department: number; admins: number; verified: number; whatsapp: number; newWeek: number; deleted: number };
  complaints: { total: number; open: number; overdue: number; fixed: number; newWeek: number; today: number; upvotes: number; photos: number; hidden: number; avgDays: number | null; byStatus: G[]; byCategory: G[]; bySeverity: G[]; byArea: G[]; weekly: { from: string; filed: number; fixed: number }[] };
  departments: { id: number; name: string; staff: number; branches: number; received: number; open: number; fixed: number; overdue: number; avgDays: number | null }[];
  queue: { reviews: number; drafts: number; awaitingReporter: number; messages: number; messagesWeek: number; invites: number };
  activity: { action: string; detail: string; at: string; actor: string }[];
};
const SEV: Record<string, string> = { Low: "#7d8f87", Medium: "#9DBCFF", High: "#FFC878", Urgent: "#ff8a7a" };
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const d1 = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ago = (d: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(d)) / 60000)); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const nice = (a: string) => a.replace(/[._]/g, " ");

function Bars({ rows, max }: { rows: G[]; max?: number }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.n));
  return <ul className="db-bars db-scroll" tabIndex={0}>{rows.map((r) => <li key={r.label}><span>{r.label}</span><i><b style={{ width: `${(r.n / m) * 100}%` }} /></i><em>{r.n}</em></li>)}</ul>;
}
function Stack({ parts, label }: { parts: [string, number, string][]; label: string }) {
  const tot = parts.reduce((t, p) => t + p[1], 0) || 1;
  return <><div className="db-stack" role="img" aria-label={label}>{parts.map(([l, n, c]) => n > 0 ? <i key={l} style={{ flex: n, background: c }} /> : null)}</div>
    <ul className="db-leg">{parts.map(([l, n, c]) => <li key={l}><i style={{ background: c }} /><span>{l}</span><b>{n}</b><em>{pct(n, tot)}%</em></li>)}</ul></>;
}
const Kpi = ({ l, v, s, warn }: { l: string; v: string | number; s: string; warn?: boolean }) => <div className={`card db-k${warn ? " warn" : ""}`}><div className="db-kl">{l}</div><div className="db-kv d">{v}</div><div className="db-ks">{s}</div></div>;

export function AdminDash() {
  const [o, setO] = useState<O | null>(null); const [err, setErr] = useState(""); const [at, setAt] = useState<Date | null>(null);
  const load = useCallback(async () => { const r = await api<O>("/api/admin/overview"); if (!r.ok) { setErr((e) => e || (r.error ?? "")); return; } setErr(""); setO(r.data); setAt(new Date()); }, []);
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden) load(); }, 15000); const vis = () => { if (!document.hidden) load(); }; document.addEventListener("visibilitychange", vis); return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); }; }, [load]);
  if (err) return <Retry error={err} onRetry={load} />;
  if (!o) return <Skeleton />;
  const { users: u, complaints: c, queue: q } = o; const wmax = Math.max(1, ...c.weekly.flatMap((w) => [w.filed, w.fixed]));
  const status = c.byStatus.map((s) => ({ label: statusInfo[s.label as keyof typeof statusInfo]?.label ?? nice(s.label), n: s.n }));

  return (<>
    <p className="db-live" role="status"><i aria-hidden="true" />Live{at ? ` · updated ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}</p>

    <h2 className="ad-sec">People</h2>
    <div className="db-kpis ad-k4">
      <Kpi l="Total accounts" v={u.total} s={`${u.newWeek} new this week`} />
      <Kpi l="Citizens" v={u.citizens} s={`${pct(u.verified, u.total)}% verified email`} />
      <Kpi l="Department staff" v={u.department} s={`${o.departments.length} departments`} />
      <Kpi l="Admins" v={u.admins} s={`${u.whatsapp} on WhatsApp · ${u.deleted} deleted`} />
    </div>

    <h2 className="ad-sec">Complaints</h2>
    <div className="db-kpis ad-k4">
      <Kpi l="Total filed" v={c.total} s={`${c.today} today · ${c.newWeek} this week`} />
      <Kpi l="Open" v={c.open} s={`${c.hidden} hidden by reporters`} />
      <Kpi l="Overdue" v={c.overdue} s={c.overdue ? "Past the response time" : "Nothing overdue"} warn={c.overdue > 0} />
      <Kpi l="Fixed" v={`${pct(c.fixed, c.total)}%`} s={`${c.fixed} confirmed · ${c.avgDays == null ? "–" : `${c.avgDays} d`} avg`} />
    </div>

    <div className="db-grid">
      <section className="card db-c" aria-label="Accounts by role"><h2 className="db-h">Accounts by role</h2>
        <Stack label="Accounts by role" parts={[["Citizens", u.citizens, "#c6f36b"], ["Department", u.department, "#9DBCFF"], ["Admins", u.admins, "#FFC878"]]} /></section>

      <section className="card db-c" aria-label="Weekly"><h2 className="db-h">Filed and fixed, last 8 weeks</h2>
        <div className="db-cols ad-pair" role="img" aria-label={c.weekly.map((w) => `week of ${d1(w.from)}: ${w.filed} filed, ${w.fixed} fixed`).join(", ")}>
          {c.weekly.map((w, i) => <div key={i} className="db-col"><b>{w.filed || ""}</b><div className="ad-two"><span style={{ height: `${(w.filed / wmax) * 100}%` }} className={w.filed ? "" : "z"} /><span style={{ height: `${(w.fixed / wmax) * 100}%` }} className={w.fixed ? "fx" : "z"} /></div><em>{d1(w.from)}</em></div>)}
        </div>
        <p className="ad-key"><i />Filed <i className="fx" />Fixed</p></section>

      <section className="card db-c" aria-label="By status"><h2 className="db-h">By status <span className="nb-count">{status.length}</span></h2><Bars rows={status} /></section>
      <section className="card db-c" aria-label="By severity"><h2 className="db-h">By severity</h2>
        <Stack label="By severity" parts={["Urgent", "High", "Medium", "Low"].map((k) => [k, c.bySeverity.find((s) => s.label === k)?.n ?? 0, SEV[k]] as [string, number, string])} /></section>

      <section className="card db-c" aria-label="By category"><h2 className="db-h">By category <span className="nb-count">{c.byCategory.length}</span></h2><Bars rows={c.byCategory} /></section>
      <section className="card db-c" aria-label="By area"><h2 className="db-h">Busiest areas <span className="nb-count">{c.byArea.length}</span></h2><Bars rows={c.byArea} /></section>

      <section className="card db-c db-wide" aria-label="Departments"><h2 className="db-h">Departments <span className="nb-count">{o.departments.length}</span></h2>
        <div className="ad-tw db-scroll" tabIndex={0}><table className="ad-t"><thead><tr><th>Department</th><th>Staff</th><th>Branches</th><th>Received</th><th>Open</th><th>Overdue</th><th>Fixed</th><th>Avg days</th></tr></thead>
          <tbody>{o.departments.map((d) => <tr key={d.id}><th scope="row">{d.name}</th><td>{d.staff}</td><td>{d.branches}</td><td>{d.received}</td><td>{d.open}</td><td className={d.overdue ? "bad" : ""}>{d.overdue}</td><td>{d.fixed}</td><td>{d.avgDays ?? "–"}</td></tr>)}</tbody></table></div></section>

      <section className="card db-c" aria-label="Needs the admin"><h2 className="db-h">Needs an admin</h2>
        <ul className="db-list">
          <li><Link href="/admin"><b>Reviews</b><span className="muted">Complaints held for a decision</span></Link><span className="db-up">{q.reviews}</span></li>
          <li><Link href="/admin"><b>X post drafts</b><span className="muted">Waiting to be approved</span></Link><span className="db-up">{q.drafts}</span></li>
          <li><Link href="/admin"><b>Awaiting the reporter</b><span className="muted">Marked solved, not yet confirmed</span></Link><span className="db-up">{q.awaitingReporter}</span></li>
          <li><Link href="/access"><b>Open invitations</b><span className="muted">Sent, not accepted yet</span></Link><span className="db-up">{q.invites}</span></li>
          <li><div style={{ flex: 1 }}><b>Contact messages</b><div className="muted">{q.messagesWeek} in the last 7 days</div></div><span className="db-up">{q.messages}</span></li>
        </ul></section>

      <section className="card db-c" aria-label="Recent activity"><h2 className="db-h">Recent activity <span className="nb-count">{o.activity.length}</span></h2>
        {o.activity.length === 0 ? <p className="muted">Nothing yet.</p> : <ul className="db-list db-scroll" tabIndex={0}>{o.activity.map((a, i) => <li key={i}><div style={{ flex: 1, minWidth: 0 }}><b>{nice(a.action)}</b><div className="muted ad-det">{a.actor} · {a.detail}</div></div><span className="muted" style={{ fontSize: 12, whiteSpace: "nowrap" }}>{ago(a.at)}</span></li>)}</ul>}</section>
    </div>
  </>);
}
