import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { MapItem } from '../lib/api.ts';
import { baseMap, pinSvg } from './CivicMap.tsx';

/** A small map with one point. The point can be moved only when `onMove` is given. With `empty` there is no point until the person marks one. */
export default function PointMap({ lat, lng, start, empty, accuracy, radius, pin, onMove, zoom = 16, className, label }: { lat: number; lng: number; start?: { lat: number; lng: number }; empty?: boolean; accuracy?: number | null; radius?: number; pin?: Pick<MapItem, 'status' | 'hazard' | 'category'>; onMove?: (lat: number, lng: number, zoom: number) => void; zoom?: number; className?: string; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const move = useRef(onMove);
  move.current = onMove;
  const at = useRef<[number, number]>([lat, lng]);
  at.current = [lat, lng];
  useEffect(() => {
    const m = baseMap(el.current!, { center: start ? [start.lat, start.lng] : [lat, lng], zoom, scrollWheelZoom: false });
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    m.on('click', (e) => move.current?.(e.latlng.lat, e.latlng.lng, m.getZoom()));
    // Keep the point in the middle when the panel changes size.
    const ro = new ResizeObserver(() => {
      m.invalidateSize({ pan: false });
      if (!start) m.setView(at.current, m.getZoom(), { animate: false });
    });
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      m.remove();
    };
    // The map is created once and then updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = pin ? `${pin.status}${pin.hazard}${pin.category.key}` : '';
  useEffect(() => {
    const g = layer.current!;
    g.clearLayers();
    if (empty) return;
    const r = radius ?? accuracy;
    if (r) L.circle([lat, lng], { radius: r, color: '#004643', weight: 1.5, fillColor: '#004643', fillOpacity: 0.08, interactive: false }).addTo(g);
    const icon = pin ? L.divIcon({ html: pinSvg(pin), className: '', iconSize: [34, 42], iconAnchor: [17, 41] }) : L.divIcon({ html: '<div class="here"></div>', className: '', iconSize: [18, 18] });
    const mk = L.marker([lat, lng], { icon, draggable: Boolean(move.current), keyboard: false, title: label }).addTo(g);
    mk.on('dragend', () => move.current?.(mk.getLatLng().lat, mk.getLatLng().lng, map.current!.getZoom()));
    if (radius) map.current!.fitBounds(L.latLng(lat, lng).toBounds(radius * 2.2), { animate: false });
    else if (!start) map.current!.panTo([lat, lng]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, empty, accuracy, radius, key, Boolean(onMove)]);
  return <div ref={el} dir="ltr" role="region" aria-label={label} className={className} />;
}
