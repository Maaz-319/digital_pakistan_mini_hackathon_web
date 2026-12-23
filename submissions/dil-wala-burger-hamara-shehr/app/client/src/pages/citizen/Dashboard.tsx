import { CheckCheck, CloudOff, FileText, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GROUP_LABEL, type StatusGroup } from '../../../../shared/rules.ts';
import { HealthPanel } from '../../components/HealthPanel.tsx';
import { ReportRow } from '../../components/ReportRow.tsx';
import { Async, Empty, LinkButton, LoadingRows, PageHead, Pager, StatStrip, Tabs } from '../../components/ui.tsx';
import { qs, useApi, type AreaHealth, type Complaint, type Paged } from '../../lib/api.ts';
import { useFormat, useI18n } from '../../lib/i18n.tsx';
import { queued } from '../../lib/outbox.ts';
import { useSession } from '../../lib/session.tsx';

type Counts = Record<StatusGroup | 'all', number>;
interface Data { counts: Counts; points: number; area: AreaHealth | null; awaitingYou: Complaint[]; needsConfirmation: Complaint[]; activity: { id: number; type: string; note: string; createdAt: number; ref: string; title: string }[] }
const ACTIVITY: Record<string, string> = {
  SUBMITTED: 'Submitted', CONFIRMED_BY_CITIZEN: 'A neighbour confirmed it', COMMUNITY_VERIFIED: 'Community verified', ACCEPTED: 'Accepted by the department', ASSIGNED: 'Assigned to a field team', WORK_STARTED: 'Work started', PROGRESS_NOTE: 'Progress update',
  RESOLUTION_SUBMITTED: 'Repair submitted with photo', FIX_CONFIRMED: 'Repair confirmed', FIX_REJECTED: 'Repair disputed', REOPENED: 'Complaint reopened', REJECTED: 'Rejected', WINDOW_EXPIRED: 'Closed as unconfirmed', DEADLINE_CHANGED: 'Deadline changed', SAFETY_ESCALATION: 'Sent to the department as a safety hazard',
};

/** The citizen's own reports with status filters. Shared by the dashboard and the full page. */
export function ReportList({ counts, pageSize = 6 }: { counts: Counts; pageSize?: number }) {
  const { t } = useI18n();
  const [group, setGroup] = useState<StatusGroup | 'all'>('all');
  const [page, setPage] = useState(1);
  const q = useApi<Paged<Complaint>>(`/complaints/mine${qs({ group: group === 'all' ? '' : group, page, pageSize })}`);
  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-line px-3 py-2"><Tabs label={t('Filter by status')} value={group} onChange={(g) => { setGroup(g); setPage(1); }} items={[{ key: 'all' as const, label: t('All'), count: counts.all }, ...(Object.keys(GROUP_LABEL) as StatusGroup[]).map((g) => ({ key: g, label: t(GROUP_LABEL[g]), count: counts[g] }))]} /></div>
      <Async q={q}>
        {(d) => d.items.length ? <><ul>{d.items.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul><Pager {...d} onPage={setPage} /></> : <Empty icon={FileText} title={group === 'all' ? t('You have not reported anything yet') : t('No reports with this status')} action={group === 'all' ? <LinkButton to="/report" icon={Plus}>{t('Report an Issue')}</LinkButton> : undefined} />}
      </Async>
    </section>
  );
}

export default function Dashboard() {
  const { t } = useI18n();
  const f = useFormat();
  const { user } = useSession();
  const q = useApi<Data>('/dashboard/citizen');
  const [waiting, setWaiting] = useState(0);
  const { reload } = q;
  const look = useCallback(() => { if (user) queued(user.id).then((x) => setWaiting(x.length)).catch(() => {}); }, [user]);
  useEffect(() => {
    look();
    const f = () => { look(); reload(); };
    window.addEventListener('hs-sent', f);
    return () => window.removeEventListener('hs-sent', f);
  }, [look, reload]);
  return (
    <>
      <PageHead title={t('Assalam o Alaikum, {name}', { name: user!.name.split(' ')[0] })}>{t('Here is what is happening with your reports and your area.')}</PageHead>
      {waiting > 0 && <div className="mb-5 flex items-center gap-3 rounded-xl bg-cream px-4 py-3 text-gold-ink"><CloudOff size={18} aria-hidden /><span>{t('{n} saved reports are waiting for a connection.', { n: waiting })}</span></div>}
      <Async q={q} loading={<LoadingRows rows={6} />}>
        {(d) => (
          <div className="grid grid-cols-1 gap-6">
            <StatStrip items={[
              { label: t('My reports'), value: d.counts.all }, { label: t('Pending'), value: d.counts.pending }, { label: t('Verified'), value: d.counts.verified }, { label: t('In progress'), value: d.counts.progress },
              { label: t('Resolved'), value: d.counts.resolved }, { label: t('Contribution points'), value: d.points, to: '/contributions' },
            ]} />
            {d.awaitingYou.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-gold bg-cream" aria-labelledby="await">
                <h2 id="await" className="flex items-center gap-2.5 px-5 pt-4 pb-3 text-lg"><CheckCheck size={20} className="text-gold-ink" aria-hidden />{t('Please check these repairs')}</h2>
                <ul className="bg-surface">{d.awaitingYou.map((c) => <ReportRow key={c.ref} c={c} />)}</ul>
              </section>
            )}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="grid min-w-0 grid-cols-1 gap-6">
                <div><h2 className="mb-3 text-lg">{t('My reports')}</h2><ReportList counts={d.counts} /></div>
                <div>
                  <h2 className="text-lg">{t('Can you confirm these?')}</h2>
                  <p className="mb-3 text-muted">{t('Reports by other citizens that need a second pair of eyes.')}</p>
                  <section className="panel overflow-hidden">{d.needsConfirmation.length ? <ul>{d.needsConfirmation.map((c) => <ReportRow key={c.ref} c={c} />)}</ul> : <Empty icon={CheckCheck} title={t('Nothing needs you right now')} />}</section>
                </div>
              </div>
              <div className="grid min-w-0 grid-cols-1 items-start gap-6 max-xl:md:grid-cols-2">
                {d.area ? <HealthPanel area={d.area} /> : <section className="panel p-5"><h2 className="font-semibold tracking-normal">{t('Civic Health Score')}</h2><p className="mt-1 text-muted">{t('You did not choose a home area. See the scores of all areas instead.')}</p><Link to="/impact" className="link mt-3 inline-block">{t('Civic Impact')}</Link></section>}
                <section className="panel p-5">
                  <h2 className="font-semibold tracking-normal">{t('Recent activity')}</h2>
                  {d.activity.length ? (
                    <ol className="mt-3 grid gap-3.5">{d.activity.map((e) => <li key={e.id} className="text-sm"><Link to={`/complaints/${e.ref}`} className="group block"><span className="font-semibold group-hover:text-emerald">{t(ACTIVITY[e.type] ?? 'Update')}</span><span dir="auto" className="block truncate text-ink/75">{e.title}</span><span className="text-muted"><span dir="ltr">{e.ref}</span> · {f.ago(e.createdAt)}</span></Link></li>)}</ol>
                  ) : <p className="mt-2 text-muted">{t('Nothing yet')}</p>}
                </section>
              </div>
            </div>
          </div>
        )}
      </Async>
    </>
  );
}
