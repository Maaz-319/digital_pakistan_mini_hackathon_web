import { AlarmClockCheck, AlarmClockOff, Timer } from 'lucide-react';
import { useState } from 'react';
import { cityByKey } from '../../../shared/cities.ts';
import { CategoryFigure, DepartmentFigure, HealthFigure, PriorityFigure, SlaFigure, TrendFigure, VerificationFigure, cityRows } from '../components/charts.tsx';
import { HealthPanel } from '../components/HealthPanel.tsx';
import { PeriodPick, PlacePick, ResetFilters, useFilters } from '../components/ListFilters.tsx';
import { Async, Bento, BentoLoading, DemoNote, PageHead, StatTile, Tile } from '../components/ui.tsx';
import { qs, useApi, type Analytics } from '../lib/api.ts';
import { HEX } from '../lib/conditions.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { periodRange, useSavedCity } from '../lib/place.ts';
import { useSession } from '../lib/session.tsx';

/** Every report counted once: where the work stands now. */
const parts = (a: Analytics): [string, number, string][] => [
  ['Resolved', a.totals.resolved, HEX.good], ['Verified and in progress', a.totals.open - a.totals.pending, HEX.active], ['Pending verification', a.totals.pending, HEX.wait], ['Rejected', Math.max(0, a.totals.total - a.totals.resolved - a.totals.open), HEX.crit],
];

export default function Impact() {
  const { t } = useI18n();
  const f = useFormat();
  const { user } = useSession();
  const { get, patch } = useFilters();
  const { save } = useSavedCity();
  const { from, to } = periodRange(get);
  const q = useApi<Analytics>(`/analytics${qs({ city: get('city'), areaId: get('areaId'), from, to })}`, 60_000);
  const [area, setArea] = useState<string | null>(null);
  const city = cityByKey(get('city'));
  const title = user?.role === 'OFFICER' ? t('Performance') : user?.role === 'ADMIN' ? t('Analytics') : t('Civic Impact');
  return (
    <div className={user ? '' : 'container-page'}>
      <PageHead title={title}>{t('Open figures on what was reported, what was fixed, and who was on time.')}</PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <PeriodPick get={get} patch={patch} /><PlacePick get={get} patch={patch} onCity={save} />
        <ResetFilters on={['city', 'areaId', 'period'].some((k) => get(k))} onClick={() => patch({ city: '', areaId: '', period: '', from: '', to: '' })} />
      </div>
      <Async q={q} loading={<BentoLoading />}>
        {(a) => {
          const byArea = Boolean(city);
          const places = a.areas.map((x) => ({ key: String(x.id), name: f.name(x), note: t('{n} open of {total}', { n: x.unresolved, total: x.total }), health: x.health, previous: x.previous }));
          const cities = cityRows(a.cities, f.name, (c) => t('{n} open of {total}', { n: c.unresolved, total: c.total }));
          const scored = byArea ? places : cities;
          const best = [...scored].sort((x, y) => (y.health.state === 'OK' ? y.health.score : -1) - (x.health.state === 'OK' ? x.health.score : -1))[0];
          const key = scored.some((x) => x.key === area) ? area! : best?.key;
          const picked = byArea ? a.areas.find((x) => String(x.id) === key) : a.cities.find((x) => x.key === key);
          const name = scored.find((x) => x.key === key)?.name ?? '';
          return (
            <div className="settle grid gap-3" data-busy={q.loading && !q.data}>
              <DemoNote demo={a.demoRecords} total={a.totals.total} />
              <Bento>
                <Tile at="12 12 6" tone="deep" className="pin-corner justify-between gap-6">
                  <h2 className="headline">{t('{n} of {total} reports are resolved', { n: a.totals.resolved, total: a.totals.total })}</h2>
                  <div>
                    <div className="flex h-5 gap-[2px] overflow-hidden rounded-[3px]" aria-hidden>{parts(a).map(([l, n, c]) => n > 0 && <span key={l} className="anim-grow h-full" style={{ flex: n, background: c }} />)}</div>
                    <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:pe-6">{parts(a).map(([l, n, c]) => <div key={l}><dd className="figure-sm">{n}</dd><dt className="mt-1 flex items-start gap-1.5 text-xs leading-snug text-muted"><span className="mt-0.5 h-3 w-1.5 shrink-0 rounded-[1px]" style={{ background: c }} aria-hidden />{t(l)}</dt></div>)}</dl>
                  </div>
                </Tile>
                <StatTile at="6 4 2" tone="pine" icon={AlarmClockCheck} label={t('Repairs on time')} value={a.totals.onTimePct === null ? null : `${a.totals.onTimePct}%`} note={t('against their deadline')} />
                <StatTile at="6 4 2" icon={AlarmClockOff} label={t('Overdue')} value={a.totals.overdue} cond={a.totals.overdue > 0 ? 'crit' : 'good'} note={t('past their deadline now')} />
                <StatTile at="12 4 2" tone="corn" icon={Timer} label={t('Average days to resolve')} value={a.totals.avgResolutionDays} decimals={1} note={t('from report to repair')} />
                <TrendFigure at="12" trend={a.trend} height={280} />
                <CategoryFigure at="12 12 7" categories={a.categories} />
                <PriorityFigure at="12 12 5" levels={a.priorities} />
                <DepartmentFigure at="12 12 6" departments={a.departments} />
                <SlaFigure at="12 12 6" departments={a.departments} />
                <HealthFigure at="12 12 7" title={byArea ? t('Civic Health by area') : t('Civic Health by city')} sub={t('Choose one to see how its score is made. Scores describe today and do not change with the period.')} items={scored} picked={key} onPick={setArea} />
                {picked && <HealthPanel key={key} at="12 12 5" open place={{ name, health: picked.health, previous: picked.previous, population: picked.population, populationSource: 'populationSource' in picked ? picked.populationSource : t('Sum of the mapped areas') }} />}
                <VerificationFigure at="12" v={a.verification} />
              </Bento>
            </div>
          );
        }}
      </Async>
    </div>
  );
}
