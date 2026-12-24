"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Gate } from "@/components/Auth";
import { StatusRing, StatusChip, Skeleton, Retry } from "@/components/Bits";
import { api } from "@/lib/api";
import { statusInfo } from "@/lib/data";
import { ArrowLeft, Check, X as XIcon, Send, Play, CircleCheck, Image as ImgIcon } from "lucide-react";
import type { Detail, Dept } from "@/lib/types";

type Mode = null | "solve" | "reject" | "redirect";
const fmt = (d: string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const label = (s: string | null) => (s && s in statusInfo ? statusInfo[s as keyof typeof statusInfo].label : (s ?? "Filed").replace(/_/g, " "));
const STEPS = [["Received", 1], ["Processing", 2], ["Marked solved", 3], ["Confirmed", 4]] as const;
function Photo({ id, kind, onOpen }: { id: string; kind: string; onOpen: () => void }) {
  const [bad, setBad] = useState(false);
  return <button type="button" className="dk-pho" onClick={onOpen} aria-label={`Open ${kind} photo`}>{bad ? <span className="dk-pho-x"><ImgIcon size={22} aria-hidden="true" />Photo unavailable</span> : <img src={`/api/photos/${id}`} alt={`${kind} photo`} onError={() => setBad(true)} />}<span className="chip grey">{kind === "before" ? "Before" : "After"}</span></button>;
}

function Operate({ id }: { id: string }) {
  const [d, setD] = useState<Detail | null>(null); const [depts, setDepts] = useState<Dept[]>([]); const [err, setErr] = useState("");
  const [mode, setMode] = useState<Mode>(null); const [note, setNote] = useState(""); const [reason, setReason] = useState(""); const [to, setTo] = useState(0);
  const [photo, setPhoto] = useState<File | null>(null); const fileRef = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState(""); const [toast, setToast] = useState(""); const [busy, setBusy] = useState(false); const [lb, setLb] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await api<Detail>(`/api/complaints/${id}`); if (!r.ok) { setErr(r.status === 404 ? "We could not find that complaint, or it is not yours to work on." : r.error ?? ""); return; } setErr(""); setD(r.data);
    const x = await api<{ departments: Dept[] }>("/api/desk"); if (x.ok) setDepts(x.data.departments);
  }, [id]);
  useEffect(() => { load(); }, [load]);
  if (err) return <Retry error={err} onRetry={load} />; if (!d) return <Skeleton />;
  const reset = () => { setMode(null); setNote(""); setReason(""); setPhoto(null); setMsg(""); };
  const done = async (m: string) => { setToast(m); reset(); await load(); setTimeout(() => setToast(""), 2500); };
  const go = async (status: string) => { setBusy(true); setMsg(""); const r = await api(`/api/complaints/${id}/transition`, { to: status, note, reason }); setBusy(false); if (!r.ok) setMsg(r.error ?? ""); else done("Saved."); };
  const solve = async () => { setBusy(true); setMsg(""); if (photo) { const f = new FormData(); f.set("photo", photo); const p = await api(`/api/complaints/${id}/photos`, f); if (!p.ok) { setBusy(false); setMsg(p.error ?? ""); return; } } await go("marked_solved"); };
  const redirect = async () => { setBusy(true); const r = await api(`/api/complaints/${id}/transition`, { to: "redirect", reason, departmentId: to }); setBusy(false); if (!r.ok) setMsg(r.error ?? ""); else done("Redirect recorded."); };
  const canWork = ["submitted", "processing", "reopened"].includes(d.status);
  const arcs = statusInfo[d.status].arcs; const dead = ["rejected", "withdrawn", "discarded"].includes(d.status);
  const info = d.status === "submitted" || d.status === "reopened" ? "This complaint is waiting for your department. Start processing so the reporter knows you are on it."
    : d.status === "processing" ? "You are working on this. When the repair is done, mark it solved and add a short note for the reporter."
    : d.status === "marked_solved" ? "Marked solved. The reporter now has time to confirm the repair, or say it is still broken."
    : d.status === "confirmed" ? "The reporter confirmed this repair. Nothing more to do." : d.status === "rejected" ? "You rejected this. The reporter can raise it again." : "No action is available in this state.";
  return (<>
    <Link href="/desk" className="dk-back"><ArrowLeft size={16} aria-hidden="true" /> All complaints</Link>
    <header className="dk-head">
      <div className="dk-chips"><StatusChip status={d.status} overdue={d.overdue} /><span className="chip grey">{d.severity} priority</span><span className="chip grey">{d.id}</span></div>
      <h1 className="d dk-t">{d.title}</h1>
      <p className="muted" style={{ margin: 0 }}>{d.area ?? "Lahore"} · {d.category} · filed {fmt(d.createdAt)}</p>
    </header>
    <div className="dk-op">
      <div className="dk-main">
        <section className="card dk-c"><h2 className="db-h">Details</h2>
          <div className="dk-desc">{d.description || "The reporter gave no description."}</div>
          <dl className="dk-facts">{([["Area", d.area ?? "Lahore"], ["Category", d.category], ["Priority", `${d.severity} · score ${d.score}`], ["Upvotes", String(d.votes)], ["Reopened", `${d.reopens ?? 0} time${d.reopens === 1 ? "" : "s"}`], ["Rejected", `${d.rejectedCount} time${d.rejectedCount === 1 ? "" : "s"}`]] as [string, string][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="muted dk-note">The reporter&apos;s identity is hidden from departments. <Link href={`/complaint/${d.id}`}>See the public page</Link></p>
        </section>
        <section className="card dk-c"><h2 className="db-h">Photos <span className="nb-count">{d.photos.length}</span></h2>
          {d.photos.length === 0 ? <p className="muted" style={{ margin: 0 }}>The reporter did not add photos.</p> : <div className="dk-ph">{d.photos.map((p) => <Photo key={p.id} id={p.id} kind={p.kind} onOpen={() => setLb(p.id)} />)}</div>}
        </section>
        <section className="card dk-c"><h2 className="db-h">Timeline <span className="nb-count">{d.events.length}</span></h2>
          <ol className="dk-tl">{[...d.events].reverse().map((e, i) => <li key={i} className={i === 0 ? "now" : ""}><span className="dk-dot" aria-hidden="true" /><div><b>{label(e.to)}</b><span className="muted"> · {e.by}</span><div className="muted dk-when">{fmt(e.createdAt)}</div>{e.reason && <p>{e.reason}</p>}</div></li>)}</ol></section>
      </div>
      <aside className="card dk-c dk-act" aria-label="Actions">
        <h2 className="db-h">Your action</h2>
        <ol className="dk-steps" aria-label="Progress">{STEPS.map(([l, n]) => <li key={l} className={dead ? "" : arcs >= n ? "on" : ""}><i>{!dead && arcs >= n ? <Check size={13} aria-hidden="true" /> : n}</i><span>{l}</span></li>)}</ol>
        {!mode && <><p className="dk-info">{info}</p>
          <div className="dk-btns">
            {(d.status === "submitted" || d.status === "reopened") && <button className="btn primary" disabled={busy} onClick={() => go("processing")}><Play size={16} aria-hidden="true" /> Start processing</button>}
            {d.status === "processing" && <button className="btn primary" onClick={() => setMode("solve")}><CircleCheck size={16} aria-hidden="true" /> Mark as solved</button>}
            {canWork && <><button className="btn ghost" onClick={() => setMode("reject")}><XIcon size={16} aria-hidden="true" /> Reject</button><button className="btn ghost" onClick={() => { setMode("redirect"); setTo(depts.find((x) => x.id !== d.departmentId)?.id ?? 0); }}><Send size={16} aria-hidden="true" /> Send to another department</button></>}
          </div></>}
        {mode === "solve" && <div className="dk-form"><h3>Mark as solved</h3><label className="label" htmlFor="n">Note for the reporter (required)</label><textarea id="n" className="field" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done?" />
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /><button type="button" className="drop" onClick={() => fileRef.current?.click()}>{photo ? `After-photo: ${photo.name}` : "Add after-photo (optional)"}</button>
          <div className="dk-btns two"><button className="btn ghost" onClick={reset}>Cancel</button><button className="btn primary" disabled={busy || !note.trim()} onClick={solve}>Send for confirmation</button></div></div>}
        {(mode === "reject" || mode === "redirect") && <div className="dk-form"><h3>{mode === "reject" ? "Reject this complaint" : "Send to another department"}</h3>
          {mode === "redirect" && <><label className="label" htmlFor="to">Send to</label><select id="to" className="field" value={to} onChange={(e) => setTo(+e.target.value)}>{depts.filter((x) => x.id !== d.departmentId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></>}
          <label className="label" htmlFor="r">Reason (required)</label><textarea id="r" className="field" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
          {mode === "redirect" && d.redirectCount >= 1 && <p className="muted">This is the second redirect, so an admin will assign it.</p>}
          <div className="dk-btns two"><button className="btn ghost" onClick={reset}>Cancel</button><button className="btn primary" disabled={busy || !reason.trim() || (mode === "redirect" && !to)} onClick={() => (mode === "reject" ? go("rejected") : redirect())}>{mode === "reject" ? "Reject" : "Redirect"}</button></div></div>}
        {msg && <div className="err" role="alert">{msg}</div>}
      </aside>
    </div>
    {lb && <div className="lb" role="dialog" aria-modal="true" aria-label="Photo" onClick={() => setLb(null)}><button type="button" className="lb-x" aria-label="Close" onClick={() => setLb(null)}><XIcon size={22} /></button><figure onClick={(e) => e.stopPropagation()}><img src={`/api/photos/${lb}`} alt="Complaint photo" /></figure></div>}
    {toast && <div className="toastmsg" role="status">{toast}</div>}
  </>);
}
export default function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <Shell><Gate roles={["department"]}><Operate id={id} /></Gate></Shell>; }
