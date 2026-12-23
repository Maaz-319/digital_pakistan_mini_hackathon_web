import { AlertTriangle, ClipboardCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReportRow } from '../../components/ReportRow.tsx';
import { Async, Empty, LinkButton, LoadingRows, PageHead, StatStrip } from '../../components/ui.tsx';
import { useApi, type Complaint, type Department } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';

interface Data { stats: { review: number; working: number; awaiting: number; completed: number; overdue: number; assignedToMe: number }; queue: Complaint[]; dueSoon: number; performance: Department | null }

export default function OfficerHome() {
  const { user } = useSession();
  const q = useApi<Data>('/dashboard/officer');
  return (
    <>
      <PageHead title={`${user!.department?.name} department`} action={<LinkButton to="/officer/complaints" variant="secondary">All complaints</LinkButton>}>The most urgent work comes first. Safety hazards are always at the top.</PageHead>
      <Async q={q} loading={<LoadingRows rows={6} />}>
        {(d) => (
          <div className="grid grid-cols-1 gap-6">
            <StatStrip items={[
              { label: 'Waiting for review', value: d.stats.review, to: '/officer/complaints?view=review' }, { label: 'Being worked on', value: d.stats.working, to: '/officer/complaints?view=working' }, { label: 'My open cases', value: d.stats.assignedToMe, to: '/officer/complaints?view=mine' },
              { label: 'Citizens checking', value: d.stats.awaiting, to: '/officer/complaints?view=awaiting' }, { label: 'Resolved', value: d.stats.completed, to: '/officer/complaints?view=completed' }, { label: 'Overdue', value: d.stats.overdue, tone: d.stats.overdue ? 'danger' : undefined, to: '/officer/complaints?view=overdue' },
            ]} />
            {d.stats.overdue > 0 && <Link to="/officer/complaints?view=overdue" className="flex items-center gap-3 rounded-xl bg-danger-soft px-4 py-3 font-medium text-danger hover:underline"><AlertTriangle size={18} aria-hidden />{d.stats.overdue} {d.stats.overdue === 1 ? 'complaint is' : 'complaints are'} past the deadline.{d.dueSoon > 0 && ` ${d.dueSoon} more due within 2 days.`}</Link>}
            <div className="grid items-start gap-6 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_20rem]">
              <section className="panel overflow-hidden">
                <h2 className="border-b border-line px-5 py-4 text-lg">Priority queue</h2>
                {d.queue.length ? <ul>{d.queue.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul> : <Empty icon={ClipboardCheck} title="The queue is clear">New reports for your department will appear here.</Empty>}
              </section>
              {d.performance && (
                <section className="panel p-5">
                  <h2 className="text-lg">Department performance</h2>
                  <dl className="mt-3 grid divide-y divide-line [&>div]:flex [&>div]:justify-between [&>div]:py-2.5 [&_dd]:font-semibold [&_dt]:text-muted">
                    <div><dt>Repairs on time</dt><dd className="tnum">{d.performance.onTimePct === null ? 'No data' : `${d.performance.onTimePct}%`}</dd></div>
                    <div><dt>Average days to resolve</dt><dd className="tnum">{d.performance.avgDays ?? 'No data'}</dd></div>
                    <div><dt>Resolved</dt><dd className="tnum">{d.performance.resolved} of {d.performance.total}</dd></div>
                  </dl>
                  <Link to="/impact" className="link mt-3 inline-block text-sm">Compare departments</Link>
                </section>
              )}
            </div>
          </div>
        )}
      </Async>
    </>
  );
}
