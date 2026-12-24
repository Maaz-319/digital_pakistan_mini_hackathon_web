"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ThumbsUp, ThumbsDown, Lock, X } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Ring } from "@/components/Ring";
import { Skeleton, Retry } from "@/components/Bits";
import { useAuth } from "@/components/Auth";
import { api, ago } from "@/lib/api";
import { statusInfo } from "@/lib/data";
import type { Detail } from "@/lib/types";

const label = (e: { from: string | null; to: string }) => (e.from && e.from === e.to ? "Redirected" : statusInfo[e.to as keyof typeof statusInfo]?.label ?? e.to);
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const { me, refresh } = useAuth();
  const [d, setD] = useState<Detail | null>(null); const [err, setErr] = useState(""); const [sheet, setSheet] = useState<null | "reopen" | "withdraw" | "appeal">(null); const [text, setText] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [lb, setLb] = useState<number | null>(null);
  const load = useCallback(async () => { setErr(""); const r = await api<Detail>(`/api/complaints/${id}`); if (!r.ok) setErr(r.status === 404 ? "We could not find that complaint, or you cannot see it." : r.error ?? ""); else setD(r.data); }, [id]);
  useEffect(() => { load(); }, [load]);
  const count = d?.photos.length ?? 0;
  useEffect(() => {
    if (lb === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setLb(null); else if (e.key === "ArrowRight") setLb((i) => (i === null ? i : (i + 1) % count)); else if (e.key === "ArrowLeft") setLb((i) => (i === null ? i : (i - 1 + count) % count)); };
    document.addEventListener("keydown", key); const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = o; };
  }, [lb, count]);
  const act = async (to: string, reason?: string) => { setBusy(true); setMsg(""); const r = await api(`/api/complaints/${id}/transition`, { to, reason }); setBusy(false); if (!r.ok) { setMsg(r.error ?? ""); return; } setSheet(null); setText(""); await load(); refresh(); };
  if (err) return <Shell><Retry error={err} onRetry={load} /></Shell>;
  if (!d) return <Shell><Skeleton /></Shell>;
  const s = statusInfo[d.status]; const yours = d.isReporter && d.status === "marked_solved";
  const arcs = d.status === "closed_by_admin" ? 3 : s.arcs;
  const headline = yours ? "Is it really fixed?" : d.status === "confirmed" ? "Loop closed. Thank you." : d.status === "reopened" ? "Back with the department." : d.status === "admin_review" ? "With an admin." : d.status === "closed_by_admin" ? "Closed by an admin." : d.title;
  const sub = yours && d.answerDeadline ? `${d.department} marked it solved. Please answer by ${new Date(d.answerDeadline).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}.` : `${d.id} · ${d.department} · ${d.area}`;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" });
  const sevTone = d.severity === "High" || d.severity === "Urgent" ? "alert" : "grey";
  const facts: [string, React.ReactNode][] = [["Reference", d.id], ["Department", d.department ?? "Not assigned yet"], ["Area", d.area ?? "Lahore"], ["Category", d.category], ["Filed", fmt(d.createdAt)], ["Priority", <span key="p" className={`chip ${sevTone}`}>{d.severity} · score {d.score}</span>], ["Upvotes", d.votes]];
  return (
    <Shell>
      <Link href={d.isReporter ? "/mine" : "/nearby"} className="cd-back"><ChevronLeft size={18} />Back</Link>
      <div className="cd-top">
        <div className="hero-d cd-hero">
          <div className="cd-hrow">
            <Ring step={arcs} size={104} stroke={12} tone={d.status === "reopened" ? "alert" : ["rejected", "withdrawn", "discarded"].includes(d.status) ? "grey" : "lime"} label={`${s.label}, step ${arcs} of 4`} key={d.status} />
            <div className="cd-hd"><div className="cd-chips"><span className={`chip ${yours ? "done" : s.tone}`}>{yours ? "Your turn" : s.label}</span>{d.overdue && <span className="chip alert">Overdue</span>}{d.reopens > 0 && <span className="chip alert">Reopened {d.reopens}×</span>}{d.comebackOf && <span className="chip grey">Comeback to {d.comebackOf}</span>}</div>
              <h1 className="d">{headline}</h1><p>{sub}</p></div>
          </div>
          {yours && <div className="cd-ask"><button className="btn primary" disabled={busy} onClick={() => act("confirmed")}><ThumbsUp size={18} /> Yes, fixed</button><button className="btn ghost cd-no" onClick={() => setSheet("reopen")}><ThumbsDown size={18} /> Still broken</button></div>}
          {(d.isReporter && (d.status === "submitted" || (d.status === "rejected" && !d.final) || d.status === "closed_by_admin" || d.status === "discarded" || d.status === "confirmed")) || (d.status === "confirmed" && !d.isReporter && me?.role === "citizen") ? <div className="cd-acts">
            {d.isReporter && d.status === "submitted" && <button className="btn ghost cd-w" onClick={() => setSheet("withdraw")}>Withdraw this complaint</button>}
            {d.isReporter && d.status === "rejected" && !d.final && <button className="btn primary" onClick={() => act("reopened", "Raised again by the reporter")}>Raise it again</button>}
            {d.isReporter && d.status === "closed_by_admin" && <button className="btn primary" onClick={() => act("reopened", "Still broken after admin close")}>It is still broken</button>}
            {d.isReporter && d.status === "discarded" && <button className="btn primary" onClick={() => act("admin_review", "Appeal")}>Appeal to an admin</button>}
            {d.isReporter && d.status === "confirmed" && <Link href={`/report?comeback=${d.id}`} className="btn primary">The problem came back</Link>}
            {d.status === "confirmed" && !d.isReporter && (me?.role === "citizen" || me?.role === "admin") && <Link href={`/report?comeback=${d.id}`} className="btn primary">Disagree with this fix? File a linked complaint</Link>}</div> : null}
          {msg && <p className="err" role="alert">{msg}</p>}
        </div>
        <section className="card cd-card"><h2 className="cd-h">At a glance</h2>
          <dl className="cd-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      </div>
      <section className="card cd-card cd-tl"><h2 className="cd-h">Timeline</h2>
        <ol className="cd-steps">
          {d.events.map((e, i) => <li key={i} className="ok"><b>{label(e)}</b><div className="muted">{e.by} · {ago(e.createdAt)} ago{e.reason ? ` · ${e.reason}` : ""}</div></li>)}
          {["submitted", "processing", "marked_solved", "reopened", "rejected"].includes(d.status) && <li className="pending"><b>Your confirmation</b><div className="muted">Not yet. Only the reporter can close this.</div></li>}
        </ol></section>
      <div className="cd-bottom">
        <section className="card cd-card"><h2 className="cd-h">What was reported</h2>
          {headline !== d.title && <h3 className="cd-title">{d.title}</h3>}
          <p className="cd-desc">{d.description || "No description."}</p>
          {(d.solveNote || d.reviewReason) && <div className="cd-notes">
            {d.solveNote && <div><span>Department note</span><p>{d.solveNote}</p></div>}
            {d.reviewReason && <div><span>Why an admin has it</span><p>{d.reviewReason}</p></div>}</div>}
        </section>
        <section className="card cd-card"><h2 className="cd-h">Photos</h2>
          {d.photos.length > 0 ? <div className="thumbs">{d.photos.map((p, i) => <figure key={p.id} style={{ position: "relative", maxWidth: "none", margin: 0 }}><button type="button" className="cd-ph" onClick={() => setLb(i)} aria-label={`Open ${p.kind} photo ${i + 1} of ${d.photos.length}`}><img src={`/api/photos/${p.id}`} alt={`${p.kind} photo`} /></button><span className="chip grey" style={{ position: "absolute", left: 8, bottom: 8, pointerEvents: "none" }}>{p.kind === "before" ? "Before" : "After"}</span></figure>)}</div>
            : <p className="muted cd-nophoto"><Lock size={16} aria-hidden="true" /> Photos are private. Only the reporter, the assigned department and an admin can see them.</p>}
        </section>
      </div>
      {d.reporter && <section className="card cd-card" style={{ marginTop: 18 }}><h2 className="cd-h">Reporter <small>admin only</small></h2><p className="cd-desc">{d.reporter.name} · {d.reporter.email}</p></section>}
      {lb !== null && d.photos[lb] && <div className="lb" role="dialog" aria-modal="true" aria-label={`Photo ${lb + 1} of ${d.photos.length}`} onClick={() => setLb(null)}>
        <button type="button" className="lb-x" aria-label="Close photo" onClick={() => setLb(null)} autoFocus><X size={22} /></button>
        {d.photos.length > 1 && <button type="button" className="lb-n lb-prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setLb((lb - 1 + d.photos.length) % d.photos.length); }}><ChevronLeft size={26} /></button>}
        <figure onClick={(e) => e.stopPropagation()}><img src={`/api/photos/${d.photos[lb].id}`} alt={`${d.photos[lb].kind} photo`} /><figcaption><span className="chip grey">{d.photos[lb].kind === "before" ? "Before" : "After"}</span> {lb + 1} / {d.photos.length}</figcaption></figure>
        {d.photos.length > 1 && <button type="button" className="lb-n lb-next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setLb((lb + 1) % d.photos.length); }}><ChevronRight size={26} /></button>}
      </div>}
      {sheet && <div className="sheet" role="dialog" aria-modal="true" aria-label={sheet === "reopen" ? "Still broken" : "Withdraw"}><div>
        <h2 className="d" style={{ fontSize: 26 }}>{sheet === "reopen" ? "Still broken?" : "Withdraw this complaint?"}</h2>
        <p style={{ color: "var(--ink-2)", margin: "8px 0 18px" }}>{sheet === "reopen" ? `It goes back to ${d.department} with its whole history. This counts toward the reopen total.` : "It will be hidden from the feed. You can only do this before a department starts."}</p>
        {sheet === "reopen" && <textarea className="field" placeholder="What is still wrong?" value={text} onChange={(e) => setText(e.target.value)} />}
        {msg && <p className="err" role="alert">{msg}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}><button className="btn ghost" onClick={() => setSheet(null)}>Cancel</button><button className="btn primary" style={{ flex: 1 }} disabled={busy || (sheet === "reopen" && text.trim().length < 3)} onClick={() => act(sheet === "reopen" ? "reopened" : "withdrawn", text || undefined)}>{sheet === "reopen" ? "Reopen it" : "Withdraw"}</button></div>
      </div></div>}
    </Shell>
  );
}
