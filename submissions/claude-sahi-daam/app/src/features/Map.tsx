// The real map. Leaflet and its tiles load only after the shopper opens it.
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import type { Point } from '../core/rank.ts'
import type { Store } from '../core/types.ts'
import { useT } from '../i18n/index.ts'
import { Icon } from '../ui/parts.tsx'

const dot = (cls: string, label = '') => L.divIcon({ className: `pin ${cls}`, html: `<span>${label}</span>`, iconSize: [34, 34], iconAnchor: [17, 17] })

export default function Map({ stores, chosen, origin, exact, pin, onChoose, onPin }: { stores: Store[]; chosen: string | null; origin: Point | null; /** Set while the device's own position is followed: how exact it is, in metres. */ exact: number | null; pin: Point | null; onChoose: (id: string) => void; onPin: (p: Point) => void }) {
  const { t, p } = useT()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const act = useRef({ onChoose, onPin, pinning: !!pin })
  act.current = { onChoose, onPin, pinning: !!pin }
  // The map follows the shopper until they move it themselves.
  const follow = useRef(true)

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, attributionControl: true, scrollWheelZoom: false }).setView([origin?.lat ?? 31.52, origin?.lng ?? 74.34], origin ? 14 : 11)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, minZoom: 10, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    m.on('dragstart', () => (follow.current = false))
    m.on('click', (e) => act.current.pinning && act.current.onPin({ lat: +e.latlng.lat.toFixed(5), lng: +e.latlng.lng.toFixed(5) }))
    map.current = m
    const seen = new ResizeObserver(() => m.invalidateSize())
    seen.observe(box.current!)
    return () => {
      seen.disconnect()
      m.remove()
    }
    // The map is created once. Later changes are applied below.
    // eslint-disable-next-line
  }, [])

  useEffect(() => {
    const g = layer.current!
    g.clearLayers()
    stores.forEach((s, i) => {
      if (s.lat === null || s.lng === null) return
      const k = L.marker([s.lat, s.lng], { icon: dot(s.id === chosen ? 'shop on' : 'shop', String(i + 1)), title: p(s.name), alt: p(s.name), keyboard: true, zIndexOffset: s.id === chosen ? 900 : 0 })
      k.on('click', () => act.current.onChoose(s.id))
      g.addLayer(k)
    })
    if (origin && !pin) {
      if (exact) g.addLayer(L.circle(origin, { radius: exact, color: '#4aa8ff', weight: 1.5, fillColor: '#4aa8ff', fillOpacity: 0.16, interactive: false }))
      const me = L.marker(origin, { icon: dot(exact ? 'me live' : 'me'), interactive: false, keyboard: false, zIndexOffset: 950 })
      if (exact) me.bindTooltip(t('shops.here.you'), { permanent: true, direction: 'top', offset: [0, -14], className: 'me-tip' })
      g.addLayer(me)
    }
    if (pin) g.addLayer(L.marker(pin, { icon: dot('me set'), interactive: false, keyboard: false }))
  }, [stores, chosen, origin, exact, pin, p, t])

  useEffect(() => {
    const s = stores.find((x) => x.id === chosen)
    if (s && s.lat !== null && s.lng !== null) map.current?.panTo([s.lat, s.lng], { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
    // Only when another shop is picked. The list also changes when the shopper moves.
    // eslint-disable-next-line
  }, [chosen])
  const at = origin && `${origin.lat},${origin.lng}`
  const centre = () => {
    if (!origin || !map.current) return
    // Close enough to read the streets, wide enough to hold the whole circle the shopper may be in.
    const zoom = exact ? Math.min(16, map.current.getBoundsZoom(L.latLng(origin).toBounds(exact * 2.4))) : 14
    map.current.setView(origin, zoom, { animate: false })
  }
  useEffect(() => {
    if (!exact) follow.current = true
    if (follow.current) centre()
    // eslint-disable-next-line
  }, [at])

  return (
    <div className="map">
      <div ref={box} className="map-box" role="region" aria-label={t('shops.map')} />
      <div className="map-zoom">
        {origin && (
          <button className="icon-btn" onClick={() => ((follow.current = true), centre())} aria-label={t('shops.centre')}>
            <Icon name="pin" />
          </button>
        )}
        <button className="icon-btn" onClick={() => map.current?.zoomIn()} aria-label={t('shops.zoom.in')}>
          <Icon name="plus" />
        </button>
        <button className="icon-btn" onClick={() => map.current?.zoomOut()} aria-label={t('shops.zoom.out')}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
