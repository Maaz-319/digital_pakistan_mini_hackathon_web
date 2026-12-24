import { ArrowRight, BadgeCheck, CheckCheck, CircleCheckBig, CircleX, CloudOff, FileText, Hammer, Hourglass, Plus, ScanEye } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cityByKey } from '../../../../shared/cities.ts';
import { CLOSED, GROUP_LABEL, type StatusGroup } from '../../../../shared/rules.ts';
import { CategoryIcon } from '../../components/CategoryIcon.tsx';
import { HealthPanel } from '../../components/HealthPanel.tsx';
import { Journey, stageNow, useStageCopy } from '../../components/Journey.tsx';
import { DueLabel, ReportRow } from '../../components/ReportRow.tsx';
import { Async, Bento, Counter, Empty, LinkButton, LoadingRows, Skeleton, Tile, TileHead, WhenVisible, cx } from '../../components/ui.tsx';
import { useApi, type AreaHealth, type Complaint, type MapItem, type Paged } from '../../lib/api.ts';
import { groupCond, markOf, textOf } from '../../lib/conditions.ts';
import { useFormat, useI18n } from '../../lib/i18n.tsx';
import { queued } from '../../lib/outbox.ts';
import { useSavedCity } from '../../lib/place.ts';
import { useSession } from '../../lib/session.tsx';

const CivicMap = lazy(() => import('../../components/CivicMap.tsx'));

type Counts = Record<StatusGroup | 'all', number>;
interface Data { counts: Counts; points: number; area: AreaHealth | null; awaitingYou: Complaint[]; needsConfirmation: Complaint[]; activity: { id: number; type: string; note: string; createdAt: number; ref: string; title: string }[] }
const ACTIVITY: Record<string, string> = {
  SUBMITTED: 'Submitted', CONFIRMED_BY_CITIZEN: 'A neighbour confirmed it', COMMUNITY_VERIFIED: 'Community verified', ACCEPTED: 'Accepted by the department', ASSIGNED: 'Assigned to a field team', WORK_STARTED: 'Work started', PROGRESS_NOTE: 'Progress update',
  RESOLUTION_SUBMITTED: 'Repair submitted with photo', FIX_CONFIRMED: 'Repair confirmed', FIX_REJECTED: 'Repair disputed', REOPENED: 'Complaint reopened', REJECTED: 'Rejected', WINDOW_EXPIRED: 'Closed as unconfirmed', DEADLINE_CHANGED: 'Deadline changed', SAFETY_ESCALATION: 'Sent to the department as a safety hazard',
};
/** The five groups in the colours of their condition. */
const STATES = (Object.keys(groupCond) as StatusGroup[]).map((g) => [g, groupCond[g]] as const);
const GROUP_ICON = { pending: Hourglass, verified: BadgeCheck, progress: Hammer, resolved: CircleCheckBig, rejected: CircleX };

const More = ({ to, children }: { to: string; children: string }) => <Link to={to} className="link inline-flex items-center gap-1 text-sm whitespace-nowrap">{children}<ArrowRight size={15} className="rtl:rotate-180" aria-hidden /></Link>;

export default function Dashboard() {
  const { t } = useI18n();
  const f = useFormat();
  const nav = useNavigate();
  const stageCopy = useStageCopy();
  const { user, meta, unread } = useSession();
  const { city: saved, home } = useSavedCity();
  const q = useApi<Data>('/dashboard/citizen', 60_000);
  const mine = useApi<Paged<Complaint>>('/complaints/mine?pageSize=4');
  const area = meta?.areas.find((a) => a.id === user?.area?.id);
  const own = user?.ownArea;
  const spot = area ?? own;
  // An area far from the twelve cities has no city, so its map shows every report instead of another city's.
  const city = own && !home ? null : cityByKey(home ?? saved ?? 'lahore')!;
  const map = useApi<{ items: MapItem[] }>(meta && `/complaints/map${city ? `?city=${city.key}` : ''}`);
  const [waiting, setWaiting] = useState(0);
  const { reload } = q;
  const { reload: reloadMine } = mine;
  const look = useCallback(() => { if (user) queued(user.id).then((x) => setWaiting(x.length)).catch(() => {}); }, [user]);
  useEffect(() => {
    look();
    const f = () => { look(); reload(); reloadMine(); };
    window.addEventListener('hs-sent', f);
    return () => window.removeEventListener('hs-sent', f);
  }, [look, reload, reloadMine]);
  // The newest report that is still moving. Its path is what people come back to check.
  const live = mine.data?.items.find((c) => !CLOSED.includes(c.status));
  return (
    <>
      {waiting > 0 && <div className="mb-3 flex items-center gap-3 rounded-[14px] bg-wait/14 neu-sm px-4 py-2.5 text-sm font-medium"><CloudOff size={18} aria-hidden /><span>{t('{n} saved reports are waiting for a connection.', { n: waiting })}</span></div>}
      <Async q={q} loading={<><h1 className="sr-only">{t('Dashboard')}</h1><LoadingRows rows={6} /></>}>
        {(d) => (
          <Bento>
            <Tile at="12 12 8" tone="pine" label={t('My reports')} className="pin-corner justify-between gap-6 sm:p-6!">
              <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                <div className="min-w-0"><h1 className="headline">{t('Assalam o Alaikum, {name}', { name: user!.name.split(' ')[0] })}</h1><p className="mt-1.5 max-w-md text-sm text-muted">{t('Here is what is happening with your reports and your area.')}</p></div>
                <p className="flex items-baseline gap-2.5"><span className="figure-lg"><Counter value={d.counts.all} /></span><span className="text-[0.8125rem] font-semibold">{t('reported by you')}</span></p>
              </div>
              <div>
                <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-inkblack/40" aria-hidden>{STATES.map(([g, c]) => d.counts[g] > 0 && <span key={g} className={cx('anim-grow h-full', markOf[c])} style={{ flex: d.counts[g] }} />)}</div>
                <ul className="mt-2.5 grid grid-cols-2 gap-1.5 min-[375px]:grid-cols-3 sm:grid-cols-5 sm:pe-6">
                  {STATES.map(([g, c]) => { const I = GROUP_ICON[g]; return <li key={g}><Link to={`/my-reports?group=${g}`} className="block h-full rounded-[14px] bg-inkblack/30 px-2.5 py-2.5 transition-colors hover:bg-inkblack/55"><span className="figure-sm block">{d.counts[g]}</span><span className={cx('mt-1 flex items-center gap-1.5 text-xs font-medium', textOf[c])}><I size={13} className="shrink-0" aria-hidden />{t(GROUP_LABEL[g])}</span></Link></li>; })}
                </ul>
              </div>
            </Tile>
            <Tile at="12 12 4" tone="plain" pad={false} label={t('Quick report')} className="overflow-hidden">
              <div className="px-4 py-3.5 sm:px-5"><h2 className="feature">{t('Seen a problem?')}</h2><p className="mt-0.5 text-[0.8125rem] text-muted">{t('Choose what it is and we will take you there.')}</p></div>
              <ul className="grid flex-1 grid-cols-2 gap-px border-t border-line bg-line">
                {(meta?.categories ?? []).slice(0, 5).map((c) => <li key={c.id} className="bg-surface"><Link to={`/report?category=${c.key}`} className="flex h-full min-h-13 items-center gap-2.5 px-4 py-2 text-[0.8125rem] leading-tight font-semibold transition-colors hover:bg-hover"><CategoryIcon k={c.key} size={18} className="shrink-0" />{f.name(c)}</Link></li>)}
                <li><Link to="/report" className="flex h-full min-h-13 items-center gap-2.5 bg-mark px-4 py-2 text-[0.8125rem] leading-tight font-semibold text-on-mark transition-colors hover:bg-mark-hover"><Plus size={18} className="shrink-0" aria-hidden />{t('Something else')}</Link></li>
              </ul>
            </Tile>
            {live && (
              <Tile at="12" label={t('Your latest open report')} className="gap-4">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2.5">
                  <div className="min-w-0"><h2 className="text-[0.8125rem] text-muted">{t('Your latest open report')}</h2><Link to={`/complaints/${live.ref}`} dir="auto" className="feature mt-0.5 block hover:underline">{live.title}</Link></div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><DueLabel c={live} /><LinkButton to={`/complaints/${live.ref}`} variant="secondary" size="sm">{t('Open full report')}</LinkButton></div>
                </div>
                <Journey at={stageNow(live.status)} status={live.status} stages={stageCopy(live)} />
              </Tile>
            )}
            {d.awaitingYou.length > 0 && (
              <Tile at="12" pad={false} className="overflow-hidden" label={t('Please check these repairs')}>
                <div className="flex items-center gap-2.5 border-b border-line bg-wait/12 px-4 py-3 sm:px-5"><ScanEye size={18} className="text-wait-ink" aria-hidden /><h2 className="feature">{t('Please check these repairs')}</h2></div>
                <ul>{d.awaitingYou.map((c) => <ReportRow key={c.ref} c={c} />)}</ul>
              </Tile>
            )}
            <Tile at="12 12 8" pad={false} className="overflow-hidden" label={t('Recent reports')}>
              <div className="px-4 pt-4 sm:px-5"><TileHead title={t('Your recent reports')} action={<More to="/my-reports">{t('Open the table')}</More>} /></div>
              <Async q={mine}>{(m) => m.items.length ? <ul className="border-t border-line">{m.items.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul> : <Empty icon={FileText} title={t('You have not reported anything yet')} action={<LinkButton to="/report" icon={Plus}>{t('Report an Issue')}</LinkButton>} />}</Async>
            </Tile>
            <Tile at="12 12 4" tone="plain" pad={false}>
              <div className="px-4 pt-4 sm:px-5"><TileHead title={t('Latest updates')} action={<More to="/notifications">{unread ? t('{n} unread', { n: unread }) : t('Notifications')}</More>} /></div>
              {d.activity.length ? (
                <ol className="flex flex-1 flex-col divide-y divide-line border-t border-line">{d.activity.slice(0, 5).map((e) => <li key={e.id} className="flex-1"><Link to={`/complaints/${e.ref}`} className="grid h-full grid-cols-[1fr_auto] content-center gap-x-4 px-4 py-2.5 text-[0.8125rem] transition-colors hover:bg-hover sm:px-5"><span className="font-semibold">{t(ACTIVITY[e.type] ?? 'Update')}</span><span className="text-muted">{f.ago(e.createdAt)}</span><span dir="auto" className="col-span-2 truncate text-fg/75">{e.title}</span></Link></li>)}</ol>
              ) : <p className="px-4 pb-4 text-sm text-muted sm:px-5">{t('Nothing yet')}</p>}
            </Tile>
            <Tile at="12 12 7" rows={2} pad={false} className="isolate min-h-[22rem] overflow-hidden" label={t('Preview of the Civic Grid')}>
              <div className="flex items-center justify-between gap-4 border-b border-line py-2.5 ps-4 pe-2.5 sm:ps-5"><h2 className="feature">{spot ? f.name(spot) : f.name(city!)}</h2><LinkButton to={city ? `/explore?city=${city.key}` : '/explore'} size="sm">{t('Open map')}</LinkButton></div>
              <div className="relative flex-1">
                <WhenVisible className="absolute inset-0" fallback={<Skeleton className="size-full" />}><Suspense fallback={<Skeleton className="size-full" />}>
                  {meta && <CivicMap items={map.data?.items ?? []} mode="both" wheel={false} hold={Boolean(spot)} fitKey={`${city?.key}${area?.id ?? own?.name ?? ''}`} focus={spot ? { lat: spot.lat, lng: spot.lng, zoom: 13 } : { ...city!, zoom: 12 }} onSelect={(r) => nav(`/complaints/${r}`)} className="size-full" label={t('Preview of the Civic Grid')} />}
                </Suspense></WhenVisible>
              </div>
            </Tile>
            {d.area ? <HealthPanel at="12 12 5" place={{ ...d.area, name: f.name(d.area) }} /> : (
              <Tile at="12 12 5" className="justify-between gap-5"><div><h2 className="feature">{t('Civic Health Score')}</h2><p className="mt-1 text-sm text-muted">{own ? (own.status === 'OPEN' ? t('{area} is not on the list yet. The administrator has your request, and a score can follow once it is added.', { area: own.name }) : t('{area} was not added to the list, so it has no score.', { area: own.name })) : t('You have not chosen a home area yet. Choose one to follow its score here.')}</p></div><div className="flex flex-wrap gap-2.5"><LinkButton to="/settings">{own ? t('Change home area') : t('Choose home area')}</LinkButton><LinkButton to="/impact" variant="secondary">{t('Compare scores')}</LinkButton></div></Tile>
            )}
            <Tile at="12 12 5" tone="corn" to="/contributions" className="flex-row! items-center justify-between gap-5">
              <span className="min-w-0"><span className="block font-semibold">{t('Contribution points')}</span><span className="mt-0.5 block text-[0.8125rem] text-muted">{t('Earned when neighbours or the department agree with you.')}</span></span>
              <span className="figure-lg"><Counter value={d.points} /></span>
            </Tile>
            <Tile at="12" pad={false} className="overflow-hidden" label={t('Can you confirm these?')}>
              <div className="px-4 py-3.5 sm:px-5"><h2 className="feature">{t('Can you confirm these?')}</h2><p className="mt-0.5 text-[0.8125rem] text-muted">{t('Reports by other citizens that need a second pair of eyes.')}</p></div>
              {d.needsConfirmation.length ? <ul className="border-t border-line">{d.needsConfirmation.map((c) => <ReportRow key={c.ref} c={c} />)}</ul> : <Empty icon={CheckCheck} title={t('Nothing needs you right now')} />}
            </Tile>
          </Bento>
        )}
      </Async>
    </>
  );
}
