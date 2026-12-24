"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, Sparkles, MapPin, Check, X, LocateFixed } from "lucide-react";
import dynamic from "next/dynamic";
import { Shell } from "@/components/Shell";
import { Gate } from "@/components/Auth";
import { Ring } from "@/components/Ring";
import { api } from "@/lib/api";
import type { Area } from "@/lib/types";
import { inLahore } from "@/lib/lahore";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="mapview" style={{ height: 260 }} /> });
type Sug = { suggestion: { category: string; severity: string; reason: string } | null; source: string; department: string | null };
const SEV = ["Low", "Medium", "High", "Urgent"];
function Flow() {
  const q = useSearchParams(); const comebackOf = q.get("comeback") ?? undefined;
  const [step, setStep] = useState(1); const [files, setFiles] = useState<File[]>([]); const fileRef = useRef<HTMLInputElement>(null);
  const [areas, setAreas] = useState<Area[]>([]); const [cats, setCats] = useState<string[]>([]); const [areaId, setAreaId] = useState(1); const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [category, setCategory] = useState(""); const [severity, setSeverity] = useState("Medium");
  const [sug, setSug] = useState<Sug | null>(null); const [thinking, setThinking] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState<{ id: string; status: string } | null>(null);
  const [dups, setDups] = useState<{ id: string; title: string }[] | null>(null); const [saved, setSaved] = useState(false);
  useEffect(() => { api<{ areas: Area[]; categories: string[] }>("/api/meta").then((r) => { if (r.ok) { setAreas(r.data.areas); setCats(r.data.categories); } }); const d = localStorage.getItem("fixly-draft"); if (d) { try { const j = JSON.parse(d); setTitle(j.title ?? ""); setDesc(j.desc ?? ""); } catch {} } }, []);
  useEffect(() => { localStorage.setItem("fixly-draft", JSON.stringify({ title, desc })); }, [title, desc]);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);
  const area = areas.find((a) => a.id === areaId); const pt = geo ?? (area ? { lat: area.lat, lng: area.lng } : { lat: 31.5383, lng: 74.3203 });
  const addFiles = (l: FileList | null) => { if (!l) return; const n = [...files, ...Array.from(l)].filter((f) => f.type.startsWith("image/")).slice(0, 3); setFiles(n); };
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { if (!inLahore(p.coords.latitude, p.coords.longitude)) { setErr("You seem to be outside Lahore. Fixly covers Lahore only. Tap the map inside the green line."); return; } setErr(""); setGeo({ lat: p.coords.latitude, lng: p.coords.longitude }); }, () => setErr("Location is off. Pick your area from the list."), { timeout: 8000 });
  useEffect(() => {
    if (step !== 3) return; setThinking(true); setSug(null); let live = true;
    api<Sug>("/api/ai/suggest", (() => { const f = new FormData(); f.set("text", `${title}. ${desc}`); if (files[0]) f.set("photo", files[0]); return f; })()).then((r) => { if (!live) return; setThinking(false); if (r.ok) { setSug(r.data); if (r.data.suggestion) { setCategory(r.data.suggestion.category); setSeverity(r.data.suggestion.severity); } } });
    return () => { live = false; };
  }, [step, title, desc]);
  const submit = async (confirmNotDuplicate = false) => {
    setBusy(true); setErr("");
    const f = new FormData(); f.set("title", title); f.set("description", desc); f.set("category", category); f.set("severity", severity); f.set("lat", String(pt.lat)); f.set("lng", String(pt.lng)); if (comebackOf) f.set("comebackOf", comebackOf); if (confirmNotDuplicate) f.set("confirmNotDuplicate", "1");
    files.forEach((x) => f.append("photos", x));
    const r = await api<{ id: string; status: string; duplicates?: { id: string; title: string }[] }>("/api/complaints", f); setBusy(false);
    if (r.status === 409) { setDups(r.data.duplicates ?? []); return; }
    if (!r.ok) { setErr(r.error ?? ""); return; }
    localStorage.removeItem("fixly-draft"); setDone({ id: r.data.id, status: r.data.status });
  };
  if (done) return (
    <div className="formcard" style={{ textAlign: "center", alignItems: "center", paddingTop: 40 }}>
      <Ring step={done.status === "submitted" ? 1 : 0} size={120} stroke={13} label="Submitted, step 1 of 4" />
      <h1 className="d">{done.status === "submitted" ? "Sent. Now it is a loop." : done.status === "admin_review" ? "Held for a quick review." : "We could not accept this."}</h1>
      <p style={{ color: "var(--ink-2)", maxWidth: 440 }}>{done.status === "submitted" ? `${done.id} reached ${sug?.department ?? "the right department"}. You will get an alert when it moves, and only you can confirm the repair.` : done.status === "admin_review" ? `${done.id} looked unusual, so an admin will check it first.` : `${done.id} was discarded as abuse. You can appeal from My complaints.`}</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}><Link href={`/complaint/${done.id}`} className="btn primary">Open {done.id}</Link><Link href="/mine" className="btn ghost">My complaints</Link></div>
    </div>);
  return (
    <div className="formcard">
      <div><div className="muted" style={{ display: "flex", justifyContent: "space-between" }}><span>Step {step} of 3{comebackOf ? ` · comeback to ${comebackOf}` : ""}</span>{saved && <span role="status">Draft saved</span>}</div>
        <div className="steps" style={{ marginTop: 8 }}>{[1, 2, 3].map((i) => <i key={i} className={step >= i ? "on" : ""} />)}</div></div>
      {step === 1 && <>
        <h1 className="d">Show us the problem</h1>
        <div className="thumbs">
          {previews.map((u, i) => <div key={u} style={{ position: "relative" }}><img src={u} alt={`Photo ${i + 1}`} /><button aria-label={`Remove photo ${i + 1}`} onClick={() => setFiles(files.filter((_, k) => k !== i))} style={{ position: "absolute", top: 6, right: 6, width: 36, height: 36, borderRadius: 99, border: 0, background: "rgba(0,0,0,.6)", color: "#fff", cursor: "pointer" }}><X size={16} /></button></div>)}
          {files.length < 3 && <button className="drop" onClick={() => fileRef.current?.click()} style={{ aspectRatio: "1", padding: 8 }}><Camera /><span>Add photo</span></button>}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <p className="muted">Photos are optional: up to 3, 5 MB each. Location data is removed from every photo. No video.</p>
        <div className="card" style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}><MapPin color="#C6F36B" /><div style={{ flex: 1 }}><b>{geo ? "Your location" : area?.name_en ?? "Ichhra"}</b><div className="muted">{geo ? "Pin placed. Drag it or tap the map to adjust." : "Tap the map to place the pin exactly, or use your location."}</div></div></div>
          <MapView center={pt} pins={[]} pick={pt} onPick={(lat, lng) => setGeo({ lat, lng })} height={260} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="pill" onClick={locate}><LocateFixed size={14} style={{ marginInlineEnd: 6, verticalAlign: -2 }} />Use my location</button>
            <label className="sr" htmlFor="a2">Area</label><select id="a2" className="pill" value={areaId} onChange={(e) => { setGeo(null); setAreaId(+e.target.value); }}>{areas.map((a) => <option key={a.id} value={a.id}>{a.name_en}</option>)}</select></div>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary block" onClick={() => { setErr(""); setStep(2); }}>Continue</button>
      </>}
      {step === 2 && <>
        <h1 className="d">Say it in your words</h1>
        <div><label className="label" htmlFor="t">Title</label><input id="t" className="field" value={title} maxLength={90} onChange={(e) => { setTitle(e.target.value); setSaved(true); }} placeholder="Sewage overflowing at main drain" /></div>
        <div><label className="label" htmlFor="d">What is happening?</label><textarea id="d" className="field" value={desc} onChange={(e) => { setDesc(e.target.value); setSaved(true); }} placeholder="Write in your own words." /></div>
        <p className="muted">AI reads your text to suggest a department. You can change it. Use made-up details while testing: free-tier AI may be read by people.</p>
        <div style={{ display: "flex", gap: 10 }}><button className="btn ghost" onClick={() => setStep(1)}>Back</button><button className="btn primary" style={{ flex: 1 }} disabled={title.trim().length < 4} onClick={() => setStep(3)}>Check and submit</button></div>
      </>}
      {step === 3 && <>
        <h1 className="d">Check and submit</h1>
        <div className="card"><span className="chip grey">Your report</span><h3 style={{ fontSize: 22, margin: "8px 0 4px" }}>{title}</h3><p className="muted">{desc || "No description"} · {files.length} photo{files.length > 1 ? "s" : ""}</p></div>
        <div className="ai" aria-live="polite"><Sparkles size={24} color="#C6F36B" />
          {thinking ? <div style={{ flex: 1, display: "grid", gap: 8 }}><div className="skel" style={{ width: "40%" }} /><div className="skel" style={{ width: "70%" }} /></div>
            : sug?.suggestion ? <div style={{ flex: 1 }}><span className="muted">Suggested ({sug.source === "gemini" ? "Gemini" : "simple rules"})</span><br /><b>{sug.department} · {sug.suggestion.severity}</b><div className="muted">{sug.suggestion.reason}</div></div>
            : <div style={{ flex: 1 }}><b>No suggestion this time</b><div className="muted">Choose a category yourself. Reporting works either way.</div></div>}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div><label className="label" htmlFor="cat">Category</label><select id="cat" className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Choose…</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="sev">How serious?</label><select id="sev" className="field" value={severity} onChange={(e) => setSeverity(e.target.value)}>{SEV.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <div style={{ display: "flex", gap: 10 }}><button className="btn ghost" onClick={() => setStep(2)}>Back</button><button className="btn primary" style={{ flex: 1 }} disabled={thinking || busy || !category} onClick={() => submit()}><Check size={18} /> {busy ? "Sending…" : "Submit report"}</button></div>
      </>}
      {dups && <div className="sheet" role="dialog" aria-modal="true" aria-label="Is it one of these?"><div className="dup">
        <h2 className="d" style={{ fontSize: 26 }}>Is it one of these?</h2><p style={{ color: "var(--ink-2)" }}>Open problems of the same kind within 100 m. An upvote helps more than a second report.</p>
        {dups.map((d) => <Link key={d.id} href={`/complaint/${d.id}`} className="item hov"><b>{d.title}</b><span className="muted" style={{ marginInlineStart: "auto" }}>{d.id}</span></Link>)}
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}><button className="btn ghost" onClick={() => setDups(null)}>Cancel</button><button className="btn primary" style={{ flex: 1 }} onClick={() => { setDups(null); submit(true); }}>No, it is a new problem</button></div></div></div>}
    </div>
  );
}
export default function Report() { return <Shell><Gate roles={["citizen", "admin"]} redirect><Suspense><Flow /></Suspense></Gate></Shell>; }
