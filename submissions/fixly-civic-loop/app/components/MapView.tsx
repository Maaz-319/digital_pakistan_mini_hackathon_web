"use client";
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as ML, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { LAHORE_RING, LAHORE_BOUNDS, inLahore } from "@/lib/lahore";

export type Pin = { id: string; lat: number; lng: number; color: string; title: string };
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
const STYLE = process.env.NEXT_PUBLIC_MAP_STYLE ?? "https://tiles.openfreemap.org/styles/liberty";
const circle = (lat: number, lng: number, km: number) => { const pts: [number, number][] = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; pts.push([lng + (km / (111 * Math.cos((lat * Math.PI) / 180))) * Math.cos(a), lat + (km / 111) * Math.sin(a)]); } return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [pts] } }; };

/** Recolour the OpenFreeMap "liberty" style with Google-Maps-like colours (same open data, no Google tiles). */
function googleLook(m: ML) {
  const fill = (id: string, c: string) => { try { m.setPaintProperty(id, "fill-color", c); } catch { /* layer missing */ } };
  const line = (id: string, c: string) => { try { m.setPaintProperty(id, "line-color", c); } catch { /* layer missing */ } };
  try { m.setPaintProperty("background", "background-color", "#f2f0ea"); } catch { /* */ }
  ["water"].forEach((i) => fill(i, "#aadaff")); ["waterway_river", "waterway_other"].forEach((i) => line(i, "#aadaff"));
  ["park", "landcover_wood", "landcover_grass", "landuse_pitch", "landuse_track", "landcover_wetland"].forEach((i) => fill(i, "#c8e6b6"));
  fill("landuse_residential", "#efede6"); fill("landuse_hospital", "#fde3e1"); fill("landuse_school", "#f1e8c8"); fill("landuse_cemetery", "#d4e8c8"); fill("landcover_sand", "#f2e8c9");
  try { m.setPaintProperty("building", "fill-color", "#e6e2d8"); m.setPaintProperty("building", "fill-outline-color", "#d8d3c6"); } catch { /* */ }
  for (const k of ["road", "bridge", "tunnel"]) {
    ["minor", "service_track", "link", "street", "path_pedestrian"].forEach((n) => line(`${k}_${n}`, "#ffffff"));
    line(`${k}_secondary_tertiary`, "#ffffff"); line(`${k}_trunk_primary`, "#fde293"); line(`${k}_motorway`, "#fbc860"); line(`${k}_motorway_link`, "#fbc860");
    ["minor", "service_track", "link", "street", "secondary_tertiary", "path_pedestrian"].forEach((n) => line(`${k}_${n}_casing`, "#d6d6d6"));
    line(`${k}_trunk_primary_casing`, "#e8b84a"); line(`${k}_motorway_casing`, "#e8a23a"); line(`${k}_motorway_link_casing`, "#e8a23a");
  }
}

/** Dim everything outside Lahore and outline the city limit. */
function lahoreMask(m: ML) {
  if (m.getSource("lahore")) return;
  const world: [number, number][] = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
  m.addSource("lahore-mask", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [world, [...LAHORE_RING].reverse()] } } });
  m.addSource("lahore", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: LAHORE_RING } } });
  m.addLayer({ id: "lahore-dim", type: "fill", source: "lahore-mask", paint: { "fill-color": "#04140f", "fill-opacity": 0.62 } });
  m.addLayer({ id: "lahore-glow", type: "line", source: "lahore", paint: { "line-color": "#04140f", "line-width": 22, "line-blur": 14, "line-opacity": 0.55 } });
  m.addLayer({ id: "lahore-line", type: "line", source: "lahore", paint: { "line-color": "#C6F36B", "line-width": 2.5 } });
}

/** Let the reporter grab the radius circle and drag it to a new centre (mouse or touch). */
function enableCircleDrag(m: ML, radiusRef: { current?: number }, centerRef: { current: { lat: number; lng: number } }, dragged: { current: boolean }, cb: { current: { onPick?: (lat: number, lng: number) => void } }, warn: () => void) {
  let start: { lat: number; lng: number } | null = null; let last: { lat: number; lng: number } | null = null; let origin: { lat: number; lng: number } | null = null;
  const move = (e: { lngLat: { lat: number; lng: number } }) => {
    if (!start || !origin) return;
    const lat = origin.lat + (e.lngLat.lat - start.lat), lng = origin.lng + (e.lngLat.lng - start.lng); last = { lat, lng };
    (m.getSource("radius") as maplibregl.GeoJSONSource).setData(circle(lat, lng, radiusRef.current ?? 3));
  };
  const up = () => {
    m.off("mousemove", move); m.off("touchmove", move); m.getCanvas().style.cursor = ""; m.dragPan.enable();
    if (!start || !last || !origin) { start = null; return; }
    const l = last, o = origin; start = null; last = null; origin = null;
    if (!inLahore(l.lat, l.lng)) { (m.getSource("radius") as maplibregl.GeoJSONSource).setData(circle(o.lat, o.lng, radiusRef.current ?? 3)); warn(); return; }
    dragged.current = true; cb.current.onPick?.(l.lat, l.lng);
  };
  const down = (e: { lngLat: { lat: number; lng: number }; preventDefault: () => void }) => {
    e.preventDefault(); m.dragPan.disable(); start = e.lngLat; last = null;
    origin = { ...centerRef.current };
    m.getCanvas().style.cursor = "grabbing"; m.on("mousemove", move); m.on("touchmove", move); m.once("mouseup", up); m.once("touchend", up);
  };
  m.on("mousedown", "radius-fill", down); m.on("touchstart", "radius-fill", down);
  m.on("mouseenter", "radius-fill", () => { if (!start) m.getCanvas().style.cursor = "grab"; });
  m.on("mouseleave", "radius-fill", () => { if (!start) m.getCanvas().style.cursor = ""; });
}

/** Real map (MapLibre + OpenFreeMap tiles). `pins` show issues; `pick` lets the reporter drop a pin. The list next to it always works without the map. */
export default function MapView({ center, radiusKm, pins = [], selected, onSelect, pick, onPick, height = 420 }: { center: { lat: number; lng: number }; radiusKm?: number; pins?: Pin[]; selected?: string | null; onSelect?: (id: string) => void; pick?: { lat: number; lng: number } | null; onPick?: (lat: number, lng: number) => void; height?: number }) {
  const flashBlocked = () => { setBlocked(true); if (blockT.current) clearTimeout(blockT.current); blockT.current = setTimeout(() => setBlocked(false), 3200); };
  const dragged = useRef(false); const radiusRef = useRef(radiusKm); radiusRef.current = radiusKm; const centerRef = useRef(center); centerRef.current = center;
  const [blocked, setBlocked] = useState(false); const blockT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const el = useRef<HTMLDivElement>(null); const map = useRef<ML | null>(null); const marks = useRef<Marker[]>([]); const pickM = useRef<Marker | null>(null); const [ready, setReady] = useState(false); const [failed, setFailed] = useState(false);
  const cb = useRef({ onSelect, onPick }); cb.current = { onSelect, onPick };
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: STYLE, center: [center.lng, center.lat], zoom: 12.5, maxBounds: [[LAHORE_BOUNDS[0][0] - 0.35, LAHORE_BOUNDS[0][1] - 0.3], [LAHORE_BOUNDS[1][0] + 0.35, LAHORE_BOUNDS[1][1] + 0.3]], minZoom: 8, attributionControl: { compact: true } });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      // Show Latin-script (English) place names, not the local-script names.
      m.getStyle().layers.forEach((l) => { if (l.type === "symbol" && l.layout && "text-field" in l.layout) m.setLayoutProperty(l.id, "text-field", ["coalesce", ["get", "name:latin"], ["get", "name_en"], ["get", "name"]]); });
      googleLook(m); lahoreMask(m);
      setReady(true);
    }); m.on("error", () => { if (!m.isStyleLoaded()) setFailed(true); });
    m.on("click", (e) => {
      if (!cb.current.onPick) return;
      if (!inLahore(e.lngLat.lat, e.lngLat.lng)) { setBlocked(true); if (blockT.current) clearTimeout(blockT.current); blockT.current = setTimeout(() => setBlocked(false), 3200); return; }
      cb.current.onPick(e.lngLat.lat, e.lngLat.lng);
    });
    map.current = m; return () => { m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (dragged.current) return; map.current?.easeTo({ center: [center.lng, center.lat], duration: 600 }); }, [center.lat, center.lng]);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return;
    if (radiusKm) {
      const data = circle(center.lat, center.lng, radiusKm);
      const src = m.getSource("radius") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(data); else { m.addSource("radius", { type: "geojson", data }); m.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#9BD93C", "fill-opacity": 0.12 } }); m.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#4B8A12", "line-width": 2 } });
        if (cb.current.onPick) enableCircleDrag(m, radiusRef, centerRef, dragged, cb, flashBlocked); }
      const b = new maplibregl.LngLatBounds(); data.geometry.coordinates[0].forEach((c) => b.extend(c)); if (dragged.current) dragged.current = false; else m.fitBounds(b, { padding: 56, duration: 500, maxZoom: 15 });
    }
  }, [ready, radiusKm, center.lat, center.lng]);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return;
    marks.current.forEach((x) => x.remove()); marks.current = pins.map((p) => {
      const b = document.createElement("button"); b.type = "button"; b.className = `mpin ${selected === p.id ? "on" : ""}`; b.style.background = p.color; b.setAttribute("aria-label", p.title);
      b.onclick = (e) => { e.stopPropagation(); cb.current.onSelect?.(p.id); };
      // The marker element is positioned by MapLibre with `transform`; the tilted pin shape lives inside a wrapper so the two never mix.
      const w = document.createElement("div"); w.className = "mpinw"; w.appendChild(b);
      return new maplibregl.Marker({ element: w, anchor: "bottom", offset: [0, -6] }).setLngLat([p.lng, p.lat]).addTo(m);
    });
  }, [pins, selected, ready]);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return; pickM.current?.remove(); pickM.current = null;
    if (pick) { const e = document.createElement("div"); e.className = "pickpin"; e.innerHTML = '<svg width="38" height="50" viewBox="0 0 38 50" aria-hidden="true"><path d="M19 1C9 1 1 9 1 19c0 13 18 30 18 30s18-17 18-30C37 9 29 1 19 1z" fill="#EA4335" stroke="#fff" stroke-width="2.5"/><circle cx="19" cy="19" r="7" fill="#fff"/></svg>'; e.setAttribute("role", "img"); e.setAttribute("aria-label", "Your pin"); pickM.current = new maplibregl.Marker({ element: e, anchor: "bottom", draggable: !!onPick }).setLngLat([pick.lng, pick.lat]).addTo(m); }
    pickM.current?.on("dragend", () => { const mk = pickM.current!; const l = mk.getLngLat(); if (!inLahore(l.lat, l.lng)) { if (pick) mk.setLngLat([pick.lng, pick.lat]); setBlocked(true); if (blockT.current) clearTimeout(blockT.current); blockT.current = setTimeout(() => setBlocked(false), 3200); return; } cb.current.onPick?.(l.lat, l.lng); });
  }, [pick, ready, onPick]);
  return (<div className={`mapview ${onPick ? "pickable" : ""}`} style={{ height }}>
    <div ref={el} style={{ position: "absolute", inset: 0 }} role="application" aria-label="Map. The list beside it has the same issues." />
    {ready && onPick && !blocked && <div className="maphint" aria-hidden="true">Tap inside the green line to drop a pin</div>}
    {blocked && <div className="maphint warn" role="alert">Pins can only be placed inside Lahore.</div>}
    {!ready && <div className="mapnote" role="status">{failed ? "The map could not load. You may be offline. Everything still works from the list." : "Loading map…"}</div>}
  </div>);
}
