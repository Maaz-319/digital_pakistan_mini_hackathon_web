import { AlarmClockOff, ArrowRight, CircleCheckBig, Copy, Flag, Hammer, MapPinned, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cityByKey } from '../../../../shared/cities.ts';
import { CategoryFigure, HealthFigure, PriorityFigure, TrendFigure, cityRows } from '../../components/charts.tsx';
import { DepartmentTable } from '../../components/DepartmentTable.tsx';
import { PeriodPick, PlacePick, ResetFilters, useFilters } from '../../components/ListFilters.tsx';
import { Async, Bento, BentoLoading, DemoNote, LinkButton, PageHead, StatTile, Tile, TileHead, cx } from '../../components/ui.tsx';
import { qs, useApi, type Analytics } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { periodRange } from '../../lib/place.ts';
import { useSession } from '../../lib/session.tsx';
import { AuditList, type AuditRow } from './AdminAudit.tsx';

interface Data { users: number; officers: number; disputes: number; flags: number; duplicates: number; areaRequests: number; recent: AuditRow[] }

export default function AdminHome() {
  const f = useFormat();
  const { meta } = useSession();
  const { get, patch } = useFilters();
  const { from, to } = periodRange(get);
  const o = useApi<Data>('/admin/overview', 60_000);
  const q = useApi<Analytics>(`/analytics${qs({ city: get('city'), areaId: get('areaId'), from, to })}`, 60_000);
  const keep = qs({ city: get('city'), areaId: get('areaId'), period: get('period'), from: get('from'), to: get('to') }).slice(1);
  const list = (extra = '') => `/admin/complaints?${[keep, extra].filter(Boolean).join('&')}`;
  const manage = [
    ['Departments', 'departments', meta?.departments.length], ['Categories', 'categories', meta?.categories.length], ['Cities and areas', 'areas', meta?.areas.length], ['Audit log', 'audit', null], ['System', 'system', null],
  ] as const;
  return (
    <>
      <PageHead title="Administration" action={<LinkButton to="/impact" variant="secondary">Open analytics</LinkButton>}>Decisions that need you, and what has happened across the platform.</PageHead>
      <Async q={o} loading={<BentoLoading />}>
        {(d) => (
          <Bento>
            <Tile at="12 12 8" pad={false} className="overflow-hidden">
              <h2 className="feature px-4 py-3.5 sm:px-5">Waiting for your decision</h2>
              <ul className="grid flex-1 gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                {([['Disputed repairs', d.disputes, 'disputes', 'A citizen says it is not fixed', Scale], ['False-report flags', d.flags, 'flags', 'A citizen says it is not real', Flag], ['Possible duplicates', d.duplicates, 'duplicates', 'Same category, same place', Copy], ['Unlisted areas', d.areaRequests, 'areas', 'A citizen asked to add one', MapPinned]] as const).map(([l, n, to, note, I]) => (
                  <li key={to} className="bg-surface"><Link to={`/admin/${to}`} className="flex h-full items-center justify-between gap-4 p-4 transition-colors hover:bg-hover sm:flex-col sm:items-start sm:px-5">
                    <span className="order-last flex items-center gap-2.5 sm:order-first"><I size={18} className={n > 0 ? 'text-wait-ink' : 'text-muted'} aria-hidden /><span className={cx('figure', n > 0 && 'text-wait-ink')}>{n}</span></span>
                    <span><span className="flex items-center gap-1.5 text-sm font-semibold">{l}<ArrowRight size={14} aria-hidden /></span><span className="mt-0.5 block text-xs text-muted">{note}</span></span>
                  </Link></li>
                ))}
              </ul>
            </Tile>
            <Tile at="12 12 4" tone="pine" pad={false} className="pin-corner overflow-hidden max-lg:flex-row!">
              {([['Citizens', d.users, '/admin/users?role=CITIZEN'], ['Officers', d.officers, '/admin/officers']] as const).map(([l, n, to]) => <Link key={l} to={to} className="flex flex-1 items-center justify-between gap-4 border-line px-4 py-3.5 transition-colors hover:bg-fg/10 max-lg:border-e max-lg:last:border-e-0 sm:px-5 lg:border-b lg:last:border-b-0 lg:last:pe-10"><span className="flex items-center gap-1.5 text-sm font-semibold">{l}<ArrowRight size={14} aria-hidden /></span><span className="figure">{n}</span></Link>)}
            </Tile>
          </Bento>
        )}
      </Async>
      <div className="rule mt-8 mb-3.5 flex flex-wrap items-center gap-2 pt-4">
        <h2 className="feature me-auto">{f.name(cityByKey(get('city')) ?? { name: 'All cities' })}</h2>
        <PeriodPick get={get} patch={patch} /><PlacePick get={get} patch={patch} />
        <ResetFilters on={['city', 'areaId', 'period'].some((k) => get(k))} onClick={() => patch({ city: '', areaId: '', period: '', from: '', to: '' })} />
      </div>
      <Async q={q} loading={<BentoLoading />}>
        {(a) => (
          <div className="settle grid gap-3" data-busy={q.loading && !q.data}>
            <Bento>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 lg:grid-cols-1 [&_.tile]:gap-1.5" style={{ '--s': 12, '--m': 12, '--l': 3 } as React.CSSProperties}>
                <StatTile label="Total reports" value={a.totals.total} to={list()} /><StatTile label="Open" icon={Hammer} cond="active" value={a.totals.open} />
                <StatTile label="Overdue" icon={AlarmClockOff} value={a.totals.overdue} cond={a.totals.overdue > 0 ? 'crit' : 'good'} /><StatTile label="Resolved" icon={CircleCheckBig} cond="good" value={a.totals.resolved} to={list('group=resolved')} />
              </div>
              <TrendFigure at="12 12 9" trend={a.trend} height={340} />
              <CategoryFigure at="12 12 7" categories={a.categories} />
              <HealthFigure at="12 12 5" title="Civic Health by city" sub="Current scores. They do not change with the period." items={cityRows(a.cities, f.name, (c) => `${c.unresolved} open of ${c.total}`)} />
              <PriorityFigure at="12 12 4" levels={a.priorities} />
              <DepartmentTable at="12 12 8" departments={a.departments} />
              <Tile at="12 12 8" pad={false} className="overflow-hidden">
                <div className="px-4 pt-4 sm:px-5"><TileHead title="Latest activity" sub="Across the whole platform" action={<Link to="/admin/audit" className="link inline-flex items-center gap-1 text-sm">Audit log<ArrowRight size={15} aria-hidden /></Link>} /></div>
                <AuditList items={o.data?.recent ?? []} />
              </Tile>
              <Tile at="12 12 4" tone="deep" pad={false} className="overflow-hidden">
                <h2 className="feature px-4 py-3.5 sm:px-5">Set up the platform</h2>
                <ul className="flex flex-1 flex-col">{manage.map(([l, to, n]) => <li key={to} className="flex-1 border-t border-line"><Link to={`/admin/${to}`} className="flex h-full min-h-11 items-center justify-between gap-4 px-4 text-sm font-semibold transition-colors hover:bg-hover sm:px-5">{l}{n ? <span className="tabular">{n}</span> : <ArrowRight size={15} aria-hidden />}</Link></li>)}</ul>
              </Tile>
            </Bento>
            <DemoNote demo={a.demoRecords} total={a.totals.total} />
          </div>
        )}
      </Async>
    </>
  );
}
