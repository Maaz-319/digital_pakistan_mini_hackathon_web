import { ChevronDown, Table2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HealthPanel } from '../components/HealthPanel.tsx';
import { Async, BandLabel, DemoTag, LoadingRows, StatStrip, cx } from '../components/ui.tsx';
import { useApi, type Analytics } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';

const EMERALD = '#176B4A';
const GOLD = '#C5A059';
const axis = { fontSize: 12, fill: '#5F6862' };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A chart with its title, legend and an equivalent table, so no value depends on colour or hover. */
function Figure({ title, sub, legend, children, head, rows, className }: { title: string; sub?: string; legend?: [string, string][]; children: ReactNode; head: string[]; rows: (string | number)[][]; className?: string }) {
  const { t } = useI18n();
  const [table, setTable] = useState(false);
  return (
    <section className={cx('panel min-w-0 p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div><h2 className="text-lg">{title}</h2>{sub && <p className="text-sm text-muted">{sub}</p>}</div>
        <button type="button" aria-pressed={table} onClick={() => setTable(!table)} className={cx('inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold', table ? 'bg-ink text-white' : 'text-muted hover:bg-ink/5')}><Table2 size={15} aria-hidden />{t('Table')}</button>
      </div>
      {legend && !table && <ul className="mt-3 flex gap-5 text-sm">{legend.map(([l, c]) => <li key={l} className="flex items-center gap-2"><span className="h-[3px] w-4 rounded-full" style={{ background: c }} aria-hidden />{l}</li>)}</ul>}
      <div className="mt-4">{table ? <DataTable head={head} rows={rows} /> : children}</div>
    </section>
  );
}
function DataTable({ head, rows }: { head: string[]; rows: (ReactNode)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-sm">
        <thead><tr className="border-b border-line-strong text-muted">{head.map((h, i) => <th key={h} scope="col" className={cx('py-2 pe-5 font-medium whitespace-nowrap', i ? 'text-end' : 'text-start')}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => (j ? <td key={j} className="tnum py-2.5 pe-5 text-end">{c}</td> : <th key={j} scope="row" className="py-2.5 pe-5 text-start font-medium">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
const Tip = ({ active, payload, label, fmt }: any) =>
  active && payload?.length ? (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-float">
      <p className="mb-1 font-semibold">{fmt ? fmt(label) : label}</p>
      {payload.map((p: any) => <p key={p.dataKey} className="tnum flex items-center gap-2"><span className="h-[3px] w-3 rounded-full" style={{ background: p.color ?? p.payload.fill ?? EMERALD }} aria-hidden /><span className="text-muted">{p.name}</span><span className="ms-auto ps-3 font-semibold">{p.value}</span></p>)}
    </div>
  ) : null;

export default function Impact() {
  const { t } = useI18n();
  const f = useFormat();
  const { user } = useSession();
  const q = useApi<Analytics>('/analytics');
  const [area, setArea] = useState<number | null>(null);
  return (
    <div className={user ? '' : 'container-page'}>
      <header className="mb-7 max-w-2xl">
        <h1 className={user ? 'text-2xl sm:text-[1.75rem]' : 'text-3xl sm:text-4xl'}>{t('Civic Impact')}</h1>
        <p className="mt-2 text-lg text-muted">{t('Open figures on what was reported, what was fixed, and who was on time.')}</p>
      </header>
      <Async q={q} loading={<LoadingRows rows={6} />}>
        {(a) => {
          const ranked = [...a.areas].sort((x, y) => (y.health.state === 'OK' ? y.health.score : -1) - (x.health.state === 'OK' ? x.health.score : -1));
          const picked = a.areas.find((x) => x.id === area) ?? ranked[0];
          const months = a.monthly.map((m) => ({ ...m, label: f.month(m.month) }));
          const cats = a.categories.map((c) => ({ name: f.name(c), count: c.count }));
          return (
            <div className="grid grid-cols-1 gap-5">
              {a.demoRecords > 0 && <p className="flex flex-wrap items-center gap-2.5 text-sm text-muted"><DemoTag>{t('Demonstration data')}</DemoTag>{t('{n} of these {total} reports are fictional examples. The figures are calculated live from the database.', { n: a.demoRecords, total: a.totals.total })}</p>}
              <StatStrip items={[
                { label: t('Total reports'), value: a.totals.total }, { label: t('Pending verification'), value: a.totals.pending }, { label: t('Community verified'), value: a.totals.verified },
                { label: t('Resolved'), value: a.totals.resolved }, { label: t('Confirmed by citizens'), value: a.totals.confirmed }, { label: t('Average days to resolve'), value: a.totals.avgResolutionDays ?? '—' },
              ]} />
              <div className="grid gap-5 grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <Figure title={t('Reported and resolved each month')} sub={t('Last six months')} legend={[[t('Reported'), GOLD], [t('Resolved'), EMERALD]]} head={[t('Month'), t('Reported'), t('Resolved')]} rows={months.map((m) => [m.label, m.reported, m.resolved])}>
                  <div dir="ltr" className="h-64">
                    <ResponsiveContainer>
                      <LineChart data={months} margin={{ top: 14, right: 18, left: -22, bottom: 0 }}>
                        <CartesianGrid stroke="#E4E9E4" vertical={false} />
                        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={{ stroke: '#CFD7D0' }} padding={{ left: 12, right: 12 }} />
                        <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip content={<Tip />} cursor={{ stroke: '#9AA39D', strokeWidth: 1 }} />
                        <Line type="linear" dataKey="reported" name={t('Reported')} stroke={GOLD} strokeWidth={2} dot={{ r: 4, fill: GOLD, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={!still()} animationDuration={500} />
                        <Line type="linear" dataKey="resolved" name={t('Resolved')} stroke={EMERALD} strokeWidth={2} dot={{ r: 4, fill: EMERALD, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={!still()} animationDuration={500} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Figure>
                <Figure title={t('What people report')} sub={t('Reports in each category')} head={[t('Category'), t('Reports')]} rows={cats.map((c) => [c.name, c.count])}>
                  <div dir="ltr" style={{ height: cats.length * 38 + 8 }}>
                    <ResponsiveContainer>
                      <BarChart data={cats} layout="vertical" margin={{ top: 0, right: 34, left: 0, bottom: 0 }} barCategoryGap={12}>
                        <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={148} tick={{ ...axis, fontSize: 13, fill: '#171C19' }} tickLine={false} axisLine={false} />
                        <Tooltip content={<Tip />} cursor={{ fill: '#17201B', fillOpacity: 0.04 }} />
                        <Bar dataKey="count" name={t('Reports')} fill={EMERALD} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={!still()} animationDuration={500}><LabelList dataKey="count" position="right" style={{ fontSize: 13, fontWeight: 600, fill: '#171C19' }} /></Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Figure>
              </div>
              <section className="panel p-5">
                <h2 className="text-lg">{t('Department performance')}</h2>
                <p className="mb-3 text-sm text-muted">{t('On time means the repair was submitted before the deadline.')}</p>
                <DataTable head={[t('Department'), t('Reports'), t('Open'), t('Overdue'), t('Resolved'), t('On time'), t('Average days')]} rows={a.departments.map((d) => [t(d.name), d.total, d.open, <span className={d.overdue ? 'font-semibold text-danger' : ''}>{d.overdue}</span>, d.resolved, d.onTimePct === null ? '—' : `${d.onTimePct}%`, d.avgDays ?? '—'])} />
              </section>
              <div className="grid items-start gap-5 grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <section className="panel overflow-hidden">
                  <div className="p-5 pb-3"><h2 className="text-lg">{t('Civic Health by area')}</h2><p className="text-sm text-muted">{t('Choose an area to see how its score is made.')}</p></div>
                  <ol>
                    {ranked.map((x) => {
                      const h = x.health;
                      const on = picked.id === x.id;
                      return (
                        <li key={x.id} className="border-t border-line">
                          <button type="button" aria-pressed={on} onClick={() => setArea(x.id)} className={cx('grid w-full grid-cols-[1fr_auto_1.25rem] items-center gap-4 px-5 py-3 text-start sm:grid-cols-[1fr_9rem_auto_1.25rem]', on ? 'bg-mint' : 'hover:bg-canvas/70')}>
                            <span><span className="block font-semibold">{f.name(x)}</span><span className="text-sm text-muted">{t('{n} open of {total}', { n: x.unresolved, total: x.total })}</span></span>
                            <span className="hidden sm:block">{h.state === 'OK' ? <BandLabel band={h.band} /> : <span className="text-sm text-muted">{t('Insufficient Data')}</span>}</span>
                            <span className="tnum w-9 text-end text-xl font-semibold">{h.state === 'OK' ? h.score : '—'}</span>
                            <ChevronDown size={16} className="-rotate-90 text-muted rtl:rotate-90" aria-hidden />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>
                {picked && <HealthPanel key={picked.id} area={picked} open />}
              </div>
            </div>
          );
        }}
      </Async>
    </div>
  );
}
