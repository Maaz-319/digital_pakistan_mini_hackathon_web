import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { STATUS_LABEL, groupOf } from '../../../shared/rules.ts';
import type { MapItem } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { pathFor } from './CategoryIcon.tsx';

export const LAHORE: [number, number] = [31.515, 74.315];
export const PIN = {
  pending: { fill: '#FFFFFF', stroke: '#3D4741', icon: '#171C19' },
  verified: { fill: '#2F618C', stroke: '#FFFFFF', icon: '#FFFFFF' },
  progress: { fill: '#C5A059', stroke: '#FFFFFF', icon: '#171C19' },
  resolved: { fill: '#176B4A', stroke: '#FFFFFF', icon: '#FFFFFF' },
  rejected: { fill: '#CBD2CD', stroke: '#FFFFFF', icon: '#4E5751' },
  hazard: { fill: '#A93A2C', stroke: '#FFFFFF', icon: '#FFFFFF' },
};
export const pinStyle = (c: Pick<MapItem, 'status' | 'hazard'>) => {
  const g = groupOf(c.status);
  return c.hazard && g !== 'resolved' && g !== 'rejected' ? PIN.hazard : PIN[g];
};
/** Colour shows the status and the symbol shows the category. */
export function pinSvg(c: Pick<MapItem, 'status' | 'hazard' | 'category'>, selected = false) {
  const s = pinStyle(c);
  return `<svg class="pin${selected ? ' is-selected' : ''}" width="34" height="42" viewBox="0 0 34 42" aria-hidden="true"><path d="M17 1.500C8.400 1.500 1.500 8.200 1.500 16.700 1.500 27 11.300 33.500 17 40.500c5.700-7 15.500-13.500 15.500-23.800C32.500 8.200 25.600 1.500 17 1.500z" fill="${s.fill}" stroke="${s.stroke}" stroke-width="2"/><g transform="translate(8 7.500) scale(.75)" fill="none" stroke="${s.icon}" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><path d="${pathFor(c.category.key)}"/></g></svg>`;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function baseMap(el: HTMLElement, opts: L.MapOptions = {}) {
  const map = L.map(el, { center: LAHORE, zoom: 12, minZoom: 5, zoomControl: false, zoomAnimation: !reduced(), fadeAnimation: !reduced(), ...opts });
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

interface Props {
  items: MapItem[];
  selected?: string | null;
  onSelect?: (ref: string) => void;
  here?: { lat: number; lng: number; accuracy: number } | null;
  /** Changes when the map should move to fit the pins again. */
  fitKey?: string;
  wheel?: boolean;
  className?: string;
  label: string;
}

export default function CivicMap({ items, selected, onSelect, here, fitKey, wheel = true, className, label }: Props) {
  const { t } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const hereLayer = useRef<L.LayerGroup>(null);
  const live = useRef({ items, selected, onSelect, t });
  live.current = { items, selected, onSelect, t };
  const draw = useRef(() => {});

  useEffect(() => {
    const m = baseMap(el.current!, { scrollWheelZoom: wheel });
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    hereLayer.current = L.layerGroup().addTo(m);
    draw.current = () => {
      const { items, selected, onSelect, t } = live.current;
      layer.current!.clearLayers();
      for (const g of cluster(items, m, selected ?? undefined)) {
        if (g.items.length > 1) {
          const b = L.latLngBounds(g.items.map((c) => [c.lat, c.lng]));
          L.marker(b.getCenter(), { icon: L.divIcon({ html: `<div class="cluster">${g.items.length}</div>`, className: '', iconSize: [40, 40] }), title: t('{n} reports here. Select to zoom in.', { n: g.items.length }) })
            .on('click', () => m.flyToBounds(b.pad(0.4), { maxZoom: 18, duration: reduced() ? 0 : 0.6 }))
            .addTo(layer.current!);
        } else {
          const c = g.items[0];
          const on = c.ref === selected;
          L.marker([c.lat, c.lng], { icon: L.divIcon({ html: pinSvg(c, on), className: '', iconSize: [34, 42], iconAnchor: [17, 41] }), title: `${c.ref}: ${c.title} (${t(STATUS_LABEL[c.status])})`, zIndexOffset: on ? 1000 : c.hazard ? 400 : 0, riseOnHover: true })
            .on('click', () => onSelect?.(c.ref))
            .addTo(layer.current!);
        }
      }
    };
    m.on('zoomend', () => draw.current());
    // The sidebar and filters change the map's width without a window resize.
    const ro = new ResizeObserver(() => m.invalidateSize({ pan: false }));
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, [wheel]);

  useEffect(() => draw.current(), [items, selected, t]);
  useEffect(() => {
    if (map.current && items.length) map.current.fitBounds(L.latLngBounds(items.map((c) => [c.lat, c.lng])).pad(0.08), { maxZoom: 15, animate: !reduced() });
    // Refits only when the caller asks, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, items.length > 0]);
  useEffect(() => {
    const c = items.find((i) => i.ref === selected);
    if (c && map.current) map.current.flyTo([c.lat, c.lng], Math.max(map.current.getZoom(), 14), { duration: reduced() ? 0 : 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, items.length > 0]);
  useEffect(() => {
    hereLayer.current?.clearLayers();
    if (!here || !map.current) return;
    L.circle([here.lat, here.lng], { radius: Math.min(here.accuracy, 3000), color: '#2F618C', weight: 1, fillOpacity: 0.08, interactive: false }).addTo(hereLayer.current!);
    L.marker([here.lat, here.lng], { icon: L.divIcon({ html: '<div class="here"></div>', className: '', iconSize: [18, 18] }), title: t('Your location'), interactive: false }).addTo(hereLayer.current!);
    map.current.flyTo([here.lat, here.lng], 15, { duration: reduced() ? 0 : 0.8 });
  }, [here, t]);

  return <div ref={el} dir="ltr" role="region" aria-label={label} className={className} />;
}
