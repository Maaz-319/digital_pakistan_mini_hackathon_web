import { Table2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CITIES } from '../../../shared/cities.ts';
import { PRIORITY_LABEL, SLA_HOURS } from '../../../shared/rules.ts';
import type { Analytics, AreaHealth, CityHealth, Department, Interval, LevelCount, Trend } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { HEX, bandCond, priorityCond } from '../lib/conditions.ts';
import { Empty, Segmented, Tile, cx, type Tone } from './ui.tsx';

/** Condition colours, because these series are conditions. Reported is neutral: a new report is neither good nor bad. Late work is also hatched. */
export const C = { reported: 'var(--color-series)', resolved: HEX.good, open: HEX.active, pending: 'var(--color-series-wait)', late: HEX.crit };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const axis = { fontSize: 11.5, fill: 'var(--color-muted)', fontWeight: 500 };

/* ---------- Frame ---------- */

export function DataTable({ head, rows, min = 'min-w-max' }: { head: string[]; rows: ReactNode[][]; min?: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className={cx('w-full text-sm', min)}>
        <thead><tr className="border-b border-line-strong text-muted">{head.map((h, i) => <th key={h} scope="col" className={cx('py-2 pe-5 font-medium whitespace-nowrap last:pe-0', i ? 'text-end' : 'text-start')}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => (j ? <td key={j} className="tnum py-2.5 pe-5 text-end last:pe-0">{c}</td> : <th key={j} scope="row" className="py-2.5 pe-5 text-start font-medium">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
/** A chart tile: title, what it shows, legend, the chart, and the same numbers as a table. */
export function Figure({ title, sub, legend, children, head, rows, at, tile = {}, control, empty }: {
  title: string; sub?: ReactNode; legend?: { label: string; color: string; line?: boolean; dash?: boolean }[]; children: ReactNode; head: string[]; rows: ReactNode[][]; at?: string;
  tile?: { rows?: number; tone?: Tone; className?: string }; control?: ReactNode; empty?: boolean;
}) {
  const { t } = useI18n();
  const [table, setTable] = useState(false);
  return (
    <Tile at={at} {...tile}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56"><h2 className="feature">{title}</h2>{sub && <p className="mt-0.5 max-w-[52ch] text-[0.8125rem] text-muted">{sub}</p>}</div>
        <div className="flex items-center gap-2">
          {control}
          {!empty && <button type="button" aria-pressed={table} aria-label={`${t('Table')}: ${title}`} title={t('Table')} onClick={() => setTable(!table)} className={cx('grid size-9 shrink-0 place-items-center rounded-[3px] border border-line-strong transition-colors', table ? 'bg-mark text-on-mark' : 'hover:bg-fg/8')}><Table2 size={16} aria-hidden /></button>}
        </div>
      </div>
      {empty ? <div className="grid flex-1 place-content-center"><Empty icon={Table2} title={t('No reports in this selection')}>{t('Choose a longer period or a different place.')}</Empty></div> : (
        <>
          {legend && !table && <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] font-medium">{legend.map((l) => <li key={l.label} className="flex items-center gap-2"><Key {...l} />{l.label}</li>)}</ul>}
          <div className="mt-4 flex min-h-0 flex-1 flex-col">{table ? <div className="anim-fade max-h-96 overflow-y-auto"><DataTable head={head} rows={rows} /></div> : children}</div>
        </>
      )}
    </Tile>
  );
}
const Key = ({ color, line, dash }: { color: string; line?: boolean; dash?: boolean }) =>
  dash ? <span className="h-3 w-0 border-s-2 border-dashed" style={{ borderColor: color }} aria-hidden /> : <span className={cx(line ? 'h-[3px] w-4' : 'h-3 w-4 rounded-[2px]', !line && color === C.late && 'hatch')} style={{ background: color }} aria-hidden />;

type TipRow = { label: string; value: ReactNode; color?: string; line?: boolean };
const TipBox = ({ title, rows }: { title: string; rows: TipRow[] }) => (
  <div className="min-w-40 rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-[0.8125rem] text-fg shadow-float">
    <p className="mb-1 font-semibold">{title}</p>
    {rows.map((r) => <p key={r.label} className="flex items-center gap-2 leading-6">{r.color && <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: r.color }} aria-hidden />}<span className="text-muted">{r.label}</span><span className="tnum ms-auto ps-4 font-semibold">{r.value}</span></p>)}
  </div>
);
/** Pointer and keyboard tooltip for the charts drawn as plain HTML and SVG. */
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; title: string; rows: TipRow[] } | null>(null);
  const place = (el: Element, x: number, y: number, title: string, rows: TipRow[]) => {
    const b = el.closest('[data-tip-box]')!.getBoundingClientRect();
    setTip({ x: Math.min(Math.max(x - b.left, 90), Math.max(90, b.width - 90)), y: y - b.top, title, rows });
  };
  const bind = (title: string, rows: TipRow[]) => ({
    onPointerMove: (e: PointerEvent) => place(e.currentTarget, e.clientX, e.clientY, title, rows),
    onPointerLeave: () => setTip(null),
    onFocus: (e: { currentTarget: Element }) => { const r = e.currentTarget.getBoundingClientRect(); place(e.currentTarget, r.left + r.width / 2, r.top, title, rows); },
    onBlur: () => setTip(null),
  });
  const node = tip && <div className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+10px)]" style={{ left: tip.x, top: tip.y }}><TipBox title={tip.title} rows={tip.rows} /></div>;
  return { bind, node };
}

/* ---------- Horizontal bars ---------- */

interface Seg { key: string; label: string; value: number; color: string }
interface Row { key: string; label: ReactNode; name: string; sub?: ReactNode; segs: Seg[]; end: ReactNode; mark?: { value: number; label: string; text: string }; more?: TipRow[]; onPick?: () => void; on?: boolean }
/** Rows of bars on one shared scale. Used for departments, repair times, priorities and scores. */
function HBars({ rows, max, unit = '', ticks = true, wide }: { rows: Row[]; max?: number; unit?: string; ticks?: boolean; wide?: boolean }) {
  const { bind, node } = useTip();
  const { lang } = useI18n();
  const top = max ?? niceMax(Math.max(1, ...rows.map((r) => Math.max(r.segs.reduce((s, x) => s + x.value, 0), r.mark?.value ?? 0))));
  const cols = wide ? 'grid-cols-[minmax(0,5fr)_minmax(0,7fr)_2.5rem] @md:grid-cols-[11rem_1fr_3.75rem]' : 'grid-cols-[minmax(0,5fr)_minmax(0,7fr)_2.25rem] @md:grid-cols-[8.5rem_1fr_3rem]';
  return (
    <div data-tip-box className="@container relative flex flex-1 flex-col">
      {/* Rows share any spare height, so a short chart fills a tall tile. */}
      <ul className="grid flex-1 gap-1">
        {rows.map((r) => {
          const tip = bind(r.name, [...r.segs.map((s) => ({ label: s.label, value: `${s.value}${unit}`, color: s.color })), ...(r.mark ? [{ label: r.mark.label, value: r.mark.text }] : []), ...(r.more ?? [])]);
          const inner = (
            <>
              <span className="min-w-0 text-start"><span className="block text-[0.8125rem] leading-snug font-semibold">{r.label}</span>{r.sub && <span className="block text-xs text-muted">{r.sub}</span>}</span>
              <span className="relative block h-7">
                {ticks && [0, 0.5, 1].map((k) => <span key={k} className="absolute inset-y-0 w-px bg-line" style={{ insetInlineStart: `${k * 100}%` }} aria-hidden />)}
                <span className="anim-grow absolute inset-y-1 start-0 flex w-full gap-[2px]">
                  {r.segs.filter((s) => s.value > 0).map((s) => <span key={s.key} className={cx('h-full rounded-[2px] transition-[width] duration-500 ease-[var(--ease-calm)]', s.color === C.late && 'hatch')} style={{ width: `${(s.value / top) * 100}%`, backgroundColor: s.color }} />)}
                </span>
                {r.mark && <span className="absolute inset-y-0 w-0 border-s-2 border-dashed border-fg" style={{ insetInlineStart: `${Math.min(100, (r.mark.value / top) * 100)}%` }} aria-hidden />}
              </span>
              <span className="tabular text-end text-base font-semibold">{r.end}</span>
            </>
          );
          const cls = cx('grid h-full w-full items-center gap-3 px-1.5 py-1 transition-colors hover:bg-fg/8', cols, r.on && 'on-pine rounded-[3px] bg-pine! ');
          const say = `${r.name}: ${r.segs.map((s) => `${s.label} ${s.value}${unit}`).join(', ')}${r.mark ? `, ${r.mark.label} ${r.mark.text}` : ''}`;
          return <li key={r.key}>{r.onPick ? <button type="button" aria-pressed={r.on} onClick={r.onPick} {...tip} aria-label={say} className={cls}>{inner}</button> : <div tabIndex={0} role="img" {...tip} aria-label={say} className={cls}>{inner}</div>}</li>;
        })}
      </ul>
      {ticks && (
        <div className={cx('mt-1 grid gap-3 px-1.5 text-xs text-muted', cols)} aria-hidden>
          <span /><span className="tnum relative flex justify-between"><span>0</span><span>{top / 2}</span><span>{top}{unit && lang === 'en' ? unit : ''}</span></span><span />
        </div>
      )}
      {node}
    </div>
  );
}
const niceMax = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((k) => k >= v)!;
};

/* ---------- A. Trends ---------- */

export function TrendFigure({ trend, at, height = 260, title }: { trend: Trend; at?: string; height?: number; title?: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const [unit, setUnit] = useState<Interval>('week');
  const label = (s: number) => (unit === 'month' ? f.month(s) : f.day(s));
  const data = trend[unit];
  const long = (s: number) => (unit === 'week' ? t('Week of {day}', { day: f.day(s) }) : label(s));
  const Tip = ({ active, payload }: any) => active && payload?.length ? <TipBox title={long(payload[0].payload.start)} rows={payload.map((p: any) => ({ label: p.name, value: p.value, color: p.color ?? p.fill }))} /> : null;
  return (
    <Figure
      at={at} title={title ?? t('Complaint trends')} sub={t('Reported and resolved in each step, and how many were still open at its end.')}
      control={<Segmented label={t('Step')} value={unit} onChange={setUnit} items={[{ key: 'day', label: t('Daily') }, { key: 'week', label: t('Weekly') }, { key: 'month', label: t('Monthly') }]} />}
      legend={[{ label: t('Reported'), color: C.reported }, { label: t('Resolved'), color: C.resolved }, { label: t('Still open'), color: C.pending, line: true }]}
      head={[t('Start'), t('Reported'), t('Resolved'), t('Still open')]} rows={data.map((d) => [label(d.start), d.reported, d.resolved, d.pending])} empty={!data.some((d) => d.reported || d.resolved || d.pending)}
    >
      <div dir="ltr" className="relative flex-1" style={{ minHeight: height }} role="img" aria-label={`${title ?? t('Complaint trends')}. ${t('Use the table button to read every value.')}`}>
        <div className="absolute inset-0"><ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 6, left: -22, bottom: 0 }} barGap={2} barCategoryGap="22%">
            <CartesianGrid stroke="var(--color-fg)" strokeOpacity={0.12} vertical={false} />
            <XAxis dataKey="start" tickFormatter={label} tick={axis} tickLine={false} axisLine={{ stroke: 'var(--color-fg)', strokeOpacity: 0.4 }} minTickGap={22} />
            <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={<Tip />} cursor={{ fill: 'var(--color-fg)', fillOpacity: 0.08 }} />
            <Bar dataKey="reported" name={t('Reported')} fill={C.reported} maxBarSize={20} radius={[2, 2, 0, 0]} isAnimationActive={!still()} animationDuration={450} />
            <Bar dataKey="resolved" name={t('Resolved')} fill={C.resolved} maxBarSize={20} radius={[2, 2, 0, 0]} isAnimationActive={!still()} animationDuration={450} />
            <Line type="linear" dataKey="pending" name={t('Still open')} stroke={C.pending} strokeWidth={2.5} dot={false} activeDot={{ r: 5, stroke: 'var(--color-surface)', strokeWidth: 2 }} isAnimationActive={!still()} animationDuration={450} />
          </ComposedChart>
        </ResponsiveContainer></div>
      </div>
    </Figure>
  );
}

/* ---------- B. Categories ---------- */

interface Box { x: number; y: number; w: number; h: number }
/** Squarified treemap: rows are filled along the shorter side for as long as the boxes keep getting squarer. */
function squarify(values: number[], W: number, H: number): Box[] {
  const sum = values.reduce((a, b) => a + b, 0);
  const area = values.map((v) => (v / sum) * W * H);
  const out: Box[] = [];
  let [x, y, w, h] = [0, 0, W, H];
  let i = 0;
  const worst = (row: number[], side: number) => { const s = row.reduce((a, b) => a + b, 0); return Math.max(...row.map((a) => Math.max((side * side * a) / (s * s), (s * s) / (side * side * a)))); };
  while (i < area.length) {
    const side = Math.min(w, h);
    const row = [area[i]];
    while (i + row.length < area.length && worst([...row, area[i + row.length]], side) <= worst(row, side)) row.push(area[i + row.length]);
    const deep = row.reduce((a, b) => a + b, 0) / side;
    let p = 0;
    for (const a of row) {
      const len = a / deep;
      out.push(w >= h ? { x, y: y + p, w: deep, h: len } : { x: x + p, y, w: len, h: deep });
      p += len;
    }
    if (w >= h) { x += deep; w -= deep; } else { y += deep; h -= deep; }
    i += row.length;
  }
  return out;
}
/** Steps of the three brand colours. Categories are not conditions, and every box carries its name. */
const SHADE = ['bg-cornsilk text-inkblack shadow-[inset_0_0_0_1px_var(--color-line-strong)]', 'bg-[#006b65] text-cornsilk', 'bg-[#8fb8a8] text-inkblack', 'bg-pine text-cornsilk', 'bg-[#cfc893] text-inkblack', 'bg-[#2c5f60] text-cornsilk', 'bg-[#33474a] text-cornsilk'];
/** Share of each category as area: the bigger the block, the more people reported it. */
export function CategoryFigure({ categories, at, picked, onPick, height = 260 }: { categories: Analytics['categories']; at?: string; picked?: string; onPick?: (key: string) => void; height?: number }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const { bind, node } = useTip();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const parts = [...categories].filter((c) => c.count).sort((a, b) => b.count - a.count);
  const total = parts.reduce((s, c) => s + c.count, 0);
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(box.current);
    return () => o.disconnect();
  }, [total > 0]);
  const boxes = size.w && total ? squarify(parts.map((p) => p.count), size.w, size.h) : [];
  // Blocks too small for a label are named in words underneath. Urdu lines are taller.
  const tiny = (b?: Box) => !b || b.w < 70 || b.h < (lang === 'ur' ? 92 : 60);
  const small = parts.filter((_, i) => boxes.length && tiny(boxes[i]));
  const keys = (key: string) => (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick?.(key));
  return (
    <Figure at={at} title={t('What people report')} sub={onPick ? t('Select a category to filter by it.') : t('The larger the block, the more reports.')} head={[t('Category'), t('Reports'), t('Share'), t('Unresolved')]} rows={parts.map((c) => [f.name(c), c.count, pct(c.count), c.open])} empty={!total}>
      <div data-tip-box className="relative flex flex-1 flex-col">
        <div ref={box} className="relative flex-1" style={{ minHeight: height }} role="group" aria-label={t('What people report')}>
          {boxes.map((b, i) => {
            const p = parts[i];
            const big = b.w > 150 && b.h > 110;
            return (
              <div key={p.key} tabIndex={0} role={onPick ? 'button' : 'img'} aria-pressed={onPick ? picked === p.key : undefined} onClick={() => onPick?.(p.key)} onKeyDown={keys(p.key)} aria-label={`${f.name(p)}: ${p.count}, ${pct(p.count)}`}
                {...bind(f.name(p), [{ label: t('Reports'), value: p.count }, { label: t('Share'), value: pct(p.count) }, { label: t('Unresolved'), value: p.open }])}
                className={cx('absolute flex flex-col justify-between overflow-hidden rounded-[3px] p-2 outline-offset-[-4px] transition-[inset,width,height,opacity] duration-500 ease-[var(--ease-calm)] hover:opacity-90', SHADE[i % SHADE.length], onPick && 'cursor-pointer', picked && picked !== p.key && 'opacity-45')}
                style={{ insetInlineStart: b.x, top: b.y, width: Math.max(1, b.w - 3), height: Math.max(1, b.h - 3) }}>
                {!tiny(b) && <><span className={cx('leading-tight font-semibold', big ? 'text-sm' : 'text-xs')}>{f.name(p)}</span><span className={cx('leading-none font-semibold tracking-[-0.03em]', big ? 'text-[1.75rem]' : 'text-lg')}>{p.count}</span></>}
              </div>
            );
          })}
        </div>
        {small.length > 0 && <p className="mt-3 text-[0.8125rem] text-muted">{t('Smallest blocks')}: {small.map((p) => `${f.name(p)} ${p.count}`).join(t(', '))}</p>}
        {node}
      </div>
    </Figure>
  );
}

/* ---------- C and D. Departments ---------- */

export function DepartmentFigure({ departments, at }: { departments: Department[]; at?: string }) {
  const { t } = useI18n();
  const L = { done: t('Resolved'), open: t('Open, on time'), late: t('Overdue') };
  return (
    <Figure at={at} title={t('Department performance')} sub={t('Reports sent to each department. The number is the total.')}
      legend={[{ label: L.done, color: C.resolved }, { label: L.open, color: C.open }, { label: L.late, color: C.late }]}
      head={[t('Department'), t('Assigned'), t('Resolved'), t('Pending'), t('Overdue'), t('Average days')]} rows={departments.map((d) => [t(d.name), d.total, d.resolved, d.open, d.overdue, d.avgDays ?? '—'])} empty={!departments.some((d) => d.total)}>
      <HBars wide rows={departments.map((d) => ({
        key: String(d.id), name: t(d.name), label: t(d.name), sub: d.avgDays === null ? undefined : t('{n} days on average', { n: d.avgDays }), end: d.total,
        segs: [{ key: 'd', label: L.done, value: d.resolved, color: C.resolved }, { key: 'o', label: L.open, value: Math.max(0, d.open - d.overdue), color: C.open }, { key: 'l', label: L.late, value: d.overdue, color: C.late }],
        more: [{ label: t('Assigned'), value: d.total }],
      }))} />
    </Figure>
  );
}
/** Both figures run from the moment the department became responsible, so the bar and the mark share one meaning. */
export function SlaFigure({ departments, at }: { departments: Department[]; at?: string }) {
  const { t } = useI18n();
  const rows = departments.filter((d) => d.takenDays !== null && d.allowedDays !== null);
  return (
    <Figure at={at} title={t('Time taken and time allowed')} sub={t('Average days from the start of the deadline to the repair.')}
      legend={[{ label: t('Within the limit'), color: C.resolved }, { label: t('Over the limit'), color: C.late }, { label: t('Time allowed'), color: 'var(--color-series)', dash: true }]}
      head={[t('Department'), t('Days taken'), t('Days allowed'), t('On time'), t('Late')]} rows={departments.map((d) => [t(d.name), d.takenDays ?? '—', d.allowedDays ?? '—', d.onTime, d.late])} empty={!rows.length}>
      <HBars wide rows={rows.map((d) => ({
        key: String(d.id), name: t(d.name), label: t(d.name), sub: t('{a} of {b} on time', { a: d.onTime, b: d.onTime + d.late }), end: d.takenDays, mark: { value: d.allowedDays!, label: t('Time allowed'), text: String(d.allowedDays) },
        segs: [{ key: 't', label: t('Days taken'), value: d.takenDays!, color: d.takenDays! > d.allowedDays! ? C.late : C.resolved }],
      }))} />
    </Figure>
  );
}

/* ---------- E. Priority ---------- */

export function PriorityFigure({ levels, at, onPick, picked }: { levels: LevelCount[]; at?: string; onPick?: (l: string) => void; picked?: string }) {
  const { t } = useI18n();
  const target = (h: number) => (h < 48 ? t('Target {n} hours', { n: h }) : t('Target {n} days', { n: h / 24 }));
  return (
    <Figure at={at} title={t('Open reports by priority')} sub={t('How urgent the unresolved work is.')} head={[t('Priority'), t('Open'), t('Closed'), t('Target')]} rows={levels.map((l) => [t(PRIORITY_LABEL[l.level]), l.open, l.closed, target(SLA_HOURS[l.level])])} empty={!levels.some((l) => l.open || l.closed)}>
      <HBars rows={levels.map((l) => ({
        key: l.level, name: t(PRIORITY_LABEL[l.level]), label: t(PRIORITY_LABEL[l.level]), sub: target(SLA_HOURS[l.level]), end: l.open, on: picked === l.level, onPick: onPick && (() => onPick(l.level)),
        segs: [{ key: 'o', label: t('Open'), value: l.open, color: HEX[priorityCond[l.level]] }], more: [{ label: t('Closed'), value: l.closed }],
      }))} />
    </Figure>
  );
}

/* ---------- F. Civic Health ---------- */

export function HealthFigure({ items, at, title, sub, picked, onPick }: { items: { key: string; name: string; note?: string; health: AreaHealth['health']; previous: number | null }[]; at?: string; title: string; sub?: string; picked?: string; onPick?: (key: string) => void }) {
  const { t } = useI18n();
  const ranked = [...items].sort((a, b) => (b.health.state === 'OK' ? b.health.score : -1) - (a.health.state === 'OK' ? a.health.score : -1));
  const ok = ranked.filter((x) => x.health.state === 'OK');
  const none = ranked.filter((x) => x.health.state !== 'OK');
  return (
    <Figure at={at} title={title} sub={sub} head={[t('Place'), t('Score'), t('30 days earlier'), t('Active users')]} rows={ranked.map((x) => [x.name, x.health.state === 'OK' ? x.health.score : t('Insufficient Data'), x.previous ?? '—', x.health.activeUsers])} empty={!items.length}
      legend={[{ label: t('Healthy, 80 or more'), color: HEX[bandCond.HEALTHY] }, { label: t('Minor, 60 to 79'), color: HEX[bandCond.MINOR] }, { label: t('Moderate, 40 to 59'), color: HEX[bandCond.MODERATE] }, { label: t('Critical, below 40'), color: HEX[bandCond.CRITICAL] }]}>
      {ok.length > 0 && <HBars wide max={100} rows={ok.map((x) => {
        const h = x.health as Extract<AreaHealth['health'], { state: 'OK' }>;
        return { key: x.key, name: x.name, label: x.name, sub: x.note, end: h.score, on: picked === x.key, onPick: onPick && (() => onPick(x.key)), segs: [{ key: 's', label: t('Score'), value: h.score, color: HEX[bandCond[h.band]] }], more: x.previous === null ? [] : [{ label: t('30 days earlier'), value: x.previous }] };
      })} />}
      {none.length > 0 && <p className={cx('text-sm text-muted', ok.length > 0 && 'mt-4 border-t border-line pt-3')}><span className="font-semibold text-fg">{t('Insufficient Data')}:</span> {none.map((x) => x.name).join(t(', '))}. {t('A score needs at least 10 active users.')}</p>}
    </Figure>
  );
}
export const cityRows = (cities: CityHealth[], name: (x: { name?: string; nameUr?: string }) => string, note: (c: CityHealth) => string) =>
  cities.map((c) => ({ key: c.key, name: name(CITIES.find((x) => x.key === c.key)!), note: note(c), health: c.health, previous: c.previous }));

/* ---------- G. Verification ---------- */

export function VerificationFigure({ v, at }: { v: Analytics['verification']; at?: string }) {
  const { t } = useI18n();
  const id = useId();
  const rows = [
    ['Reported', v.reported, C.reported], ['Confirmed at least once', v.confirmedOnce, HEX.wait], ['Community verified', v.verified, C.resolved], ['Rejected', v.rejected, C.late],
  ] as const;
  return (
    <Figure at={at} title={t('Community verification')} sub={t('How far reports get before a department has to act.')} head={[t('Stage'), t('Reports')]} rows={[...rows.map(([l, n]) => [t(l), n]), [t('Confirmations given'), v.confirmations]]} empty={!v.reported}>
      <HBars key={id} max={Math.max(1, v.reported)} ticks={false} rows={rows.map(([l, n, color]) => ({ key: l, name: t(l), label: t(l), sub: l === 'Reported' ? undefined : t('{n}% of reports', { n: Math.round((n / Math.max(1, v.reported)) * 100) }), end: n, segs: [{ key: 'n', label: t('Reports'), value: n, color }] }))} />
      <p className="mt-3 border-t border-line pt-3 text-[0.8125rem] text-muted">{t('Citizens have given {n} confirmations on these reports.', { n: v.confirmations })}</p>
    </Figure>
  );
}
