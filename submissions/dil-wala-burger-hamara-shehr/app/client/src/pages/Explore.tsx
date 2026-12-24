import { ArrowUpRight, ChevronRight, Flame, Layers, List, LocateFixed, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cityByKey } from '../../../shared/cities.ts';
import { BAND_LABEL, CLOSED, GROUP_LABEL, PRIORITY_LABEL, RESOLVED, distanceM, type Priority, type StatusGroup } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import CivicMap, { type MapMode, type Spot } from '../components/CivicMap.tsx';
import { ComplaintTable, listQuery } from '../components/ComplaintTable.tsx';
import { HeatLegend, StatusLegend } from '../components/HeatLegend.tsx';
import { PeriodPick, PlacePick, ResetFilters, SearchBox, StatusPicks, useFilters } from '../components/ListFilters.tsx';
import { Button, DemoTag, Empty, ErrorState, LinkButton, Notice, PriorityBadge, Segmented, Skeleton, StatusBadge, cx, useMedia } from '../components/ui.tsx';
import { qs, useApi, type Analytics, type MapItem } from '../lib/api.ts';
import { bandCond, textOf, type Cond } from '../lib/conditions.ts';
import { GEO_ERROR, useGeolocation } from '../lib/geo.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { PERIODS, useSavedCity } from '../lib/place.ts';
import { useSession } from '../lib/session.tsx';

const FILTERS = ['category', 'group', 'priority', 'areaId', 'period', 'from', 'to', 'q'];
type View = MapMode | 'list';
const open = (c: MapItem) => !CLOSED.includes(c.status);
const urgent = (c: MapItem) => open(c) && ['CRITICAL', 'HIGH'].includes(c.priority.level);
const round = (n: number) => Math.round(n * 10) / 10;

const CloseButton = ({ onClose }: { onClose: () => void }) => {
  const { t } = useI18n();
  return <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute end-2 top-2 z-10 grid size-8 place-items-center rounded-full bg-canvas text-fg neu-sm active:neu-in-sm"><X size={16} /></button>;
};

/** The marker card. It uses the record already on the map, so it appears at once. */
function ReportCard({ c, onClose }: { c: MapItem; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <aside aria-label={t('Report details')} className="anim-pop tile min-h-0 overflow-hidden shadow-float!">
      <CloseButton onClose={onClose} />
      {c.photo && <img src={c.photo} alt="" className="h-28 w-full shrink-0 object-cover max-lg:h-20 [@media(max-height:850px)]:h-20" />}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-width:thin]">
        <p className="flex flex-wrap items-center gap-2.5 pe-9 text-[0.8125rem]"><span dir="ltr" className="tnum font-semibold">{c.ref}</span>{c.isDemo && <DemoTag />}</p>
        <h2 dir="auto" className="feature mt-1">{c.title}</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5"><StatusBadge status={c.status} /><PriorityBadge level={c.priority.level} score={c.priority.score} /></div>
        {c.excerpt && <p dir="auto" className="mt-3 text-sm text-fg/85">{c.excerpt}</p>}
        <dl className="mt-3 divide-y divide-line border-y border-line text-[0.8125rem] [&>div]:grid [&>div]:grid-cols-[6rem_1fr] [&>div]:gap-3 [&>div]:py-1.5 [&_dd]:font-medium [&_dt]:text-muted">
          <div><dt>{t('Category')}</dt><dd className="flex items-center gap-1.5"><CategoryIcon k={c.category.key} size={16} />{f.name(c.category)}</dd></div>
          <div><dt>{t('Location')}</dt><dd dir="auto">{c.address || `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`}</dd></div>
          <div><dt>{t('Submitted')}</dt><dd>{f.date(c.createdAt)}</dd></div>
          <div><dt>{t('Verification')}</dt><dd>{c.communityVerified ? t('Community verified') : t('{n} of 3 confirmations', { n: c.confirmations })}</dd></div>
        </dl>
      </div>
      <div className="border-t border-line px-4 py-3"><LinkButton to={`/complaints/${c.ref}`} className="w-full">{t('Open full report')}</LinkButton></div>
    </aside>
  );
}

/** What is inside the circle someone selected on the heatmap, or inside a whole neighbourhood. */
function SpotCard({ spot, items, onClose, onPick }: { spot: Spot & { name?: string }; items: MapItem[]; onClose: () => void; onPick: (ref: string) => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const { meta } = useSession();
  const inside = items.filter((c) => distanceM(spot.lat, spot.lng, c.lat, c.lng) <= spot.radiusM);
  // The score belongs to the mapped neighbourhood around the chosen point, whatever the filters say.
  const area = [...(meta?.areas ?? [])].map((a) => ({ a, d: distanceM(spot.lat, spot.lng, a.lat, a.lng) })).filter((x) => x.d <= x.a.radiusM).sort((x, y) => x.d - y.d)[0]?.a;
  const score = useApi<Analytics>(area ? `/analytics${qs({ areaId: area.id })}` : null).data?.areas[0]?.health;
  const byCat = new Map<string, { c: MapItem['category']; n: number }>();
  for (const c of inside) byCat.set(c.category.key, { c: c.category, n: (byCat.get(c.category.key)?.n ?? 0) + 1 });
  const common = [...byCat.values()].sort((a, b) => b.n - a.n)[0];
  const top = inside.filter(open).sort((a, b) => Number(b.priority.override) - Number(a.priority.override) || b.priority.score - a.priority.score).slice(0, 3);
  const days = inside.flatMap((c) => c.repairDays ?? []);
  const km = spot.radiusM >= 1000 ? t('{n} km', { n: (spot.radiusM / 1000).toFixed(1) }) : t('{n} m', { n: Math.round(spot.radiusM / 10) * 10 });
  const rows: [string, ReactNode, Cond?][] = [
    [t('Pending verification'), inside.filter((c) => c.status === 'PENDING').length, 'wait'], [t('Unresolved'), inside.filter(open).length, 'active'], [t('Resolved'), inside.filter((c) => RESOLVED.includes(c.status)).length, 'good'],
    [t('High priority, open'), inside.filter(urgent).length, 'high'], [t('Average repair time'), days.length ? t('{n} days', { n: round(days.reduce((a, b) => a + b, 0) / days.length) }) : '—'],
  ];
  return (
    <aside aria-label={t('Selected area')} className="anim-pop tile min-h-0 shadow-float!">
      <CloseButton onClose={onClose} />
      <div className="min-h-0 overflow-y-auto p-4 [scrollbar-width:thin]">
        <h2 className="feature pe-9">{spot.name ?? (area ? t('Around {area}', { area: f.name(area) }) : t('Selected area'))}</h2>
        <p className="mt-0.5 text-[0.8125rem] text-muted">{t('Within {r} of the point you chose', { r: km })}</p>
        {!inside.length ? <p className="mt-3 text-sm text-muted">{t('No reports here with the current filters.')}</p> : (
          <>
            <p className="mt-3 flex items-baseline gap-2"><span className="figure-lg">{inside.length}</span><span className="text-sm font-semibold">{t('Reports')}</span></p>
            <dl className="mt-3 divide-y divide-line border-y border-line text-[0.8125rem]">{rows.map(([l, v, c]) => <div key={l} className="flex justify-between gap-4 py-1.5"><dt className="text-muted">{l}</dt><dd className={cx('tabular font-semibold', c && v !== 0 && textOf[c])}>{v}</dd></div>)}
              {common && <div className="flex justify-between gap-4 py-1.5"><dt className="shrink-0 text-muted">{t('Most common')}</dt><dd className="flex items-center gap-1.5 text-end font-semibold"><CategoryIcon k={common.c.key} size={16} className="shrink-0" />{f.name(common.c)} ({common.n})</dd></div>}
              {area && <div className="flex justify-between gap-4 py-1.5"><dt className="shrink-0 text-muted">{t('Civic Health')}, {f.name(area)}</dt><dd className="text-end font-semibold">{!score ? '…' : score.state === 'OK' ? <span className={textOf[bandCond[score.band]]}>{score.score} · {t(BAND_LABEL[score.band])}</span> : t('Insufficient Data')}</dd></div>}
            </dl>
            {top.length > 0 && (
              <>
                <h3 className="mt-3.5 text-[0.8125rem]">{t('Most urgent here')}</h3>
                <ul className="-mx-4 mt-1.5 divide-y divide-line border-t border-line">{top.map((c) => <li key={c.ref}><button type="button" onClick={() => onPick(c.ref)} className="flex w-full items-center gap-3 px-4 py-2 text-start transition-colors hover:bg-hover"><span className="min-w-0 flex-1"><span dir="auto" className="line-clamp-2 text-sm leading-snug font-semibold">{c.title}</span><span dir="ltr" className="tnum text-xs text-muted">{c.ref}</span></span><PriorityBadge level={c.priority.level} /></button></li>)}</ul>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <label className="flex min-h-8 items-center gap-2.5 text-[0.8125rem] font-medium"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="check" />{children}</label>;
}

export default function Explore() {
  const { t } = useI18n();
  const f = useFormat();
  const { user, meta } = useSession();
  const { get, patch } = useFilters();
  const { city: saved, save } = useSavedCity();
  const wide = useMedia('(min-width: 1024px)');
  const [more, setMore] = useState(false);
  const [rings, setRings] = useState(false);
  const [weigh, setWeigh] = useState(false);
  const [spot, setSpot] = useState<(Spot & { name?: string }) | null>(null);
  const view: View = (['heat', 'both', 'pins', 'list'] as const).find((v) => v === get('view')) ?? 'both';
  const selected = get('id') || null;

  // Without a choice in the address bar, open the person's own city. A shared report or search looks everywhere.
  const city = get('city') === 'all' ? '' : get('city') || (get('id') || get('q') || get('areaId') ? '' : (saved ?? ''));
  const read = useCallback((k: string) => (k === 'city' ? city : ['sort', 'dir', 'page'].includes(k) ? '' : get(k)), [city, get]);
  const query = listQuery(read, { page: '' });
  const q = useApi<{ items: MapItem[] }>(`/complaints/map${query}`, 30_000);
  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const { geo, locate } = useGeolocation(false);
  const here = useMemo(() => (geo.state === 'ok' ? geo : null), [geo]);
  const extra = ['category', 'group', 'priority', 'period'].filter((k) => get(k)).length;
  const demo = items.filter((i) => i.isDemo).length;
  const chosen = items.find((i) => i.ref === selected);
  const place = cityByKey(city);
  useEffect(() => setSpot(null), [query]);

  // Opening or closing a report never changes which reports are on the map, so the city is kept in the address.
  const openRef = (id: string) => patch({ id, city: city || 'all' });
  const pick = (ref: string) => { setSpot(null); openRef(ref); };
  const choosePlace = (c: Record<string, string>) => patch('city' in c ? { ...c, city: c.city || 'all', id: '' } : c);
  const areas = useMemo(() => (meta?.areas ?? []).filter((a) => a.city && (!city || a.city === city)).map((a) => ({ ...a, name: f.name(a) })), [meta, city, f]);
  const busiest = useMemo(() => {
    const m = new Map<number, { n: number; open: number }>();
    for (const c of items) if (c.area) { const x = m.get(c.area.id) ?? { n: 0, open: 0 }; m.set(c.area.id, { n: x.n + 1, open: x.open + Number(open(c)) }); }
    return [...m].flatMap(([id, x]) => { const a = meta?.areas.find((y) => y.id === id); return a ? [{ a, ...x }] : []; }).sort((x, y) => y.open - x.open || y.n - x.n).slice(0, 6);
  }, [items, meta]);
  const worst = Math.max(1, ...busiest.map((b) => b.open));
  const card = chosen && view !== 'list' ? <ReportCard key={chosen.ref} c={chosen} onClose={() => openRef('')} /> : spot && view !== 'list' ? <SpotCard key={`${spot.lat}${spot.lng}`} spot={spot} items={items} onClose={() => setSpot(null)} onPick={pick} /> : null;

  const cat = meta?.categories.find((c) => c.key === get('category'));
  const active = [
    get('areaId') && f.name(meta?.areas.find((a) => String(a.id) === get('areaId'))), cat && f.name(cat), get('group') && t(GROUP_LABEL[get('group') as StatusGroup] ?? ''), get('priority') && t(PRIORITY_LABEL[get('priority') as Priority] ?? ''),
    get('period') && t(PERIODS.find(([v]) => v === get('period'))?.[1] ?? ''), get('q') && `“${get('q')}”`,
  ].filter(Boolean) as string[];

  const figures: [string, number, Cond?][] = [[t('Total'), items.length], [t('Active'), items.filter(open).length, 'active'], [t('Resolved'), items.filter((c) => RESOLVED.includes(c.status)).length, 'good'], [t('High priority, open'), items.filter(urgent).length, 'high']];
  const modes = <Segmented<View> label={t('View')} value={view} onChange={(v) => patch({ view: v === 'both' ? '' : v })} items={[{ key: 'heat', label: t('Density'), icon: Flame }, { key: 'pins', label: t('Reports'), icon: MapPin }, { key: 'both', label: t('Combined'), icon: Layers }, { key: 'list', label: t('List'), icon: List }]} className="bg-canvas shadow-float max-lg:w-full max-lg:shadow-none max-lg:[&>button]:flex-1 max-sm:[&>button]:px-1.5 max-sm:[&_svg]:hidden" />;
  const summary = (
    <section aria-label={t('Summary')}>
      <h2 className="feature">{place ? f.name(place) : t('All cities')}</h2>
      <p className="settle mt-0.5 text-[0.8125rem] text-muted" aria-live="polite" data-busy={q.loading}>{q.data ? t('{n} reports shown', { n: items.length }) : t('Loading')}{demo > 0 && ` · ${t('{n} are fictional demonstration records', { n: demo })}`}</p>
      <dl className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded-[14px] bg-line neu-sm lg:grid-cols-2">{figures.map(([l, n, c]) => <div key={l} className="flex flex-col-reverse justify-end bg-canvas px-3 py-2"><dd className={cx('figure-sm', c && n > 0 && textOf[c])}>{n}</dd><dt className="mb-1 text-xs leading-tight text-muted">{l}</dt></div>)}</dl>
    </section>
  );
  const filters = (
    <section aria-label={t('Filters')} className="grid gap-2 [&_select]:w-full">
      <PlacePick get={read} patch={choosePlace} onCity={save} />
      <SearchBox value={get('q')} onChange={(v) => patch({ q: v })} label={t('Search by place, words or ID')} />
      <StatusPicks get={get} patch={patch} /><PeriodPick get={get} patch={patch} />
      <div className="flex min-h-9 items-center justify-between gap-3 text-xs"><p className="text-muted">{active.length ? `${t('Filtered by')}: ${active.join(t(', '))}` : t('No filters are on')}</p><ResetFilters on={FILTERS.some((k) => get(k))} onClick={() => patch(Object.fromEntries(FILTERS.map((k) => [k, ''])))} /></div>
    </section>
  );
  const layers = view !== 'list' && (
    <section aria-label={t('Layers')} className="border-t border-line pt-3">
      <Check on={rings} onChange={setRings}>{t('Show neighbourhood boundaries')}</Check>
      {view !== 'pins' && <Check on={weigh} onChange={setWeigh}>{t('Weigh by urgency')}</Check>}
    </section>
  );
  const legend = view !== 'list' && (
    <section className="grid gap-4 border-t border-line pt-4" aria-label={t('Legend')}>
      {view !== 'pins' && <HeatLegend urgent={weigh} />}
      {view !== 'heat' && <div><p className="mb-2 text-[0.8125rem] font-semibold">{t('Colour of each report')}</p><StatusLegend /></div>}
    </section>
  );
  const ranking = busiest.length > 0 && view !== 'list' && (
    <section className="border-t border-line pt-4">
      <h2 className="text-[0.8125rem] font-semibold">{t('Most unresolved reports')}</h2>
      <ul className="-mx-2 mt-1">
        {busiest.map(({ a, open: n }) => (
          <li key={a.id}>
            <button type="button" onClick={() => { openRef(''); setSpot({ lat: a.lat, lng: a.lng, radiusM: a.radiusM, name: f.name(a) }); }} className="w-full rounded-[10px] px-2 py-1.5 text-start transition-colors hover:bg-hover">
              <span className="flex items-center justify-between gap-3 text-[0.8125rem]"><span className="font-medium">{f.name(a)}</span><span className="tabular flex items-center gap-1 font-semibold">{n}<ChevronRight size={15} className="rtl:rotate-180" aria-hidden /></span></span>
              <span className="mt-1 block h-1.5 rounded-full bg-fg/12"><span className="block h-full rounded-full bg-active transition-[width] duration-500" style={{ width: `${(n / worst) * 100}%` }} /></span>
            </button>
          </li>
        ))}
      </ul>
      {place && <Link to={`/cities/${place.key}`} className="link mt-3 inline-flex items-center gap-1 text-sm">{t('Open the {city} page', { city: f.name(place) })}<ArrowUpRight size={15} className="rtl:-scale-x-100" aria-hidden /></Link>}
    </section>
  );

  const map = (
    <div className="flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] on-page">
    <div className="relative isolate min-h-0 flex-1 overflow-hidden">
      <CivicMap items={items} mode={view as MapMode} urgent={weigh} areas={rings ? areas : undefined} selected={selected} onSelect={pick} onSpot={(s) => { openRef(''); setSpot(s); }} spot={spot} here={here} focus={place ? { lat: place.lat, lng: place.lng, zoom: 12 } : { lat: 30.4, lng: 69.6, zoom: innerWidth > 1000 ? 6 : 5 }} fitKey={`${city}|${get('areaId')}`} className="size-full" label={t('Map of reports')} />
      <div className="absolute start-3 top-3 z-[500] flex flex-wrap items-center gap-2 lg:start-4 lg:top-4">
        {wide && modes}
        <button type="button" onClick={locate} className="inline-flex min-h-9.5 items-center gap-1.5 rounded-[14px] bg-canvas px-3.5 text-[0.8125rem] font-semibold text-fg shadow-float transition-colors hover:bg-hover"><LocateFixed size={15} aria-hidden />{geo.state === 'locating' ? t('Finding you…') : t('My location')}</button>
      </div>
      {geo.state === 'error' && <div className="absolute start-3 top-16 z-[500] w-[min(24rem,calc(100%-1.5rem))] rounded-[14px] bg-canvas shadow-float lg:start-4 lg:top-18"><Notice tone="warn">{t(GEO_ERROR[geo.reason])}</Notice></div>}
      {!q.data && <div role="status" className="absolute inset-0 z-[450] grid place-content-center bg-canvas/75"><Skeleton className="h-2 w-40" /><span className="mt-3 text-center text-sm">{t('Loading reports…')}</span></div>}
      {q.data && !items.length && <div className="absolute inset-x-3 top-1/4 z-[450] mx-auto w-fit rounded-[20px] bg-canvas shadow-float">{extra || get('q') || get('areaId') ? <Empty icon={Search} title={t('No reports match')}>{t('Try fewer filters or a different search.')}</Empty> : <Empty icon={MapPin} title={t('No reports yet')} action={<LinkButton to="/report" size="sm">{t('Report an Issue')}</LinkButton>}>{t('Be the first to report a problem in your city.')}</Empty>}</div>}
      {/* The details open over the map, beside the place they describe. */}
      {card && <div className={cx('absolute z-[600] flex flex-col', wide ? 'end-3 top-3 max-h-[calc(100%-6.5rem)] w-[20rem]' : 'inset-x-2 bottom-2 max-h-[80%]')}>{card}</div>}
    </div>
    {/* The key sits under the map, never over a city. */}
    {wide && (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] items-start gap-x-8 gap-y-3 border-t border-line bg-surface px-4 py-3" aria-label={t('Legend')} role="group">
        {view !== 'pins' && <HeatLegend brief urgent={weigh} />}
        {view !== 'heat' && <div><p className="mb-2 text-[0.8125rem] font-semibold">{t('Colour of each report')}</p><StatusLegend /></div>}
        {view !== 'pins' && <p className="text-xs text-muted">{t('Select any place on the heatmap to see what is reported there.')}{view === 'heat' && ` ${t('Contour lines mark each step of the scale.')}`}</p>}
      </div>
    )}
    </div>
  );
  const body = q.error && !q.data ? <ErrorState error={q.error} retry={q.reload} /> : view === 'list' ? (
    <section className="panel h-full overflow-y-auto">{wide && <div className="flex items-center justify-between gap-4 p-4">{modes}</div>}<ComplaintTable path="/complaints" get={(k) => (k === 'city' ? city : get(k))} patch={patch} /></section>
  ) : map;

  if (wide)
    return (
      <div className={cx('grid grid-cols-[17.5rem_minmax(0,1fr)] gap-5 p-4 xl:grid-cols-[19rem_minmax(0,1fr)]', user ? 'h-[calc(100svh-3.5rem)] min-h-[38rem]' : 'h-[calc(100svh-4rem)] min-h-[38rem]')}>
        <aside aria-label={t('Map controls')} className="tile gap-4 overflow-y-auto p-4 [scrollbar-color:#3b4f50_transparent] [scrollbar-width:thin]">
          <h1 className="sr-only">{t('Civic Grid')}</h1>
          {summary}{filters}{layers}{ranking}
        </aside>
        {body}
      </div>
    );
  return (
    <div className="grid gap-2.5 px-3.5 pt-4 pb-4 sm:px-5">
      <h1 className="headline">{t('Civic Grid')}</h1>
      {modes}
      <div className="flex flex-wrap gap-2 [&>label]:grow"><PlacePick get={read} patch={choosePlace} onCity={save} /></div>
      <div className="flex gap-2 [&>:first-child]:min-w-0 [&>:first-child]:flex-1"><SearchBox value={get('q')} onChange={(v) => patch({ q: v })} label={t('Search by place, words or ID')} /><Button variant="secondary" size="sm" className="min-h-10!" icon={SlidersHorizontal} aria-expanded={more} onClick={() => setMore(!more)}>{t('Filters')}{extra > 0 && <span className="tabular grid size-5 place-items-center rounded-[10px] bg-mark text-xs text-on-mark">{extra}</span>}</Button></div>
      {more && <div className="anim-fade grid gap-2 sm:grid-cols-2"><StatusPicks get={get} patch={patch} /><PeriodPick get={get} patch={patch} /><div className="sm:col-span-2"><ResetFilters on={FILTERS.some((k) => get(k))} onClick={() => patch(Object.fromEntries(FILTERS.map((k) => [k, ''])))} /></div></div>}
      <div className={view === 'list' ? '' : 'h-[max(26rem,64svh)]'}>{body}</div>
      <div className="grid gap-5 rounded-[20px] on-page bg-surface p-4 sm:p-5 md:grid-cols-2"><div className="grid content-start gap-4">{summary}{ranking}</div><div className="grid content-start gap-4">{layers}{legend}</div></div>
    </div>
  );
}
