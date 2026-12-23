import { Copy, Flag, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Async, DemoTag, LinkButton, LoadingRows, PageHead, StatStrip, cx } from '../../components/ui.tsx';
import { useApi, type Analytics } from '../../lib/api.ts';
import { AuditList, type AuditRow } from './AdminAudit.tsx';

interface Data extends Pick<Analytics, 'totals' | 'departments' | 'demoRecords'> { users: number; officers: number; disputes: number; flags: number; duplicates: number; recent: AuditRow[] }

export default function AdminHome() {
  const q = useApi<Data>('/admin/overview');
  return (
    <>
      <PageHead title="Administration" action={<LinkButton to="/impact" variant="secondary">Open analytics</LinkButton>}>Decisions that need you, and what has happened across the platform.</PageHead>
      <Async q={q} loading={<LoadingRows rows={6} />}>
        {(d) => (
          <div className="grid grid-cols-1 gap-6">
            <section aria-label="Waiting for a decision" className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
              {([[Scale, 'Disputed repairs', d.disputes, 'disputes'], [Flag, 'False-report flags', d.flags, 'flags'], [Copy, 'Possible duplicates', d.duplicates, 'duplicates']] as const).map(([I, l, n, tab]) => (
                <Link key={tab} to={`/admin/review?tab=${tab}`} className="flex items-center gap-4 bg-surface p-5 hover:bg-canvas/70">
                  <span className={cx('grid size-11 place-items-center rounded-xl', n ? 'bg-cream text-gold-ink' : 'bg-mint text-emerald')}><I size={20} aria-hidden /></span>
                  <span><span className="tnum block text-2xl leading-tight font-semibold">{n}</span><span className="text-muted">{l}</span></span>
                </Link>
              ))}
            </section>
            <StatStrip items={[
              { label: 'Total reports', value: d.totals.total, to: '/admin/complaints' }, { label: 'Open', value: d.totals.open }, { label: 'Resolved', value: d.totals.resolved }, { label: 'Rejected', value: d.totals.rejected, to: '/admin/complaints?group=rejected' },
              { label: 'Citizens', value: d.users, to: '/admin/users?role=CITIZEN' }, { label: 'Officers', value: d.officers, to: '/admin/users?role=OFFICER' },
            ]} />
            <div className="grid items-start gap-6 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <section className="panel overflow-hidden">
                <h2 className="px-5 pt-4 pb-3 text-lg">Departments</h2>
                <div className="overflow-x-auto"><table className="w-full text-sm">
                  <thead><tr className="border-y border-line text-muted [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium [&_th]:first:ps-5 [&_th]:last:pe-5"><th className="text-start">Name</th><th className="text-end">Open</th><th className="text-end">Overdue</th><th className="text-end">On time</th></tr></thead>
                  <tbody>{d.departments.map((x) => <tr key={x.id} className="border-b border-line last:border-0 [&_td]:px-3 [&_td]:py-2.5 [&_td]:first:ps-5 [&_td]:last:pe-5"><td className="font-medium">{x.name}</td><td className="tnum text-end">{x.open}</td><td className={cx('tnum text-end', x.overdue > 0 && 'font-semibold text-danger')}>{x.overdue}</td><td className="tnum text-end">{x.onTimePct === null ? '—' : `${x.onTimePct}%`}</td></tr>)}</tbody>
                </table></div>
              </section>
              <section className="panel overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-4 pb-3"><h2 className="text-lg">Latest activity</h2><Link to="/admin/audit" className="link text-sm">Audit log</Link></div>
                <AuditList items={d.recent} />
              </section>
            </div>
            {d.demoRecords > 0 && <p className="flex items-center gap-2.5 text-sm text-muted"><DemoTag>Demonstration data</DemoTag>{d.demoRecords} of {d.totals.total} reports are fictional examples.</p>}
          </div>
        )}
      </Async>
    </>
  );
}
