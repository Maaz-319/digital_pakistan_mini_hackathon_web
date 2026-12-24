import { AlarmClockOff, ArrowRight, CircleCheckBig, ClipboardCheck, Hammer, Hourglass, PackageCheck, ScanEye, Siren, Timer, UserRoundCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriorityFigure, TrendFigure } from '../../components/charts.tsx';
import { ReportRow } from '../../components/ReportRow.tsx';
import { Async, Bento, BentoLoading, Counter, DemoNote, Empty, LinkButton, PageHead, Tile, TileHead, cx } from '../../components/ui.tsx';
import { useApi, type Complaint, type Department, type LevelCount, type Trend } from '../../lib/api.ts';
import { markOf, textOf } from '../../lib/conditions.ts';
import { useSession } from '../../lib/session.tsx';

interface Data {
  stats: { review: number; working: number; awaiting: number; completed: number; overdue: number; assignedToMe: number }; critical: number;
  queue: Complaint[]; recentlyResolved: Complaint[]; dueSoon: number; performance: Department | null; priorities: LevelCount[]; trend: Trend; demoRecords: number;
}
const More = ({ to, children }: { to: string; children: string }) => <Link to={to} className="link inline-flex items-center gap-1 text-sm whitespace-nowrap">{children}<ArrowRight size={15} aria-hidden /></Link>;
const VIEW = '/officer/complaints?view=';

/** The department's work as one connected line, from the inbox to closed. Each step opens its own table. */
function Pipeline({ s }: { s: Data['stats'] }) {
  const steps = [['Waiting for review', s.review, 'review', 'wait', Hourglass], ['Being worked on', s.working, 'working', 'active', Hammer], ['Citizens checking', s.awaiting, 'awaiting', 'wait', ScanEye], ['Closed', s.completed, 'completed', 'good', CircleCheckBig]] as const;
  return (
    <ol className="tile grid! grid-cols-2 gap-px overflow-hidden bg-line! lg:grid-cols-4" aria-label="Work by stage">
      {steps.map(([l, n, v, c, I], i) => (
        <li key={v} className="bg-surface">
          <Link to={`${VIEW}${v}`} className="group relative flex h-full flex-col gap-3 p-4 transition-colors hover:bg-hover sm:px-5">
            <span className="flex items-center gap-2 text-[0.8125rem] leading-snug font-semibold"><span className={cx('grid size-7 shrink-0 place-items-center rounded-[4px] text-inkblack', markOf[c])}><I size={15} aria-hidden /></span>{l}</span>
            <span className="figure"><Counter value={n} /></span>
            {i < 3 && <span className="absolute top-1/2 -end-3 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-[4px] border border-line-strong bg-canvas max-lg:hidden" aria-hidden><ArrowRight size={13} /></span>}
          </Link>
        </li>
      ))}
    </ol>
  );
}
/** On-time repairs against late ones, as one bar with both numbers written out. */
function Compliance({ d }: { d: Department }) {
  const n = d.onTime + d.late;
  return (
    <Tile at="12 12 4" className="justify-between gap-4">
      <TileHead title="Deadlines kept" sub="Finished repairs, against the deadline each one had" action={<More to="/impact">Compare</More>} />
      {n ? (
        <div>
          <p className="figure-lg">{d.onTimePct}%</p>
          <div className="mt-3.5 flex h-3.5 gap-[2px] overflow-hidden rounded-[2px]" aria-hidden>{d.onTime > 0 && <span className="anim-grow bg-good" style={{ flex: d.onTime }} />}{d.late > 0 && <span className="anim-grow hatch bg-crit" style={{ flex: d.late }} />}</div>
          <p className="tnum mt-2 flex justify-between text-[0.8125rem] font-semibold"><span className="text-good-ink">{d.onTime} on time</span><span className="text-crit-ink">{d.late} late</span></p>
        </div>
      ) : <p className="text-muted">No repair with a deadline has been finished yet.</p>}
      <dl className="grid grid-cols-2 gap-4 text-[0.8125rem] [&>div]:border-t [&>div]:border-line [&>div]:pt-2.5 [&_dd]:mt-0.5 [&_dd]:text-lg [&_dd]:font-semibold [&_dt]:text-muted">
        <div><dt>Average repair time</dt><dd>{d.avgDays === null ? '—' : `${d.avgDays} days`}</dd></div>
        <div><dt>Resolved so far</dt><dd>{d.resolved} of {d.total}</dd></div>
      </dl>
    </Tile>
  );
}

export default function OfficerHome() {
  const { user } = useSession();
  const q = useApi<Data>('/dashboard/officer', 60_000);
  return (
    <>
      <PageHead title={`${user!.department?.name} department`} action={<LinkButton to="/officer/complaints">All complaints</LinkButton>}>The most urgent work comes first. Safety hazards are always at the top.</PageHead>
      <Async q={q} loading={<BentoLoading />}>
        {(d) => {
          const now = [['Critical and open', d.critical, `${VIEW}open&priority=CRITICAL`, 'crit', Siren], ['Overdue', d.stats.overdue, `${VIEW}overdue`, 'crit', AlarmClockOff], ['Due within 2 days', d.dueSoon, `${VIEW}open&sort=due&dir=asc`, 'wait', Timer], ['My open cases', d.stats.assignedToMe, `${VIEW}mine`, 'active', UserRoundCheck]] as const;
          return (
            <div className="grid gap-3">
              <Pipeline s={d.stats} />
              <Bento>
                <Tile at="12 12 4" pad={false} className="overflow-hidden">
                  <h2 className="feature px-4 py-3.5 sm:px-5">Act on these first</h2>
                  <ul className="flex flex-1 flex-col">{now.map(([l, n, to, c, I]) => (
                    <li key={l} className="flex-1 border-t border-line"><Link to={to} className="flex h-full min-h-14 items-center gap-3 px-4 py-2 transition-colors hover:bg-hover sm:px-5"><I size={18} className={cx('shrink-0', n > 0 ? textOf[c] : 'text-muted')} aria-hidden /><span className="flex-1 text-sm font-semibold">{l}</span><span className={cx('figure', n > 0 && textOf[c])}>{n}</span></Link></li>
                  ))}</ul>
                </Tile>
                <Tile at="12 12 8" rows={2} pad={false} className="overflow-hidden">
                  <div className="px-4 pt-4 sm:px-5"><TileHead title="Priority queue" sub="Open work for your department, most urgent first" action={<More to={`${VIEW}open`}>Open the table</More>} /></div>
                  {d.queue.length ? <ul className="border-t border-line">{d.queue.slice(0, 6).map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul> : <Empty icon={ClipboardCheck} title="The queue is clear">New reports for your department will appear here.</Empty>}
                </Tile>
                {d.performance && <Compliance d={d.performance} />}
                <TrendFigure at="12 12 8" trend={d.trend} title="Reports and repairs in your department" />
                <PriorityFigure at="12 12 4" levels={d.priorities} />
                <Tile at="12 12 8" pad={false} className="overflow-hidden">
                  <div className="px-4 pt-4 sm:px-5"><TileHead title="Recently repaired" sub="Including repairs that citizens are still checking" action={<More to={`${VIEW}completed`}>All closed</More>} /></div>
                  {d.recentlyResolved.length ? <ul className="border-t border-line">{d.recentlyResolved.slice(0, 4).map((c) => <ReportRow key={c.ref} c={c} />)}</ul> : <Empty icon={PackageCheck} title="No repairs yet" />}
                </Tile>
              </Bento>
              {d.performance && <DemoNote demo={d.demoRecords} total={d.performance.total} />}
            </div>
          );
        }}
      </Async>
    </>
  );
}
