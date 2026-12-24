import { Words } from '../ui/Words.tsx'
import { m } from 'motion/react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ageText, dayKey, dayText } from '../core/dates.ts'
import { rs, type Bi } from '../core/money.ts'
import { directionsUrl, keyOf, metres, placeOf, rankStores, reasonFor, shopUrl, type Point, type Ranked, type Ranking, type Sort } from '../core/rank.ts'
import type { Store } from '../core/types.ts'
import { product } from '../data/catalog.ts'
import { reference } from '../data/rates.ts'
import { MEETING_POINT, SAMPLE_ORIGIN } from '../data/sample.ts'
import { comma, useT, type T } from '../i18n/index.ts'
import { allStores, arrive, chooseStore, getState, leaveForStore, setOrigin, useApp } from '../store/app.ts'
import { go } from '../store/nav.ts'
import { Icon, Seg, tell } from '../ui/parts.tsx'
import { enter } from '../ui/motion.ts'

const RealMap = lazy(() => import('./Map.tsx'))
type Places = { source: string; retrieved: string; areas: { name: Bi; lat: number; lng: number }[]; shops: Omit<Store, 'origin'>[] }
/** Farther than this is not a nearby shop. The rest wait behind a button. */
const NEARBY = 5000
const LAHORE = { lat: 31.52, lng: 74.34 }

export const distanceText = (n: number, t: T) => (n < 950 ? t('shops.m', { n: Math.max(10, Math.round(n / 10) * 10) }) : t('shops.km', { n: (n / 1000).toFixed(1) }))
export function reasonText(r: ReturnType<typeof reasonFor>, t: T, money: (p: number) => string): string {
  const far = 'metres' in r && r.metres !== null && Math.abs(r.metres) >= 20 ? `${comma(getState().prefs.lang)}${t(r.metres > 0 ? 'why.farther' : 'why.nearer', { metres: distanceText(Math.abs(r.metres), t) })}` : ''
  switch (r.kind) {
    case 'cheaper':
      return t('why.cheaper', { amount: money(r.paisa), count: r.items }) + far
    case 'dearer':
      return t('why.dearer', { amount: money(r.paisa), count: r.items }) + far
    case 'same':
      return t('why.same') + far
    case 'only':
      return t('why.only')
    case 'partial':
      return t('shops.partial', { priced: r.priced, of: r.of })
    case 'unpriced':
      return t('shops.noprices')
  }
}

export function Shops() {
  const { t, p, lang } = useT()
  const app = useApp((s) => s)
  const { trip, mode, observations, book, online } = app
  const sample = mode === 'sample'
  const [places, setPlaces] = useState<Places | null>(null)
  const [sort, setSort] = useState<Sort>('best')
  const [locating, setLocating] = useState(false)
  const [problem, setProblem] = useState<'denied' | 'unavailable' | 'outside' | null>(null)
  const [pin, setPin] = useState<Point | null>(null)
  const [showMap, setShowMap] = useState(false)
  const [limit, setLimit] = useState(8)
  const [far, setFar] = useState(false)
  /** How exact the device says its position is, in metres. */
  const [exact, setExact] = useState<number | null>(null)
  const watch = useRef<number | null>(null)
  const unwatch = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current)
    watch.current = null
    setExact(null)
  }
  useEffect(() => () => void (watch.current !== null && navigator.geolocation.clearWatch(watch.current)), [])
  const [chosen, setChosen] = useState<string | null>(trip.store?.id ?? null)

  useEffect(() => {
    if (!sample && !places) void import('../data/places.json').then((x) => setPlaces(x.default as unknown as Places))
  }, [sample, places])

  const origin = trip.origin
  const stores = useMemo<Store[]>(() => {
    if (sample) return allStores(app)
    const own = allStores(app)
    const osm = (places?.shops ?? []).map((s) => ({ ...s, origin: 'osm' as const }))
    return [...own.filter((s) => !osm.some((o) => o.id === s.id)), ...osm]
    // eslint-disable-next-line
  }, [sample, places, app.stores])
  const ranking = useMemo(() => {
    const refs = new Map(trip.plan.map((i) => [keyOf(i), reference(book, i.productId, i.variantId, i.grade)]))
    return rankStores({ stores, plan: trip.plan, observations, references: refs, origin, sort })
  }, [stores, trip.plan, observations, book, origin, sort])
  const all = origin || sample ? ranking.list : ranking.list.filter((r) => r.priced)
  const close = all.filter((r) => r.distance === null || r.distance <= NEARBY || r.priced)
  // In a part of the city with few known shops, the nearest five are still shown.
  const list = sample || far ? all : close.length >= 5 ? close : [...all].sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0)).slice(0, 5)
  // Shops the shopper added are always listed, even though their distance is not known.
  const shown = [...list.slice(0, limit), ...list.slice(limit).filter((r) => r.store.origin === 'user')]

  const from = (x: Point & { label: string }, quiet = false) => {
    setProblem(null)
    setOrigin(x)
    if (!quiet) tell(t('shops.from', { place: placeName(x.label) }))
  }
  const placeName = (label: string) => (label === 'device' ? t('shops.from.me') : label === 'pin' ? t('shops.from.pin') : label === 'sample' ? t('shops.from.sample') : (places?.areas.find((a) => a.name[0] === label)?.name[lang === 'ur' ? 1 : 0] ?? label))
  /** Follows the device while this page is open. The first answer is often rough, and better ones follow within seconds. */
  const locate = () => {
    if (!navigator.geolocation) return setProblem('unavailable')
    unwatch()
    setLocating(true)
    let best: (Point & { off: number }) | null = null
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setLocating(false)
        const x = { lat: +coords.latitude.toFixed(5), lng: +coords.longitude.toFixed(5), off: Math.round(coords.accuracy) }
        if (metres(x, LAHORE) > 35_000) {
          unwatch()
          return setProblem('outside')
        }
        // Small jumps are only noise, so the list stays still until the place is better known or has really changed.
        if (best && x.off > best.off * 0.8 && metres(x, best) < Math.max(40, x.off)) return
        from({ lat: x.lat, lng: x.lng, label: 'device' }, best !== null)
        if (!best) {
          // The first answer opens the map at the shopper's own place.
          setShowMap(true)
          setTimeout(() => document.querySelector('.shops-map')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 120)
        }
        best = x
        setExact(x.off)
      },
      (e) => {
        setLocating(false)
        if (best) return
        unwatch()
        setProblem(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    )
  }
  const choose = (id: string) => {
    setChosen(id)
    const s = stores.find((x) => x.id === id)
    if (s) chooseStore(s)
    document.getElementById(`shop-${id}`)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div className="shops">
      <div className="shops-top">
        <h1><Words text={t('shops.title')} /></h1>
        <p className="quiet">{trip.plan.length ? t('shops.for', { items: trip.plan.map((i) => p(product(i.productId)!.name)).join(comma(lang)) }) : t('shops.for.none')}</p>
      </div>
      <div className="where">
        {sample ? (
          <p>{t('shops.from', { place: placeName(origin?.label ?? 'sample') })}</p>
        ) : (
          <>
            <button className="btn main" onClick={locate} disabled={locating}>
              <Icon name="pin" size={20} /> {t(locating ? 'shops.locating' : 'shops.locate')}
            </button>
            <label className="areapick">
              <span className="legend">{t('shops.area')}</span>
              <select
                className="select"
                value={origin && places?.areas.some((a) => a.name[0] === origin.label) ? origin.label : ''}
                onChange={(e) => {
                  const a = places?.areas.find((x) => x.name[0] === e.target.value)
                  if (!a) return
                  unwatch()
                  from({ lat: a.lat, lng: a.lng, label: a.name[0] })
                }}
              >
                <option value="" disabled>
                  {t('shops.area.pick')}
                </option>
                {places?.areas.map((a) => (
                  <option key={a.name[0]} value={a.name[0]}>
                    {p(a.name)}
                  </option>
                ))}
              </select>
            </label>
            <p className="small quiet private">{problem ? <span className="error">{t(`shops.${problem}`)}</span> : origin ? `${t('shops.from', { place: placeName(origin.label) })}. ${t('shops.private')}` : t('shops.private')}</p>
            {exact !== null && origin?.label === 'device' && <p className={exact > 800 ? 'small where-rough' : 'small quiet'}>{t(exact > 800 ? 'shops.rough' : 'shops.exact', { distance: distanceText(exact, t) })}</p>}
          </>
        )}
      </div>

      <div className="shops-main">
        <div className="shops-map">
          {sample ? (
            <Sketch rows={list} origin={SAMPLE_ORIGIN} chosen={chosen} onChoose={choose} />
          ) : showMap && online ? (
            <Suspense fallback={<p className="map-wait">{t('common.loading')}</p>}>
              <RealMap stores={shown.map((r) => r.store)} chosen={chosen} origin={origin} exact={origin?.label === 'device' ? exact : null} pin={pin} onChoose={choose} onPin={setPin} />
              <PinTools pin={pin} setPin={setPin} origin={origin} onUse={(x) => (unwatch(), from({ ...x, label: 'pin' }), setPin(null))} />
            </Suspense>
          ) : (
            <div className="map-ask glass">
              {online ? (
                <>
                  <button className="btn line" onClick={() => setShowMap(true)}>
                    {t('shops.map.load')}
                  </button>
                  <p className="small quiet">{t('shops.map.note')}</p>
                </>
              ) : (
                <p>{t('shops.map.off')}</p>
              )}
            </div>
          )}
        </div>
        <div className="shops-list">
          <Seg legend={t('shops.sort')} value={sort} options={(['best', 'lowest', 'nearest'] as const).map((v) => ({ value: v, label: t(`sort.${v}`) }))} onChange={setSort} />
          {ranking.fallback && list.length > 0 && <p className="small quiet">{t(`shops.fallback.${ranking.fallback}`)}</p>}
          <ol className="slist">
            {shown.map((r, i) => (
              <ShopRow key={r.store.id} r={r} n={i + 1} ranking={ranking} on={r.store.id === chosen} onChoose={() => choose(r.store.id)} />
            ))}
          </ol>
          {list.length > limit && (
            <button className="link" onClick={() => setLimit(limit + 12)}>
              {t('shops.more')}
            </button>
          )}
          {!sample && !far && origin && all.length > list.length && list.length <= limit && (
            <button className="link" onClick={() => (setFar(true), setSort('nearest'))}>
              {t('shops.far')}
            </button>
          )}
          <details>
            <summary className="link">{t('shops.how')}</summary>
            <p className="small">{t('shops.how.text')}</p>
          </details>
          {!sample && places && <p className="small quiet">{t('shops.osm', { date: dayText(places.retrieved, lang) })}</p>}
          <button className="link" onClick={() => (chooseStore(null), arrive(), go('basket'))}>
            {t('arrive.no.store')}
          </button>
        </div>
      </div>
    </div>
  )
}

function ShopRow({ r, n, ranking, on, onChoose }: { r: Ranked; n: number; ranking: Ranking; on: boolean; onChoose: () => void }) {
  const { t, p, lang } = useT()
  return (
    <li id={`shop-${r.store.id}`} className={on ? 'on' : ''}>
      <button onClick={onChoose} aria-pressed={on}>
        {on && <m.span layoutId="shopline" className="shopline" transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }} />}
        <span className="slist-n num">{n}</span>
        <span className="slist-name">
          <b>{p(r.store.name)}</b>
          <span className="small quiet">
            {p(r.store.kind)}{comma(lang)}{p(r.store.area)}
          </span>
          <span className="small">{reasonText(reasonFor(r, ranking), t, (v) => rs(v, lang))}</span>
          {r.ageDays !== null && (
            <span className="small quiet">
              {t('shops.seen', { age: ageText(daysAgo(r.ageDays), lang) })}. {t(r.stock === 'seen' ? 'shops.stock.seen' : 'shops.stock.unknown')}
            </span>
          )}
        </span>
        <span className="slist-fig num">
          {r.group === 'complete' && <b>{rs(r.total, lang)}</b>}
          {r.distance !== null && (
            <span className="small quiet">
              {r.store.about ? t('shops.about', { distance: distanceText(r.distance, t) }) : distanceText(r.distance, t)} <span className="sl">{t('shops.straight')}</span>
            </span>
          )}
          {!placeOf(r.store) && <span className="small quiet">{t('shops.unplaced')}</span>}
        </span>
      </button>
      {on && <Leave s={r.store} />}
    </li>
  )
}
const daysAgo = (n: number) => dayKey(Date.parse(`${dayKey()}T12:00:00+05:00`) - n * 86_400_000)

function Leave({ s }: { s: Store }) {
  const { t } = useT()
  const origin = useApp((x) => x.trip.origin)
  const sample = s.origin === 'sample'
  const known = placeOf(s)
  // Google finds the shopper by itself, and better than this page can. Only a chosen area or pin is passed on.
  const start = origin && origin.label !== 'device' ? origin : null
  const url = sample ? directionsUrl(MEETING_POINT, null) : shopUrl(s, start)
  return (
    <m.div className="leave" initial={enter({ opacity: 0, y: -6 })} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
      <div className="row">
        {/* Saved before the link opens, so the trip survives even if this tab is closed. */}
        <a className="btn main" href={url} target="_blank" rel="noopener noreferrer" onClick={() => leaveForStore(s)} data-testid="directions">
          {t('shops.directions')} <Icon name="out" size={18} />
          <span className="sr"> ({t('common.newtab')})</span>
        </a>
        <button className="btn line" onClick={() => (chooseStore(s), arrive(), go('basket'))}>
          {t('shops.here')}
        </button>
      </div>
      <p className="small quiet">{t(sample ? 'shops.directions.sample' : s.find || !known ? 'shops.directions.note' : 'shops.directions.branch')}</p>
    </m.div>
  )
}

function PinTools({ pin, setPin, origin, onUse }: { pin: Point | null; setPin: (p: Point | null) => void; origin: Point | null; onUse: (p: Point) => void }) {
  const { t } = useT()
  if (!pin) {
    return (
      <button className="link" onClick={() => setPin(origin ?? LAHORE)}>
        {t('shops.pin')}
      </button>
    )
  }
  const step = 0.0018
  const move = (a: number, b: number) => setPin({ lat: +(pin.lat + a).toFixed(5), lng: +(pin.lng + b).toFixed(5) })
  return (
    <div className="pintools">
      <p className="small">{t('shops.pin.help')}</p>
      <div className="row">
        {(
          [
            ['north', step, 0, 90],
            ['south', -step, 0, 270],
            ['west', 0, -step, 0],
            ['east', 0, step, 180],
          ] as const
        ).map(([d, a, b, turn]) => (
          <button key={d} className="icon-btn boxed" onClick={() => move(a, b)} aria-label={t('shops.move', { direction: t(`dir.${d}`) })}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        ))}
        <button className="btn main" onClick={() => onUse(pin)}>
          {t('shops.pin.use')}
        </button>
        <button className="link" onClick={() => setPin(null)}>
          {t('common.cancel')}
        </button>
      </div>
    </div>
  )
}

/** An original drawing for the made-up shops. It claims no real streets. */
function Sketch({ rows, origin, chosen, onChoose }: { rows: Ranked[]; origin: Point; chosen: string | null; onChoose: (id: string) => void }) {
  const { t, p } = useT()
  const xy = (q: Point) => ({ x: 300 + (q.lng - origin.lng) * 46_000, y: 262 - (q.lat - origin.lat) * 50_000 })
  const me = xy(origin)
  return (
    <div className="sketch">
      <svg viewBox="0 0 600 480" role="img" aria-label={t('shops.schematic')} preserveAspectRatio="xMidYMid slice">
        <rect width="600" height="480" fill="#0b4a45" />
        <path d="M-10 60C120 90 160 30 300 44s200 40 320 10v-70H-10Z" fill="#1f8fa3" />
        <g fill="#12605a">
          <path d="M20 118h118v74H20zM158 108h92v58h-92zM20 212h96v96H20zM20 330h130v120H20zM352 104h108v82H352zM482 96h100v110H482zM170 340h112v110H170zM304 352h84v98h-84zM484 330h98v120h-98zM418 214h40v68h-40zM484 228h98v80h-98z" />
        </g>
        <path d="M136 186h98v136h-98z" fill="#2f9463" />
        <g fill="none" stroke="#0a3a38" strokeWidth="15" strokeLinecap="round">
          <path d="M-10 324C150 330 420 326 610 316M-10 200C130 204 360 192 610 212M262 90C268 210 300 250 296 480M404 80c-2 130 8 260 4 400" />
        </g>
        {rows.map((r) => {
          const at = placeOf(r.store)
          if (!at) return null
          const a = xy(at)
          return <path key={r.store.id + String(r.store.id === chosen)} className={r.store.id === chosen ? 'way' : ''} pathLength={r.store.id === chosen ? 1 : undefined} d={`M${me.x} ${me.y}L${a.x} ${a.y}`} stroke={r.store.id === chosen ? '#FFBE3D' : '#FDF8EA'} strokeOpacity={r.store.id === chosen ? 1 : 0.35} strokeWidth={r.store.id === chosen ? 5 : 1.5} strokeDasharray={r.store.id === chosen ? undefined : '3 7'} />
        })}
        <circle cx={me.x} cy={me.y} r="10" fill="#FF6A4D" stroke="#FDF8EA" strokeWidth="4" />
      </svg>
      {rows.map((r, i) => {
        const at = placeOf(r.store)
        if (!at) return null
        const a = xy(at)
        return (
          <button key={r.store.id} className={`pin shop ${r.store.id === chosen ? 'on' : ''}`} style={{ left: `${(a.x / 600) * 100}%`, top: `${(a.y / 480) * 100}%` }} onClick={() => onChoose(r.store.id)} aria-pressed={r.store.id === chosen} aria-label={`${i + 1}, ${p(r.store.name)}`}>
            <span>{i + 1}</span>
          </button>
        )
      })}
      <p className="sketch-note small">{t('shops.schematic')}</p>
    </div>
  )
}
