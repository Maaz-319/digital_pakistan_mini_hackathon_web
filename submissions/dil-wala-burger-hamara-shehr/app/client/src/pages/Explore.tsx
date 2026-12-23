import { List, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GROUP_LABEL, PRIORITIES, PRIORITY_LABEL, STATUS_GROUPS, type StatusGroup } from '../../../shared/rules.ts';
import CivicMap, { PIN, pinStyle } from '../components/CivicMap.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { Async, Button, DemoTag, Empty, ErrorState, LinkButton, LoadingRows, Notice, PriorityBadge, Skeleton, StatusBadge, btn, cx } from '../components/ui.tsx';
import { qs, useApi, type Detail, type MapItem } from '../lib/api.ts';
import { GEO_ERROR, useGeolocation } from '../lib/geo.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';

function Panel({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const q = useApi<Detail>(`/complaints/${id}`);
  return (
    <aside aria-label={t('Report details')} className="anim-pop absolute inset-x-3 bottom-3 z-[1000] max-h-[62%] overflow-y-auto rounded-2xl border border-line-strong bg-surface shadow-float md:inset-x-auto md:start-auto md:end-4 md:top-4 md:bottom-auto md:max-h-[calc(100%-2rem)] md:w-[23rem]">
      <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute end-3 top-3 z-10 grid size-9 place-items-center rounded-lg bg-white/90 shadow-sm hover:bg-white"><X size={18} /></button>
      <Async q={q} loading={<div className="grid gap-3 p-4"><Skeleton className="h-40" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>}>
        {(c) => (
          <>
            {c.photo && <img src={c.photo} alt="" className="h-40 w-full object-cover max-md:h-28" />}
            <div className="p-4">
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted"><span dir="ltr" className="tnum font-semibold text-ink">{c.ref}</span>{c.isDemo && <DemoTag />}</p>
              <h2 dir="auto" className="mt-1.5 text-lg">{c.title}</h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2"><StatusBadge status={c.status} /><PriorityBadge level={c.priority.level} score={c.priority.score} /></div>
              <p dir="auto" className="mt-3 line-clamp-3 text-ink/80">{c.description}</p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-line pt-4 text-sm [&_dt]:text-muted">
                <dt>{t('Category')}</dt><dd className="flex items-center gap-1.5"><CategoryIcon k={c.category.key} size={16} />{f.name(c.category)}</dd>
                <dt>{t('Location')}</dt><dd dir="auto">{c.address || `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`}</dd>
                <dt>{t('Submitted')}</dt><dd>{f.date(c.createdAt)}</dd>
                <dt>{t('Verification')}</dt><dd>{c.communityVerified ? t('Community verified') : t('{n} of 3 confirmations', { n: c.confirmations })}</dd>
              </dl>
              <LinkButton to={`/complaints/${c.ref}`} className="mt-4 w-full">{c.viewer.canVerify ? t('Open and confirm') : t('Open full report')}</LinkButton>
            </div>
          </>
        )}
      </Async>
    </aside>
  );
}

function Legend() {
  const { t } = useI18n();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {(Object.keys(STATUS_GROUPS) as StatusGroup[]).map((g) => <li key={g} className="flex items-center gap-1.5"><span className="size-3 rounded-full border-[1.5px]" style={{ background: PIN[g].fill, borderColor: g === 'pending' ? PIN[g].stroke : PIN[g].fill }} aria-hidden />{t(GROUP_LABEL[g])}</li>)}
      <li className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: PIN.hazard.fill }} aria-hidden />{t('Safety hazard')}</li>
    </ul>
  );
}

const FILTERS = ['category', 'group', 'priority', 'areaId'];

export default function Explore() {
  const { t } = useI18n();
  const f = useFormat();
  const { meta, user } = useSession();
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const [text, setText] = useState(get('q'));
  const [filters, setFilters] = useState(false);
  const view = get('view') === 'list' ? 'list' : 'map';
  const selected = get('id') || null;
  // The delayed search must write to the latest address-bar state. Otherwise choosing a report right after typing is undone.
  const search = useRef(() => {});
  search.current = () => { if (text.trim() !== get('q')) set('q', text.trim()); };
  useEffect(() => {
    const h = setTimeout(() => search.current(), 300);
    return () => clearTimeout(h);
  }, [text]);
  const query = qs({ q: get('q'), category: get('category'), group: get('group'), priority: get('priority'), areaId: get('areaId') });
  const q = useApi<{ items: MapItem[] }>(`/complaints/map${query}`);
  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const { geo, locate } = useGeolocation(false);
  const here = useMemo(() => (geo.state === 'ok' ? geo : null), [geo]);
  const active = FILTERS.filter((k) => get(k)).length;
  const demo = items.filter((i) => i.isDemo).length;

  const select = (k: string, label: string, options: [string, string][]) => (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      <select className="field min-h-10! py-1.5! text-sm" value={get(k)} onChange={(e) => set(k, e.target.value)}>
        <option value="">{t('All')}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const height = user ? 'h-[calc(100svh-7.5rem)] md:h-[calc(100svh-4rem)]' : 'h-[calc(100svh-6rem)]';
  return (
    <div className={cx('flex min-h-[34rem] flex-col', height)}>
      <div className="z-10 border-b border-line bg-surface px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="me-auto text-xl">{t('Civic Grid')}</h1>
          <label className="relative order-last w-full sm:order-none sm:w-72">
            <span className="sr-only">{t('Search reports')}</span>
            <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" className="field min-h-10! py-1.5! ps-9!" placeholder={t('Search by place, words or ID')} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <Button variant="secondary" size="sm" icon={SlidersHorizontal} aria-expanded={filters} onClick={() => setFilters(!filters)}>{t('Filters')}{active > 0 && <span className="tnum grid size-5 place-items-center rounded-full bg-emerald text-xs text-white">{active}</span>}</Button>
          <div role="group" aria-label={t('View')} className="flex rounded-[var(--radius-control)] border border-line-strong p-0.5">
            {([['map', MapIcon, 'Map'], ['list', List, 'List']] as const).map(([k, I, l]) => (
              <button key={k} type="button" aria-pressed={view === k} onClick={() => set('view', k === 'map' ? '' : k)} className={cx('flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold', view === k ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><I size={16} aria-hidden />{t(l)}</button>
            ))}
          </div>
        </div>
        {filters && (
          <div className="anim-fade mt-3 grid grid-cols-2 gap-3 md:grid-cols-[repeat(4,1fr)_auto] md:items-end">
            {select('category', t('Category'), (meta?.categories ?? []).map((c) => [c.key, f.name(c)]))}
            {select('group', t('Status'), (Object.keys(STATUS_GROUPS) as StatusGroup[]).map((g) => [g, t(GROUP_LABEL[g])]))}
            {select('priority', t('Priority'), PRIORITIES.map((p) => [p, t(PRIORITY_LABEL[p])]))}
            {select('areaId', t('Area'), (meta?.areas ?? []).map((a) => [String(a.id), f.name(a)]))}
            <Button variant="ghost" size="sm" disabled={!active} onClick={() => setParams((p) => { const n = new URLSearchParams(p); FILTERS.forEach((k) => n.delete(k)); return n; }, { replace: true })}>{t('Clear')}</Button>
          </div>
        )}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="text-sm text-muted" aria-live="polite">{q.data ? t('{n} reports shown', { n: items.length }) : t('Loading')}{demo > 0 && ` · ${t('{n} are fictional demonstration records', { n: demo })}`}</p>
          <Legend />
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {q.error && <div className="absolute inset-x-0 top-0 z-[1000]"><ErrorState error={q.error} retry={q.reload} /></div>}
        {view === 'map' ? (
          <>
            <CivicMap items={items} selected={selected} onSelect={(r) => set('id', r)} here={here} fitKey={query} className="size-full" label={t('Map of reports')} />
            <button type="button" onClick={locate} className={cx(btn('secondary', 'sm'), 'absolute start-3 top-3 z-[900] shadow-panel')}><LocateFixed size={16} aria-hidden />{geo.state === 'locating' ? t('Finding you…') : t('My location')}</button>
            {geo.state === 'error' && <div className="absolute start-3 top-15 z-[900] w-[min(22rem,calc(100%-1.5rem))] rounded-xl bg-surface shadow-float"><Notice tone="warn">{t(GEO_ERROR[geo.reason])}</Notice></div>}
            {q.data && !items.length && <div className="absolute inset-x-0 top-1/3 z-[900] mx-auto w-fit rounded-2xl bg-surface shadow-float"><Empty icon={Search} title={t('No reports match')}>{t('Try fewer filters or a different search.')}</Empty></div>}
            {selected && <Panel key={selected} id={selected} onClose={() => set('id', '')} />}
          </>
        ) : (
          <div className="h-full overflow-y-auto px-4 py-5 md:px-6">
            {!q.data ? <LoadingRows /> : !items.length ? <Empty icon={Search} title={t('No reports match')}>{t('Try fewer filters or a different search.')}</Empty> : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">
                {items.map((c) => (
                  <li key={c.ref} className="panel overflow-hidden transition-shadow hover:shadow-panel">
                    <a href={`/complaints/${c.ref}`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setParams((p) => { const n = new URLSearchParams(p); n.delete('view'); n.set('id', c.ref); return n; }); }} className="flex h-full gap-4 p-3.5">
                      {c.photo && <img src={c.photo} alt="" loading="lazy" className="size-24 shrink-0 rounded-lg object-cover" />}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm text-muted"><span className="size-2.5 rounded-full border" style={{ background: pinStyle(c).fill, borderColor: pinStyle(c).icon === '#171C19' ? '#3D4741' : pinStyle(c).fill }} aria-hidden /><span dir="ltr" className="tnum">{c.ref}</span> · {f.ago(c.createdAt)}</span>
                        <span dir="auto" className="mt-0.5 line-clamp-2 leading-snug font-semibold">{c.title}</span>
                        <span className="mt-0.5 block truncate text-sm text-muted">{f.name(c.category)}{c.area && ` · ${f.name(c.area)}`}</span>
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"><StatusBadge status={c.status} /><PriorityBadge level={c.priority.level} /></span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
