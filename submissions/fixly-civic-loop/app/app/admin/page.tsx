"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, ClipboardCheck, Send, Clock, Activity, UserPlus, FileText, ShieldCheck, MessageSquare, Search, ArrowRightLeft } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Gate } from "@/components/Auth";
import { Empty as EmptyCard, Skeleton, Retry } from "@/components/Bits";
const Empty = (p: { title: string; text: string }) => <div className="ax-empty"><EmptyCard {...p} /></div>;
import { api, ago } from "@/lib/api";
import type { Dept } from "@/lib/types";

type Review = { id: string; title: string; status: string; review_reason: string | null; rejected_count: number; reopen_count: number; redirect_count: number; dept: string; deptNote: string | null };
type Draft = { id: number; complaint_id: string; title: string; text: string; status: string; url: string | null };
type Q = { reviews: Review[]; drafts: Draft[]; unanswered: { id: string; title: string; solved_at: string }[]; departments: Dept[]; settings: { dailyLimit: number; fast: boolean; answerHours: number } };
const TABS = ["Reviews", "X posts", "Unanswered", "Activity logs"] as const;
const ICON = { Reviews: ClipboardCheck, "X posts": Send, Unanswered: Clock, "Activity logs": Activity } as const;
const ABOUT: Record<(typeof TABS)[number], string> = { Reviews: "Complaints held for an admin decision.", "X posts": "Drafts that need approval before anything is posted.", Unanswered: "Repairs marked solved that the reporter has not answered yet.", "Activity logs": "Everything that happens in the product, live." };

function ReviewCard({ r, depts, onDone }: { r: Review; depts: Dept[]; onDone: () => void }) {
  const [reason, setReason] = useState(""); const [dept, setDept] = useState(depts[0]?.id ?? 1); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (to: string, needReason: boolean) => {
    if (needReason && !reason.trim()) { setErr("Write a reason first."); return; }
    setBusy(true); setErr(""); const x = await api(`/api/complaints/${r.id}/transition`, { to, reason, departmentId: to === "submitted" ? dept : undefined }); setBusy(false);
    if (!x.ok) setErr(x.error ?? ""); else onDone();
  };
  return (
    <div className="card"><span className="chip grey">{r.id}</span><h3 style={{ fontSize: 20, margin: "8px 0 4px" }}>{r.title}</h3>
      <p className="muted"><b>{r.review_reason ?? "Needs review"}.</b> {r.dept} · rejected {r.rejected_count}× · reopened {r.reopen_count}× · redirected {r.redirect_count}×{r.deptNote ? ` · Last department note: ${r.deptNote}` : ""}</p>
      <Link href={`/complaint/${r.id}`} style={{ color: "var(--lime-400)", fontSize: 14 }}>Open full complaint and reporter</Link>
      <label className="label" htmlFor={`r${r.id}`} style={{ marginTop: 12 }}>Note or reason</label><textarea id={`r${r.id}`} className="field" style={{ minHeight: 70 }} value={reason} onChange={(e) => setReason(e.target.value)} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
        <button className="btn primary sm" disabled={busy} onClick={() => go("closed_by_admin", false)}>Close by admin</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => go("reopened", true)}>Return to department</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => go("rejected", true)}>Uphold rejection</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => go("discarded", true)}>Confirm abuse</button>
        <select aria-label="Assign to" className="pill" value={dept} onChange={(e) => setDept(+e.target.value)}>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <button className="btn ghost sm" disabled={busy} onClick={() => go("submitted", false)}>Accept and assign</button></div>
      {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}</div>);
}
function DraftCard({ d, onDone, x }: { d: Draft; onDone: () => void; x: string | null }) {
  const [text, setText] = useState(d.text); const [url, setUrl] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const publish = async () => { if (!confirm(`Post this to @${x} now? It will be public.`)) return; setBusy(true); setErr(""); const r = await api(`/api/admin/drafts/${d.id}/publish`, {}); setBusy(false); if (!r.ok) setErr(r.error ?? "Could not post."); onDone(); };
  const patch = async (b: object) => { setErr(""); const r = await api(`/api/admin/drafts/${d.id}`, b, "PATCH"); if (!r.ok) setErr(r.error ?? ""); else onDone(); };
  return (
    <div className="card"><span className="chip grey">{d.complaint_id} · {d.status}</span>
      <label className="label" htmlFor={`x${d.id}`} style={{ marginTop: 10 }}>Post text · {text.length}/280</label><textarea id={`x${d.id}`} className="field" value={text} maxLength={280} disabled={d.status === "posted"} onChange={(e) => setText(e.target.value)} />
      <p className="muted" style={{ margin: "6px 0" }}>No names, photos, plates or exact addresses. Nothing posts without your approval.</p>
      {d.status === "draft" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn primary sm" onClick={async () => { await patch({ text }); await patch({ action: "approve" }); }}>Save and approve</button><button className="btn ghost sm" onClick={() => patch({ action: "reject" })}>Reject draft</button></div>}
      {d.status === "approved" && <div style={{ display: "grid", gap: 8 }}>{x && <button className="btn lime sm" disabled={busy} onClick={publish}>{busy ? "Posting…" : `Post now to @${x}`}</button>}<a className={`btn ${x ? "ghost" : "primary"} sm`} target="_blank" rel="noreferrer" href={`https://x.com/intent/tweet?text=${encodeURIComponent(d.text)}`}><ExternalLink size={16} /> {x ? "Or open in X and post by hand" : "Open in X to post"}</a>
        <label className="label" htmlFor={`u${d.id}`}>Paste the post link to mark it posted</label><input id={`u${d.id}`} className="field" placeholder="https://x.com/…/status/…" value={url} onChange={(e) => setUrl(e.target.value)} /><button className="btn ghost sm" onClick={() => patch({ action: "posted", url })}>Mark posted</button></div>}
      {d.status === "posting" && <span className="chip grey">Posting…</span>}
      {d.status === "posted" && <a className="chip done" href={d.url ?? "#"} target="_blank" rel="noreferrer">Posted</a>}
      {err && <p className="err" role="alert">{err}</p>}</div>);
}
type Act = { id: string; kind: "complaint" | "status" | "account" | "admin" | "message" | "x"; at: string; title: string; detail: string; actor: string; link: string | null };
const KINDS = [["all", "All"], ["complaint", "Complaints"], ["status", "Status changes"], ["account", "Accounts"], ["admin", "Admin actions"], ["message", "Messages"], ["x", "X posts"]] as const;
const KICON = { complaint: FileText, status: ArrowRightLeft, account: UserPlus, admin: ShieldCheck, message: MessageSquare, x: Send } as const;
function ActivityLogs() {
  const [items, setItems] = useState<Act[] | null>(null); const [err, setErr] = useState(""); const [kind, setKind] = useState<(typeof KINDS)[number][0]>("all"); const [text, setText] = useState(""); const [at, setAt] = useState<Date | null>(null);
  const load = useCallback(async () => { const r = await api<{ items: Act[] }>("/api/admin/activity"); if (!r.ok) { setErr((e) => e || (r.error ?? "")); return; } setErr(""); setItems(r.data.items); setAt(new Date()); }, []);
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden) load(); }, 10000); const vis = () => { if (!document.hidden) load(); }; document.addEventListener("visibilitychange", vis); return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); }; }, [load]);
  if (err && !items) return <Retry error={err} onRetry={load} />; if (!items) return <Skeleton />;
  const n = (k: string) => (k === "all" ? items.length : items.filter((i) => i.kind === k).length); const t = text.trim().toLowerCase();
  const shown = items.filter((i) => (kind === "all" || i.kind === kind) && (!t || `${i.title} ${i.detail} ${i.actor}`.toLowerCase().includes(t)));
  return (<>
    <div className="ax-bar"><div className="ax-chips" role="tablist" aria-label="Type">{KINDS.map(([k, l]) => <button key={k} role="tab" aria-selected={kind === k} className={`ax-chip${kind === k ? " on" : ""}`} onClick={() => setKind(k)}>{l}<em>{n(k)}</em></button>)}</div>
      <label className="ax-search"><Search size={16} aria-hidden="true" /><input type="search" placeholder="Search activity" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search activity" /></label></div>
    <p className="db-live ax-live" role="status"><i aria-hidden="true" />Live{at ? ` · updated ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""} · {shown.length} {shown.length === 1 ? "entry" : "entries"}</p>
    <div className="ax-scroll" tabIndex={0}>{shown.length === 0 ? <p className="muted" style={{ padding: 24, textAlign: "center" }}>Nothing matches.</p>
      : <ul className="ax-feed">{shown.map((a) => { const I = KICON[a.kind]; const row = <><span className={`ax-ic k-${a.kind}`}><I size={16} aria-hidden="true" /></span><div className="ax-tx"><b>{a.title}</b>{a.detail && <span className="muted">{a.detail}</span>}</div><div className="ax-meta"><span>{a.actor}</span><time dateTime={a.at} title={new Date(a.at).toLocaleString("en-GB")}>{ago(a.at)} ago</time></div></>;
        return <li key={a.id}>{a.link ? <Link href={a.link} className="ax-row">{row}</Link> : <div className="ax-row">{row}</div>}</li>; })}</ul>}</div>
  </>);
}
function Admin() {
  const [xu, setXu] = useState<string | null>(null); const [q, setQ] = useState<Q | null>(null); const [err, setErr] = useState(""); const [tab, setTab] = useState<(typeof TABS)[number]>("Reviews"); 
  const load = useCallback(async () => { const r = await api<Q>("/api/admin"); if (!r.ok) setErr(r.error ?? ""); else { setErr(""); setQ(r.data); } }, []);
  useEffect(() => { load(); api<{ connected: boolean; username: string | null }>("/api/admin/x").then((r) => { if (r.ok && r.data.connected) setXu(r.data.username); }); }, [load]);
  if (err) return <Retry error={err} onRetry={load} />; if (!q) return <Skeleton />;
  const count: Partial<Record<(typeof TABS)[number], number>> = { Reviews: q.reviews.length, "X posts": q.drafts.filter((d) => d.status !== "posted" && d.status !== "rejected").length, Unanswered: q.unanswered.length };
  return (<>
    <div className="ax-tabs" role="tablist" aria-label="Admin sections">{TABS.map((t) => { const I = ICON[t]; return <button key={t} role="tab" aria-selected={tab === t} className={`ax-tab${tab === t ? " on" : ""}`} onClick={() => setTab(t)}><I size={17} aria-hidden="true" />{t}{count[t] ? <em>{count[t]}</em> : null}</button>; })}</div>
    <section className="card ax-panel" aria-label={tab}>
      <div className="ax-ph"><h2>{tab}</h2><p className="muted">{ABOUT[tab]}</p></div>
      {tab === "Activity logs" ? <ActivityLogs /> : <div className="ax-scroll" tabIndex={0}><div className="ax-cards">
        {tab === "Reviews" && (q.reviews.length === 0 ? <Empty title="Queue is clear" text="Reviews appear here after a third rejection or reopen, a second redirect, a 72-hour silence, or a doubtful report." /> : q.reviews.map((r) => <ReviewCard key={r.id} r={r} depts={q.departments} onDone={load} />))}
        {tab === "X posts" && (q.drafts.length === 0 ? <Empty title="No drafts" text="Drafts are created for third rejections or reopens and for overdue complaints with enough upvotes." /> : q.drafts.map((d) => <DraftCard key={d.id} d={d} onDone={load} x={xu} />))}
        {tab === "Unanswered" && (q.unanswered.length === 0 ? <Empty title="Nothing waiting" text="Repairs that a department marked solved appear here while the reporter still has time to confirm or reopen them. If nobody answers in time, they move to Reviews." /> : q.unanswered.map((u) => { const left = Math.max(0, Math.round(q.settings.answerHours - (Date.now() - Date.parse(u.solved_at)) / 3600_000)); return <div className="card" key={u.id}><span className="chip grey">{u.id}</span><h3 style={{ fontSize: 18, margin: "8px 0 4px" }}>{u.title}</h3><p className="muted">Marked solved {ago(u.solved_at)} ago. The reporter has {left} h left to confirm or reopen it, then it moves to Reviews.</p><Link href={`/complaint/${u.id}`} style={{ color: "var(--lime-400)", fontSize: 14 }}>Open complaint</Link></div>; }))}
      </div></div>}
    </section>
  </>);
}
export default function Page() { return <Shell><div className="ax-page"><div className="mc-head"><div><p className="muted">Admin · sample data</p><h1 className="d">Admin</h1></div></div><Gate roles={["admin"]}><Admin /></Gate></div></Shell>; }
