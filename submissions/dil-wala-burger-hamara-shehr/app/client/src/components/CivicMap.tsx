import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { CLOSED, STATUS_LABEL, type Status } from '../../../shared/rules.ts';
import type { MapItem } from '../lib/api.ts';
import { BRAND, HEX } from '../lib/conditions.ts';
import { useI18n } from '../lib/i18n.tsx';
import { pathFor } from './CategoryIcon.tsx';
import { HeatLayer, reachPx } from './heat.ts';

export const LAHORE: [number, number] = [31.515, 74.315];
/** `ring` is the outline. Solid pins are settled or urgent; outlined ones have the same colour with a dark centre. */
export const PIN = {
  waiting: { fill: HEX.wait, ring: BRAND.ink, icon: BRAND.ink },
  verified: { fill: BRAND.ink, ring: HEX.good, icon: HEX.good },
  working: { fill: HEX.active, ring: BRAND.ink, icon: BRAND.ink },
  resolved: { fill: HEX.good, ring: BRAND.ink, icon: BRAND.ink },
  unconfirmed: { fill: HEX.idle, ring: BRAND.ink, icon: BRAND.ink },
  rejected: { fill: BRAND.ink, ring: HEX.crit, icon: '#F98080' },
  hazard: { fill: HEX.crit, ring: '#FFFFFF', icon: '#FFFFFF' },
};
export const PIN_LABEL: Record<keyof typeof PIN, string> = { waiting: 'Waiting or under review', verified: 'Verified', working: 'In progress', resolved: 'Resolved', unconfirmed: 'Closed, unconfirmed', rejected: 'Rejected or reopened', hazard: 'Safety hazard' };
const LOOK: Record<Status, keyof typeof PIN> = {
  PENDING: 'waiting', AWAITING_CONFIRMATION: 'waiting', DISPUTED: 'waiting', VERIFIED: 'verified', ACCEPTED: 'working', ASSIGNED: 'working', IN_PROGRESS: 'working', REOPENED: 'rejected', RESOLVED: 'resolved', RESOLVED_UNCONFIRMED: 'unconfirmed', REJECTED: 'rejected',
};
export const pinStyle = (c: Pick<MapItem, 'status' | 'hazard'>) => PIN[c.hazard && !CLOSED.includes(c.status) ? 'hazard' : LOOK[c.status]];
/** Colour shows the status and the symbol shows the category. */
export function pinSvg(c: Pick<MapItem, 'status' | 'hazard' | 'category'>, selected = false) {
  const s = pinStyle(c);
  return `<svg class="pin${selected ? ' is-selected' : ''}" width="34" height="42" viewBox="0 0 34 42" aria-hidden="true"><path d="M17 1.500C8.400 1.500 1.500 8.200 1.500 16.700 1.500 27 11.300 33.500 17 40.500c5.700-7 15.500-13.500 15.500-23.800C32.500 8.200 25.600 1.500 17 1.500z" fill="${s.fill}" stroke="${s.ring}" stroke-width="2.2"/><g transform="translate(8 7.500) scale(.75)" fill="none" stroke="${s.icon}" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><path d="${pathFor(c.category.key)}"/></g></svg>`;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function baseMap(el: HTMLElement, opts: L.MapOptions = {}) {
  const map = L.map(el, { center: LAHORE, zoom: 12, minZoom: 5, zoomControl: false, zoomSnap: 0.5, zoomAnimation: !reduced(), fadeAnimation: !reduced(), ...opts });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  map.attributionControl.setPrefix(false);
  return map;
}

const CLUSTER_PX = 44;
/** Groups pins that would overlap at the current zoom. */
function cluster(items: MapItem[], map: L.Map, keepRef?: string) {
  const zoom = map.getZoom();
  const groups: { x: number; y: number; items: MapItem[] }[] = [];
  for (const c of items) {
    const p = map.project([c.lat, c.lng], zoom);
    const g = zoom >= 18 || c.ref === keepRef ? undefined : groups.find((q) => q.items[0].ref !== keepRef && Math.hypot(q.x - p.x, q.y - p.y) < CLUSTER_PX);
    if (g) g.items.push(c);
    else groups.push({ x: p.x, y: p.y, items: [c] });
  }
  return groups;
}

export type MapMode = 'heat' | 'both' | 'pins';
export interface AreaRing { id: number; name: string; lat: number; lng: number; radiusM: number }
export interface Spot { lat: number; lng: number; radiusM: number }
interface Props {
  items: MapItem[];
  /** Heatmap, pins, or the heatmap with a small dot for every report. */
  mode?: MapMode;
  /** Lets urgent reports count for more on the heatmap. */
  urgent?: boolean;
  /** Neighbourhood boundaries to outline, with their names. */
  areas?: AreaRing[];
  selected?: string | null;
  onSelect?: (ref: string) => void;
  /** Called with the place and reach when someone selects the heatmap itself. */
  onSpot?: (s: Spot) => void;
  spot?: Spot | null;
  here?: { lat: number; lng: number; accuracy: number } | null;
  /** Where to look when there is nothing to fit, for example an empty city. */
  focus?: { lat: number; lng: number; zoom: number } | null;
  /** Stay on `focus` even when there are reports to fit. */
  hold?: boolean;
  /** Changes when the map should move to fit the pins again. */
  fitKey?: string;
  wheel?: boolean;
  className?: string;
  label: string;
}

export default function CivicMap({ items, mode = 'pins', urgent, areas, selected, onSelect, onSpot, spot, here, focus, hold, fitKey, wheel = true, className, label }: Props) {
  const { t } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const heat = useRef<HeatLayer>(null);
  const hereLayer = useRef<L.LayerGroup>(null);
  const spotLayer = useRef<L.LayerGroup>(null);
  const areaLayer = useRef<L.LayerGroup>(null);
  const live = useRef({ items, mode, selected, onSelect, onSpot, t });
  live.current = { items, mode, selected, onSelect, onSpot, t };
  const draw = useRef(() => {});

  useEffect(() => {
    const m = baseMap(el.current!, { scrollWheelZoom: wheel });
    map.current = m;
    heat.current = new HeatLayer();
    areaLayer.current = L.layerGroup().addTo(m);
    spotLayer.current = L.layerGroup().addTo(m);
    layer.current = L.layerGroup().addTo(m);
    hereLayer.current = L.layerGroup().addTo(m);
    draw.current = () => {
      const { items, mode, selected, onSelect, t } = live.current;
      layer.current!.clearLayers();
      const name = (c: MapItem) => `${c.ref}: ${c.title} (${t(STATUS_LABEL[c.status])})`;
      if (mode !== 'pins')
        for (const c of items) {
          const on = c.ref === selected;
          // The plain heatmap still shows the one report that is open.
          if (mode === 'heat' && !on) continue;
          const s = pinStyle(c);
          L.marker([c.lat, c.lng], { icon: L.divIcon({ html: `<div class="dot${on ? ' is-selected' : ''}" style="--fill:${s.fill};--ring:${s.ring}"></div>`, className: '', iconSize: [28, 28] }), title: name(c), zIndexOffset: on ? 1000 : c.hazard ? 400 : 0, riseOnHover: true })
            .on('click', () => onSelect?.(c.ref))
            .addTo(layer.current!);
        }
      else
        for (const g of cluster(items, m, selected ?? undefined)) {
          if (g.items.length > 1) {
            const b = L.latLngBounds(g.items.map((c) => [c.lat, c.lng]));
            L.marker(b.getCenter(), { icon: L.divIcon({ html: `<div class="cluster${g.items.length > 7 ? ' is-large' : ''}">${g.items.length}</div>`, className: '', iconSize: [40, 40] }), title: t('{n} reports here. Select to zoom in.', { n: g.items.length }) })
              .on('click', () => m.flyToBounds(b.pad(0.4), { maxZoom: 18, animate: !reduced(), duration: 0.6 }))
              .addTo(layer.current!);
          } else {
            const c = g.items[0];
            const on = c.ref === selected;
            L.marker([c.lat, c.lng], { icon: L.divIcon({ html: pinSvg(c, on), className: '', iconSize: [34, 42], iconAnchor: [17, 41] }), title: name(c), zIndexOffset: on ? 1000 : c.hazard ? 400 : 0, riseOnHover: true })
              .on('click', () => onSelect?.(c.ref))
              .addTo(layer.current!);
          }
        }
    };
    m.on('zoomend', () => draw.current());
    m.on('click', (e) => {
      if (live.current.mode === 'pins') return;
      // The circle covers the same reach that one report has on the heatmap, never less than 250 m.
      const p = m.latLngToContainerPoint(e.latlng);
      const radiusM = Math.max(250, m.distance(e.latlng, m.containerPointToLatLng(p.add([reachPx(m.getZoom()) * 1.1, 0]))));
      live.current.onSpot?.({ lat: e.latlng.lat, lng: e.latlng.lng, radiusM: Math.round(radiusM) });
    });
    // The sidebar and filters change the map's width without a window resize.
    const ro = new ResizeObserver(() => m.invalidateSize({ pan: false }));
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, [wheel]);

  useEffect(() => draw.current(), [items, mode, selected, t]);
  useEffect(() => {
    const m = map.current!;
    const h = heat.current!;
    if (mode === 'pins') h.remove();
    else if (!m.hasLayer(h)) h.addTo(m);
  }, [mode, wheel]);
  // A report with a score of 50 counts once. The most urgent count twice, and small ones at least a little.
  useEffect(() => heat.current!.setPoints(urgent ? items.map((c) => ({ lat: c.lat, lng: c.lng, w: Math.max(0.3, c.priority.score / 50) })) : items), [items, urgent, wheel]);
  useEffect(() => {
    areaLayer.current?.clearLayers();
    for (const a of areas ?? []) {
      L.circle([a.lat, a.lng], { radius: a.radiusM, color: BRAND.pine, weight: 2, fillColor: BRAND.pine, fillOpacity: 0.06, interactive: false }).addTo(areaLayer.current!);
      const name = document.createElement('div');
      name.className = 'area-name';
      name.textContent = a.name;
      L.marker([a.lat + a.radiusM / 111_320, a.lng], { icon: L.divIcon({ html: name, className: '', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(areaLayer.current!);
    }
  }, [areas, wheel]);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (items.length && !(hold && focus)) m.fitBounds(L.latLngBounds(items.map((c) => [c.lat, c.lng])).pad(0.1), { maxZoom: 14, animate: !reduced() });
    else if (focus) m.setView([focus.lat, focus.lng], focus.zoom, { animate: !reduced() });
    // Refits only when the caller asks, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, items.length > 0]);
  useEffect(() => {
    const c = items.find((i) => i.ref === selected);
    if (c && map.current) map.current.flyTo([c.lat, c.lng], Math.max(map.current.getZoom(), 14), { animate: !reduced(), duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, items.length > 0]);
  useEffect(() => {
    const m = map.current;
    spotLayer.current?.clearLayers();
    if (!spot || !m) return;
    const c = L.circle([spot.lat, spot.lng], { radius: spot.radiusM, color: BRAND.ink, weight: 2, dashArray: '6 5', fill: false, interactive: false }).addTo(spotLayer.current!);
    if (!m.getBounds().pad(-0.1).contains(c.getBounds())) m.flyToBounds(c.getBounds().pad(0.8), { maxZoom: 14, animate: !reduced(), duration: 0.6 });
  }, [spot]);
  useEffect(() => {
    hereLayer.current?.clearLayers();
    if (!here || !map.current) return;
    L.circle([here.lat, here.lng], { radius: Math.min(here.accuracy, 3000), color: BRAND.ink, weight: 1, fillOpacity: 0.08, interactive: false }).addTo(hereLayer.current!);
    L.marker([here.lat, here.lng], { icon: L.divIcon({ html: '<div class="here"></div>', className: '', iconSize: [18, 18] }), title: t('Your location'), interactive: false }).addTo(hereLayer.current!);
    map.current.flyTo([here.lat, here.lng], 15, { animate: !reduced(), duration: 0.8 });
  }, [here, t]);

  return <div ref={el} dir="ltr" role="region" aria-label={label} className={className} />;
}
