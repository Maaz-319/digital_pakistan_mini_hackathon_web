import { CalendarDays, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CITIES } from '../../../shared/cities.ts';
import { GROUP_LABEL, PRIORITIES, PRIORITY_LABEL, type StatusGroup } from '../../../shared/rules.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { PERIODS, dayKey, periodRange } from '../lib/place.ts';
import { useSession } from '../lib/session.tsx';
import { cx } from './ui.tsx';

/** Filters live in the address bar, so a filtered page can be shared and the back button works. */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const patch = useCallback((changes: Record<string, string>) => setParams((p) => {
    const n = new URLSearchParams(p);
    for (const [k, v] of Object.entries(changes)) if (v) n.set(k, v); else n.delete(k);
    if (!('page' in changes)) n.delete('page');
    return n;
  }, { replace: true }), [setParams]);
  const set = useCallback((k: string, v: string) => patch({ [k]: v }), [patch]);
  return { get, set, patch };
}

/** A search box that waits until typing stops before it searches, and follows changes made elsewhere. */
export function SearchBox({ value, onChange, label, className }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  useEffect(() => {
    if (value !== sent.current) { sent.current = value; setText(value); }
  }, [value]);
  const send = useRef(onChange);
  send.current = onChange;
  useEffect(() => {
    if (text.trim() === sent.current) return;
    const h = setTimeout(() => { sent.current = text.trim(); send.current(sent.current); }, 300);
    return () => clearTimeout(h);
  }, [text]);
  return (
    <label className={cx('relative block min-w-44 flex-1', className)}>
      <span className="sr-only">{label}</span>
      <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" className="field min-h-10! py-1.5! ps-9! text-sm!" placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}
export function Pick({ label, value, onChange, options, all, icon: I, className }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; all?: string; icon?: typeof MapPin; className?: string }) {
  const { t } = useI18n();
  return (
    <label className={cx('relative block', className)}>
      <span className="sr-only">{label}</span>
      {I && <I size={16} className={`pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 ${value ? 'text-cornsilk' : 'text-accent'}`} aria-hidden />}
      <select className={cx('field min-h-10! min-w-34 max-w-full py-1.5! text-sm! font-medium', I && 'ps-9!', value && 'on-pine on-page-sm bg-pine!')} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all ?? t('All')}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
type F = Pick<ReturnType<typeof useFilters>, 'get' | 'patch'>;

/** Preset periods, with two date boxes when someone wants exact days. */
export function PeriodPick({ get, patch }: F) {
  const { t } = useI18n();
  const p = get('period');
  const today = dayKey();
  const date = (k: 'from' | 'to', label: string) => (
    <label className="flex items-center gap-1.5 text-sm text-muted">{label}<input type="date" dir="ltr" max={today} min={k === 'to' ? get('from') || undefined : undefined} value={get(k)} onChange={(e) => patch({ [k]: e.target.value })} className="field min-h-10! w-auto! py-1.5! text-sm text-fg" /></label>
  );
  return (
    <>
      <Pick label={t('Period')} icon={CalendarDays} value={p} onChange={(v) => patch(v === 'custom' ? { period: v, from: periodRange(get).from || dayKey(Date.now() - 29 * 86_400_000), to: today } : { period: v, from: '', to: '' })} all={t('All time')} options={PERIODS.slice(1).map(([v, l]) => [v, t(l)])} />
      {p === 'custom' && <span className="anim-fade flex flex-wrap items-center gap-2.5">{date('from', t('From'))}{date('to', t('To'))}</span>}
    </>
  );
}
/** A city, then a neighbourhood inside it. */
export function PlacePick({ get, patch, onCity }: F & { onCity?: (key: string) => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const { meta } = useSession();
  const city = get('city');
  const areas = (meta?.areas ?? []).filter((a) => a.city === city);
  return (
    <>
      <Pick label={t('City')} icon={MapPin} all={t('All cities')} value={city} onChange={(v) => { patch({ city: v, areaId: '' }); onCity?.(v || 'all'); }} options={CITIES.map((c) => [c.key, f.name(c)])} />
      {city && areas.length > 0 && <Pick label={t('Area')} all={t('All areas')} value={get('areaId')} onChange={(v) => patch({ areaId: v })} options={areas.map((a) => [String(a.id), f.name(a)])} />}
    </>
  );
}
export function StatusPicks({ get, patch, skip = [] }: F & { skip?: string[] }) {
  const { t } = useI18n();
  const f = useFormat();
  const { meta } = useSession();
  return (
    <>
      {!skip.includes('category') && <Pick label={t('Category')} all={t('Any category')} value={get('category')} onChange={(v) => patch({ category: v })} options={(meta?.categories ?? []).map((c) => [c.key, f.name(c)])} />}
      {!skip.includes('group') && <Pick label={t('Status')} all={t('Any status')} value={get('group')} onChange={(v) => patch({ group: v })} options={(Object.keys(GROUP_LABEL) as StatusGroup[]).map((g) => [g, t(GROUP_LABEL[g])])} />}
      {!skip.includes('priority') && <Pick label={t('Priority')} all={t('Any priority')} value={get('priority')} onChange={(v) => patch({ priority: v })} options={PRIORITIES.map((x) => [x, t(PRIORITY_LABEL[x])])} />}
    </>
  );
}
/** On phones the extra filters stay behind one button, which says how many are on. */
export function MoreFilters({ on, children }: { on: number; children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-10 items-center gap-2 rounded-[10px] px-3.5 text-sm font-semibold neu-sm active:neu-in-sm sm:hidden"><SlidersHorizontal size={16} aria-hidden />{t('Filters')}{on > 0 && <span className="tnum grid size-5 place-items-center rounded-[10px] bg-mark text-xs text-on-mark">{on}</span>}</button>
      <div className={cx('flex-wrap gap-2.5 max-sm:w-full sm:contents', open ? 'flex anim-fade' : 'hidden', '[&>label]:max-sm:grow')}>{children}</div>
    </>
  );
}
export function ResetFilters({ on, onClick }: { on: boolean; onClick: () => void }) {
  const { t } = useI18n();
  if (!on) return null;
  return <button type="button" onClick={onClick} className="anim-fade inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 text-sm font-semibold text-muted hover:text-fg hover:neu-sm"><RotateCcw size={15} aria-hidden />{t('Reset filters')}</button>;
}
