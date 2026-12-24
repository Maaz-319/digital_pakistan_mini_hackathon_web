"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUp, LocateFixed, MapPin, X } from "lucide-react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Shell } from "@/components/Shell";
import { StatusChip, StatusRing, Empty, Skeleton, Retry } from "@/components/Bits";
import { useAuth } from "@/components/Auth";
import { api } from "@/lib/api";
import type { Item, Area } from "@/lib/types";
import { inLahore } from "@/lib/lahore";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="mapview" style={{ height: 420 }} /> });
const CATS = ["All", "Water & sewerage", "Garbage", "Roads", "Electricity", "Smog & burning", "Gas"];
const color = (s: string) => (s === "confirmed" ? "#86E6BA" : s === "submitted" ? "#9DBCFF" : s === "reopened" || s === "processing" ? "#FFC878" : "#D2B0FF");
export default function Nearby() {
  const { me } = useAuth(); const router = useRouter();
  const [areas, setAreas] = useState<Area[]>([]); const [areaId, setAreaId] = useState(1); const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [tab, setTab] = useState<"active" | "resolved">("active"); const [cat, setCat] = useState("All"); const [sort, setSort] = useState<"votes" | "new">("votes"); const [radius, setRadius] = useState(3);
  const [items, setItems] = useState<Item[] | null>(null); const [err, setErr] = useState(""); const [sel, setSel] = useState<string | null>(null); const [note, setNote] = useState("");
  useEffect(() => { api<{ areas: Area[] }>("/api/meta").then((r) => r.ok && setAreas(r.data.areas)); }, []);
  const c = geo ?? areas.find((a) => a.id === areaId) ?? { lat: 31.5383, lng: 74.3203 };
  const load = useCallback(async () => {
    setErr(""); const q = new URLSearchParams({ lat: String(c.lat), lng: String(c.lng), radius: String(radius), tab, sort, category: cat });
    const r = await api<{ items: Item[] }>(`/api/complaints?${q}`); if (!r.ok) { setErr(r.error ?? "Could not load."); return; } setItems(r.data.items);
  }, [c.lat, c.lng, radius, tab, sort, cat]);
  useEffect(() => { load(); }, [load]);
  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) { setNote("This browser cannot share your location. Pick your area from the list, or tap the map."); return; }
    setLocating(true); setNote("");
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); if (!inLahore(p.coords.latitude, p.coords.longitude)) { setNote("You seem to be outside Lahore. Fixly covers Lahore only. Tap inside the green line on the map to look around."); return; } setGeo({ lat: p.coords.latitude, lng: p.coords.longitude }); setNote(""); },
      (e) => { setLocating(false); setNote(e.code === 1 ? "Location is blocked for this site. Allow it in your browser (lock icon in the address bar), or tap the map to set your spot." : e.code === 3 ? "Finding your location took too long. Try again, or tap the map to set your spot." : "Could not find your location. Pick your area from the list, or tap the map."); },
      { timeout: 15000, enableHighAccuracy: false, maximumAge: 60000 });
  };
  const vote = async (i: Item) => {
    if (!me) { router.push("/login?next=/nearby"); return; }
    const r = await api<{ upvoted: boolean; votes: number }>(`/api/complaints/${i.id}/upvote`, {}); if (!r.ok) { setNote(r.error ?? ""); return; }
    setNote(""); setItems((l) => l?.map((x) => (x.id === i.id ? { ...x, upvoted: r.data.upvoted, votes: r.data.votes } : x)) ?? null);
  };
  const cur = items?.find((x) => x.id === sel) ?? items?.[0];
  return (
    <Shell>
      <header className="nb-head">
        <div><p className="nb-eyebrow">Lahore · sample data</p><h1 className="d">Nearby</h1>
          <p className="nb-sub">See what neighbours have reported. Tap the map or drag the circle to look somewhere else.</p></div>
        <div className="nb-stats" aria-live="polite"><b>{items ? items.length : "–"}</b><span>{tab === "active" ? "open" : "resolved"} issues<br />within {radius} km</span></div>
      </header>
      <section className="nb-bar" aria-label="Where to look">
        <div className="nb-where">
          <span className="nb-ico" aria-hidden="true"><MapPin size={18} /></span>
          <div className="nb-wt"><small>Looking around</small><b>{geo ? "Your pin" : areas.find((a) => a.id === areaId)?.name_en ?? "Ichhra"}</b></div>
          {geo && <button className="nb-x" onClick={() => setGeo(null)} aria-label="Clear pin and go back to the default area" title="Clear pin"><X size={15} /></button>}
        </div>
        <button className="btn primary sm nb-loc" onClick={locate} disabled={locating}><LocateFixed size={16} aria-hidden="true" /> {locating ? "Finding you…" : "Use my location"}</button>
        <div className="nb-rad"><label className="label" htmlFor="rad"><span>Search radius</span><b>{radius} km</b></label>
          <input id="rad" className="radius" type="range" min={0.5} max={10} step={0.5} style={{ ["--p" as string]: `${((radius - 0.5) / 9.5) * 100}%` }} value={radius} onChange={(e) => setRadius(+e.target.value)} /></div>
      </section>
      {note && <p className="err nb-note" role="status">{note}</p>}
      <div className="nb-map">
        <ul className="nb-legend" aria-label="Pin colours">{[["#9DBCFF", "New"], ["#FFC878", "In progress"], ["#D2B0FF", "Waiting"], ["#86E6BA", "Fixed"]].map(([c, t]) => <li key={t}><i style={{ background: c }} />{t}</li>)}</ul>
        <MapView center={c} radiusKm={radius} height={640} pick={geo} onPick={(lat, lng) => { setGeo({ lat, lng }); setNote(""); }} pins={(items ?? []).map((i) => ({ id: i.id, lat: i.lat, lng: i.lng, color: color(i.status), title: i.title }))} selected={cur?.id} onSelect={setSel} />
      </div>
      <section className="nb-list card nb-panel" aria-label="Issues near you">
        <div className="nb-ph">
          <h2 className="nb-h">Issues near you <span className="nb-count">{items ? items.length : "–"}</span></h2>
          <div className="nb-tools">
            <div className="nb-seg" role="tablist" aria-label="Status"><button role="tab" aria-selected={tab === "active"} className={tab === "active" ? "on" : ""} onClick={() => setTab("active")}>Active</button><button role="tab" aria-selected={tab === "resolved"} className={tab === "resolved" ? "on" : ""} onClick={() => setTab("resolved")}>Resolved</button></div>
            <div className="nb-seg" role="tablist" aria-label="Sort by" title="Urgent = AI severity score + upvotes + days open"><button role="tab" aria-selected={sort === "votes"} className={sort === "votes" ? "on" : ""} onClick={() => setSort("votes")}>Urgent</button><button role="tab" aria-selected={sort === "new"} className={sort === "new" ? "on" : ""} onClick={() => setSort("new")}>New</button></div>
          </div>
        </div>
        <div className="nb-cats" role="group" aria-label="Category">
          {CATS.map((x) => <button key={x} className={`pill ${cat === x ? "on" : ""}`} aria-pressed={cat === x} onClick={() => setCat(x)}>{x}</button>)}
        </div>
        <div className="list nb-items" tabIndex={0} aria-live="polite">
          {err && <Retry error={err} onRetry={load} />}
          {!err && items === null && <><Skeleton /><Skeleton /></>}
          {items?.length === 0 && <Empty title="Nothing here yet" text="Try a larger radius or another category, or report the first one."><Link href="/report" className="btn primary">Report an issue</Link></Empty>}
          {items?.map((i) => (
            <div key={i.id} id={`it-${i.id}`} className={`item hov ${cur?.id === i.id ? "sel" : ""}`} onMouseEnter={() => setSel(i.id)}>
              <StatusRing status={i.status} />
              <Link href={`/complaint/${i.id}`} style={{ flex: 1, minWidth: 0 }}><h2 className="h4">{i.title}</h2><div className="meta">{i.distanceKm} km · {i.severity} · {i.department}</div><StatusChip status={i.status} overdue={i.overdue} />{i.comeback && <span className="chip grey" style={{ marginInlineStart: 6 }}>Comeback</span>}</Link>
              <button className={`up ${i.upvoted ? "on" : ""}`} aria-pressed={i.upvoted} aria-label={`Upvote, ${i.votes} so far`} onClick={() => vote(i)} disabled={i.mine} title={i.mine ? "You cannot upvote your own complaint" : undefined}><ArrowUp size={14} /><b>{i.votes}</b></button>
            </div>))}
        </div>
      </section>
    </Shell>
  );
}
