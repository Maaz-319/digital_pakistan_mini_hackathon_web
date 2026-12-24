import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Flag, Link2, Link2Off, MapPin, ShieldAlert, ThumbsDown, ThumbsUp, UserCheck } from 'lucide-react';
import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { cityByKey } from '../../../shared/cities.ts';
import { CLOSED, CONFIRMATION_WINDOW_DAYS, DAY, HAZARDS, STATUS_LABEL, VERIFICATIONS_NEEDED } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { OfficerActions } from '../components/OfficerActions.tsx';
import { DueLabel } from '../components/ReportRow.tsx';
import { Journey, stageNow, useStageCopy } from '../components/Journey.tsx';
import { Async, Bento, Button, DemoTag, Field, LinkButton, Modal, Notice, PhotoPicker, PriorityBadge, Skeleton, StatusBadge, Tile, btn, cx, pad2, useToast } from '../components/ui.tsx';
import { ApiError, api, post, useApi, type Detail } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { toForm } from '../lib/outbox.ts';
import { homeFor, useSession } from '../lib/session.tsx';
import { EmergencyNotice } from './Report.tsx';

const PointMap = lazy(() => import('../components/PointMap.tsx'));

const EVENT: Record<string, string> = {
  SUBMITTED: 'Report submitted', SAFETY_ESCALATION: 'Sent to the department as a safety hazard', CONFIRMED_BY_CITIZEN: 'A citizen confirmed the problem', COMMUNITY_VERIFIED: 'Community verified',
  FLAGGED: 'Flagged as possibly false', FLAG_DISMISSED: 'Flag reviewed and dismissed', FLAG_UPHELD: 'Flag reviewed and upheld', ACCEPTED: 'Accepted by the department', REJECTED: 'Rejected', ASSIGNED: 'Assigned to a field team',
  WORK_STARTED: 'Work started', PROGRESS_NOTE: 'Progress update', DEADLINE_CHANGED: 'Deadline changed', RESOLUTION_SUBMITTED: 'Repair submitted with photo', FIX_CONFIRMED: 'A citizen confirmed the repair',
  FIX_REJECTED: 'A citizen said it is not fixed', REOPENED: 'Complaint reopened', DISPUTE_DISMISSED: 'Admin reviewed the dispute and accepted the repair', WINDOW_EXPIRED: 'Confirmation period ended without an answer', DUPLICATE_DISMISSED: 'Reviewed: not a duplicate',
};

function Photos({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  const [open, setOpen] = useState<string | null>(null);
  const before = c.evidence.filter((e) => e.kind === 'REPORT');
  const after = c.evidence.filter((e) => e.kind === 'RESOLUTION' && e.round === c.resolutionRound);
  const other = c.evidence.filter((e) => !before.includes(e) && !after.includes(e));
  const label = { REPORT: 'Report', SUPPORT: 'Citizen evidence', PROGRESS: 'Work in progress', RESOLUTION: 'Earlier repair', DISPUTE: 'Still a problem' };
  const Big = ({ url, tag, sub, fixed }: { url: string; tag: string; sub: string; fixed?: boolean }) => (
    <figure className="flex min-w-0 flex-col">
      <button type="button" onClick={() => setOpen(url)} aria-label={`${tag}: ${c.title}`} className="group relative block min-h-56 w-full flex-1 overflow-hidden bg-raised sm:min-h-72"><img src={url} alt={`${tag}: ${c.title}`} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.015]" /></button>
      <figcaption className="flex flex-wrap items-center gap-x-2.5 border-t border-line px-4 py-2 text-[0.8125rem]"><span className={cx('flex items-center gap-1.5 font-semibold', fixed && 'text-good-ink')}>{fixed && <CheckCircle2 size={15} aria-hidden />}{tag}</span><span className="text-muted">{sub}</span></figcaption>
    </figure>
  );
  return (
    <>
      <div className={cx('grid flex-1 gap-px bg-line [&>*]:bg-surface', after.length > 0 && 'sm:grid-cols-2')}>
        {before[0] && <Big url={before[0].url} tag={after.length ? t('Before') : t('Reported')} sub={f.date(before[0].createdAt)} />}
        {after[0] && <Big url={after[0].url} fixed tag={t('After')} sub={f.date(after[0].createdAt)} />}
      </div>
      {before.length + after.length + other.length > 2 || other.length > 0 ? (
        <ul className="flex flex-wrap gap-3 border-t border-line p-4">
          {[...before.slice(1), ...after.slice(1), ...other].map((e) => <li key={e.id}><button type="button" onClick={() => setOpen(e.url)} className="text-start"><img src={e.url} alt="" className="h-16 w-22 rounded-[10px] object-cover" /><span className="mt-1 block max-w-24 text-xs leading-tight text-muted">{t(label[e.kind])}</span></button></li>)}
        </ul>
      ) : null}
      {c.isDemo && <p className="border-t border-line px-4 py-2.5 text-xs text-muted">{t('Demo record: these are real photos of this kind of problem, but not of this place.')}</p>}
      {open && <Modal title={t('Photo')} onClose={() => setOpen(null)} wide><img src={open} alt="" className="max-h-[70vh] w-full object-contain" /></Modal>}
    </>
  );
}

/** Parts of a score are not conditions, so they use steps of the brand colours. */
const PARTS = ['var(--color-series)', '#5FA79E', '#CFC893', '#2F7F79', '#8FB8A8'];
function PriorityCard({ c }: { c: Detail }) {
  const { t } = useI18n();
  const p = c.priority;
  return (
    <Tile at="12 12 4" className={cx('justify-between gap-4', p.level === 'CRITICAL' && !CLOSED.includes(c.status) && 'ring-2 ring-crit/70')}>
      <div className="flex items-start justify-between gap-3"><h2 className="feature">{t('Priority')}</h2><PriorityBadge level={p.level} /></div>
      <div>
        <p className="figure-lg" dir="ltr">{p.score}<span className="text-sm font-normal tracking-normal text-muted"> / 100</span></p>
        {p.override && <p className="mt-2.5 rounded-[14px] bg-crit/14 px-3 py-2 text-[0.8125rem]">{t('Raised to Critical because it is a safety hazard, whatever the score.')}</p>}
      </div>
      {/* The factors laid end to end, so the bar is the score itself. */}
      <div>
        <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-fg/14" aria-hidden>{p.factors.map((x, i) => x.points > 0 && <span key={x.key} className="anim-grow h-full" style={{ width: `${x.points}%`, background: PARTS[i % 5] }} />)}</div>
        <ul className="mt-2">
          {p.factors.map((x, i) => (
            <li key={x.key} className="grid grid-cols-[0.5rem_1fr_auto] items-start gap-x-2.5 border-t border-line py-1.5 text-[0.8125rem] first:border-t-0">
              <span className="mt-1 h-3 w-1.5 rounded-full" style={{ background: PARTS[i % 5] }} aria-hidden />
              <span><span className="font-semibold">{t(x.label)}</span> <span dir="ltr" className="text-muted">({Math.round(x.weight * 100)}%)</span><span className="block text-xs text-muted">{x.key === 'verification' ? t('{n} of 3 confirmations', { n: c.confirmations }) : x.key === 'age' ? t('{n} days', { n: parseInt(x.detail) }) : t(x.detail)}</span></span>
              <span dir="ltr" className="tabular font-semibold">+{x.points}</span>
            </li>
          ))}
        </ul>
      </div>
    </Tile>
  );
}

function CitizenActions({ c, update }: { c: Detail; update: (d: Detail) => void }) {
  const { t } = useI18n();
  const { user } = useSession();
  const f = useFormat();
  const toast = useToast();
  const loc = useLocation();
  const [mode, setMode] = useState<'verify' | 'flag' | 'yes' | 'no' | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const open = (m: typeof mode) => { setMode(m); setText(''); setPhotos([]); setErr(null); };
  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const base = `/complaints/${c.ref}`;
      const d = mode === 'flag' ? await post<Detail>(`${base}/flag`, { reason: text })
        : mode === 'verify' ? await api<Detail>(`${base}/verify`, { method: 'POST', body: toForm({ note: text }, photos) })
        : await api<Detail>(`${base}/resolution-vote`, { method: 'POST', body: toForm({ vote: mode === 'yes' ? 'CONFIRM' : 'REJECT', comment: text }, photos) });
      update(d);
      toast(t(mode === 'flag' ? 'Thank you. An admin will review this report.' : mode === 'verify' ? 'Confirmed. Thank you for checking.' : mode === 'yes' ? 'Thank you. Your confirmation is recorded.' : 'Thank you. This will be looked at again.'));
      setMode(null);
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  const v = c.viewer;
  const M = {
    verify: ['Confirm this problem', 'Confirm only if you have seen it yourself.', 'Add a note', 'Confirm problem'],
    flag: ['Flag this report', 'Use this if the problem does not exist or the report is misleading. An admin will review it.', 'What is wrong with this report?', 'Send flag'],
    yes: ['Confirm the repair', 'Confirm only if you have checked that the problem is gone.', 'Add a note', 'Yes, it is fixed'],
    no: ['Not fixed yet', 'Tell the department what is still wrong. An admin will review it. If a second citizen agrees, the complaint reopens.', 'What is still wrong?', 'Send'],
  } as const;
  const m = mode && M[mode];
  let body: ReactNode = null;
  if (!user && !CLOSED.includes(c.status)) body = <><h2 className="feature">{t('Have you seen this problem?')}</h2><p className="mt-1.5 text-sm text-muted">{t('Sign in to confirm it.')}</p><Link to="/login" state={{ from: loc.pathname }} className={btn('primary', 'md', 'mt-4 self-start')}>{t('Sign in')}</Link></>;
  else if (v.canVote)
    body = (
      <>
        <h2 className="feature">{t('Is it really fixed?')}</h2>
        <p className="mt-1.5 text-sm text-muted">{c.status === 'AWAITING_CONFIRMATION' && c.resolutionAt ? t('The department says yes. Please check by {date}.', { date: f.date(c.resolutionAt + CONFIRMATION_WINDOW_DAYS * DAY) }) : t('Please check and tell us.')}</p>
        <div className="mt-4 grid gap-2"><Button size="lg" icon={ThumbsUp} onClick={() => open('yes')}>{t('Yes, it is fixed')}</Button><Button size="lg" variant="secondary" icon={ThumbsDown} onClick={() => open('no')}>{t('No, not yet')}</Button></div>
      </>
    );
  else if (v.canVerify)
    body = (
      <>
        <h2 className="feature">{t('Have you seen this problem?')}</h2>
        <p className="mt-1.5 text-sm text-muted">{c.communityVerified ? t('It is already verified. More confirmations still help.') : t('{n} more confirmations will verify it.', { n: Math.max(0, VERIFICATIONS_NEEDED - c.confirmations) })}</p>
        <Button size="lg" className="mt-4 w-full" icon={UserCheck} onClick={() => open('verify')}>{t('Yes, I confirm it')}</Button>
      </>
    );
  else if (v.isReporter) body = <><h2 className="feature">{t('This is your report')}</h2><p className="mt-1.5 text-sm text-muted">{c.status === 'PENDING' ? t('You cannot confirm it yourself. Share the ID {ref} with neighbours.', { ref: c.ref }) : t('You will get a notification when something changes.')}</p></>;
  else if (v.verified) body = <p className="flex items-center gap-2 font-semibold text-good-ink"><CheckCircle2 size={18} aria-hidden />{t('You confirmed this report')}</p>;
  else if (v.flagged) body = <p className="flex items-center gap-2 font-semibold text-wait-ink"><Flag size={17} aria-hidden />{t('You flagged this report')}</p>;
  if (!body) return null;
  return (
    <Tile at="12 12 4" tone={v.canVote ? 'corn' : 'pine'} className="max-lg:order-first">
      {body}
      {v.canFlag && <button type="button" onClick={() => open('flag')} className="mt-4 inline-flex items-center gap-1.5 self-start text-[0.8125rem] font-medium text-muted hover:text-crit-ink"><Flag size={14} aria-hidden />{t('Report as false')}</button>}
      {m && (
        <Modal title={t(m[0])} onClose={() => setMode(null)} footer={<><Button variant="ghost" onClick={() => setMode(null)}>{t('Cancel')}</Button><Button variant={mode === 'flag' || mode === 'no' ? 'danger' : 'primary'} busy={busy} onClick={send}>{t(m[3])}</Button></>}>
          <p className="mb-4 text-muted">{t(m[1])}</p>
          <div className="grid gap-4">
            {err && !Object.keys(err.fields).length && <Notice tone="danger" title={t(err.message)} />}
            <Field label={t(m[2])} optional={mode === 'verify' || mode === 'yes'} error={err?.fields.reason ?? err?.fields.comment ?? err?.fields.note}>{(p) => <textarea {...p} dir="auto" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
            {mode !== 'flag' && <PhotoPicker files={photos} onChange={setPhotos} label={t('Add your own photo')} optional error={err?.fields.photos} />}
          </div>
        </Modal>
      )}
    </Tile>
  );
}

function Ledger({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  const events = [...c.events].reverse();
  return (
    <Tile at="12 12 8" pad={false}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
        <h2 className="feature">{t('Public record')}</h2>
        <span className={cx('inline-flex items-center gap-2 rounded-[14px] px-3 py-1.5 text-[0.8125rem] font-semibold neu-sm', c.ledger.intact ? 'bg-good/12 text-good-ink' : 'bg-crit/14 text-crit-ink')}>{c.ledger.intact ? <Link2 size={16} aria-hidden /> : <Link2Off size={16} aria-hidden />}{c.ledger.intact ? t('Unbroken: {n} linked entries', { n: c.ledger.entries }) : t('Broken: an entry was changed or removed')}</span>
      </div>
      <ol>
        {events.map((e, i) => (
          <li key={e.id} className={cx('grid gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-sm sm:grid-cols-[1.75rem_1fr_auto] sm:px-5', i === 0 && 'bg-tint')}>
            <span className="tabular hidden leading-snug font-semibold text-muted sm:block" aria-hidden>{pad2(events.length - i)}</span>
            <div className="min-w-0">
              <p className="font-semibold">{t(EVENT[e.type] ?? e.type)}{e.to && e.from !== e.to && <span className="font-normal text-muted"> → {t(STATUS_LABEL[e.to])}</span>}</p>
              {e.note && !['COMMUNITY_VERIFIED', 'SAFETY_ESCALATION', 'WINDOW_EXPIRED'].includes(e.type) && <p dir="auto" className="mt-1 max-w-[62ch] break-words text-fg/80">{e.note}</p>}
            </div>
            <p className="text-[0.8125rem] text-muted sm:text-end"><span className="font-medium text-fg">{t(e.actor)}</span><span className="mx-1.5 sm:hidden" aria-hidden>·</span><span className="sm:block">{f.dateTime(e.createdAt)}</span><code dir="ltr" className="ms-2 text-xs sm:ms-0 sm:block" title={t('Fingerprint of this entry')}>{e.hash}</code></p>
          </li>
        ))}
      </ol>
      <p className="mt-auto border-t border-line px-4 py-3 text-xs text-muted sm:px-5">{t('Each entry contains the fingerprint of the one before it, so past entries cannot be changed without breaking the chain.')}</p>
    </Tile>
  );
}

/** How many tiles stand beside the photos: the priority always, then whatever this person can act on. */
function side(c: Detail, signedIn: boolean) {
  const v = c.viewer;
  const acts = v.canManage || v.canVote || v.canVerify || v.isReporter || v.verified || v.flagged || (!signedIn && !CLOSED.includes(c.status));
  return 1 + Number(acts) + Number(v.canManage && c.duplicates.some((d) => d.status === 'OPEN'));
}

export default function ComplaintPage() {
  const { ref } = useParams();
  const { t } = useI18n();
  const f = useFormat();
  const { user, refreshUnread } = useSession();
  const nav = useNavigate();
  const loc = useLocation();
  const stageCopy = useStageCopy();
  const q = useApi<Detail>(`/complaints/${encodeURIComponent(ref!)}`);
  const update = (d: Detail) => { q.setData(d); refreshUnread(); };
  if (q.error?.status === 404) return <div className="container-page max-w-xl! py-10"><Notice tone="warn" title={t(q.error.message)} action={<LinkButton to="/explore" size="sm">{t('Search the Civic Grid')}</LinkButton>} /></div>;
  return (
    <Async q={q} loading={<div className={cx('grid gap-5', !user && 'container-page')}><Skeleton className="h-8 w-2/3" /><Skeleton className="h-80" /><Skeleton className="h-40" /></div>}>
      {(c) => (
        <div className={user ? '' : 'container-page'}>
          <button type="button" onClick={() => (loc.key !== 'default' ? nav(-1) : nav(user ? homeFor(user.role) : '/explore'))} className="link mb-3 inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t('Back')}</button>
          <header className="mb-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5"><span dir="ltr" className="tnum font-semibold">{c.ref}</span><StatusBadge status={c.status} />{c.isDemo && <DemoTag />}<DueLabel c={c} /></div>
            <h1 dir="auto" className="headline mt-2.5 max-w-[40ch]">{c.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted"><CategoryIcon k={c.category.key} size={17} /><span>{f.name(c.category)}</span><span aria-hidden>·</span><span dir="auto">{c.address || t('Address not available')}</span><span aria-hidden>·</span><span>{t('Reported {when} by {who}', { when: f.ago(c.createdAt), who: `\u2068${c.reporter}\u2069` })}</span></p>
          </header>
          <div className="grid gap-6">
            {c.hazard && !CLOSED.includes(c.status) && <EmergencyNotice />}
            {c.status === 'REJECTED' && <Notice tone="danger" title={t('This report was rejected')}><bdi>{c.rejectReason}</bdi></Notice>}
            {c.status === 'RESOLVED_UNCONFIRMED' && <Notice tone="info" title={t('Resolved — Unconfirmed')}>{t('The department says this is fixed, but no citizen has confirmed it.')}</Notice>}
            {c.status === 'DISPUTED' && <Notice tone="warn" title={t('A citizen says this is not fixed')}>{t('An admin is reviewing it. If a second citizen agrees, the complaint reopens automatically.')}</Notice>}
            {c.status !== 'REJECTED' && <Tile as="div"><Journey at={stageNow(c.status)} status={c.status} stages={stageCopy(c)} /></Tile>}
            <Bento>
              <Tile at="12 12 8" rows={side(c, Boolean(user))} pad={false} className="overflow-hidden" label={t('Photos')}><Photos c={c} /></Tile>
              {c.viewer.canManage ? <OfficerActions c={c} update={update} /> : <CitizenActions c={c} update={update} />}
              {c.duplicates.some((d) => d.status === 'OPEN') && <Duplicates c={c} update={update} />}
              <PriorityCard c={c} />
              <Tile at="12 12 5" className="gap-2.5"><h2 className="feature">{t('What the citizen reported')}</h2><p dir="auto" className="max-w-[62ch] text-[0.9375rem] leading-relaxed whitespace-pre-line">{c.description}</p></Tile>
              <Place c={c} />
              <Ledger c={c} />
              <Verified c={c} />
            </Bento>
          </div>
        </div>
      )}
    </Async>
  );
}

function Verified({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <Tile at="12 12 4" tone="deep">
      <h2 className="feature">{t('Community verification')}</h2>
      <p className="mt-3 flex items-baseline gap-2.5"><bdi dir="ltr" className="figure">{c.confirmations}<span className="text-sm font-normal tracking-normal text-muted"> / {VERIFICATIONS_NEEDED}</span></bdi><span className={cx('text-[0.8125rem] font-semibold', c.communityVerified ? 'text-good-ink' : 'text-wait-ink')}>{c.communityVerified ? t('Verified') : t('confirmations so far')}</span></p>
      <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden>{Array.from({ length: VERIFICATIONS_NEEDED }, (_, i) => <span key={i} className={cx('grid h-8 place-items-center rounded-[10px]', i < c.confirmations ? 'bg-good text-inkblack neu-sm' : 'bg-raised neu-in-sm')}>{i < c.confirmations && <Check size={16} strokeWidth={3} />}</span>)}</div>
      {c.verifications.length ? (
        <ul className="mt-3 text-[0.8125rem]">{c.verifications.slice(-5).map((v) => <li key={v.id} className="border-t border-line py-2"><p className="flex justify-between gap-3"><bdi className="font-semibold">{v.name}</bdi> <span className="text-muted">{f.ago(v.createdAt)}</span></p>{v.note && <p dir="auto" className="mt-0.5 text-fg/80">{v.note}</p>}</li>)}</ul>
      ) : <p className="mt-3 text-sm text-muted">{t('Nobody has confirmed it yet.')}</p>}
      <p className="mt-auto border-t border-line pt-3 text-xs text-muted">{t('Prototype limit: one confirmation per account. Phone numbers are not verified yet.')}</p>
    </Tile>
  );
}

function Place({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  const city = cityByKey(c.city);
  return (
    <Tile at="12 12 7" pad={false} className="overflow-hidden sm:grid! sm:grid-cols-[1.25fr_1fr]" label={t('Location')}>
      <Suspense fallback={<Skeleton className="h-52 sm:h-full" />}><PointMap lat={c.lat} lng={c.lng} pin={c} zoom={15} className="h-52 w-full sm:h-full sm:min-h-64" label={t('Location of the problem')} /></Suspense>
      <div className="p-4 sm:p-5">
        <h2 className="feature">{t('Location and handling')}</h2>
        <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.8125rem] [&_dt]:text-muted">
          <dt>{t('Area')}</dt><dd>{c.area ? f.name(c.area) : t('Outside the mapped areas')}</dd>
          {city && <><dt>{t('City')}</dt><dd><Link to={`/explore?city=${city.key}`} className="link">{f.name(city)}</Link></dd></>}
          <dt>{t('Coordinates')}</dt><dd dir="ltr" className="tnum rtl:text-end">{c.lat.toFixed(5)}, {c.lng.toFixed(5)}</dd>
          <dt>{t('Source')}</dt><dd>{c.locationSource === 'GPS' ? (c.accuracyM !== null ? t('GPS, accurate to about {n} m', { n: f.n(Math.round(c.accuracyM)) }) : t('GPS')) : c.locationSource === 'MANUAL' ? t('Set by hand on the map') : t('Demonstration location')}</dd>
          <dt>{t('Department')}</dt><dd>{t(c.department.name)}</dd>
          {c.worker && <><dt>{t('Field team')}</dt><dd>{c.worker}</dd></>}
          {c.dueAt && <><dt>{t('Deadline')}</dt><dd>{f.dateTime(c.dueAt)}</dd></>}
          {c.hazard && <><dt>{t('Hazard')}</dt><dd className="flex items-center gap-1 font-semibold text-crit-ink"><ShieldAlert size={15} aria-hidden />{t(HAZARDS.find((h) => h.value === c.hazard)?.label ?? '')}</dd></>}
        </dl>
        <Link to={`/explore?id=${c.ref}`} className="link mt-3 inline-flex items-center gap-1.5 text-[0.8125rem]"><MapPin size={15} aria-hidden />{t('See it on the map')}</Link>
      </div>
    </Tile>
  );
}

function Duplicates({ c, update }: { c: Detail; update: (d: Detail) => void }) {
  const { user } = useSession();
  const toast = useToast();
  const [ask, setAsk] = useState<{ id: number; ref: string } | null>(null);
  const decide = (id: number, decision: string) =>
    post<Detail>(`/complaints/${c.ref}/duplicates/${id}`, { decision }).then((d) => { update(d); toast(decision === 'CONFIRMED' ? 'Closed as a duplicate.' : 'Marked as a separate problem.'); }).catch((e) => toast(e.message, 'danger')).finally(() => setAsk(null));
  if (!user || user.role === 'CITIZEN') return null;
  return (
    <Tile at="12 12 4" tone="deep">
      <h2 className="feature flex items-center gap-2"><AlertTriangle size={17} className="text-wait-ink" aria-hidden />Possible duplicate</h2>
      {c.duplicates.filter((d) => d.status === 'OPEN').map((d) => (
        <div key={d.id} className="mt-3">
          <p><Link to={`/complaints/${d.ref}`} className="link">{d.ref}</Link> is {d.distanceM} m away in the same category.</p>
          <div className="mt-2.5 flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => setAsk(d)}>Close as duplicate</Button><Button size="sm" variant="ghost" onClick={() => decide(d.id, 'DISMISSED')}>Different problem</Button></div>
        </div>
      ))}
      {ask && <Modal title="Close as a duplicate?" onClose={() => setAsk(null)} footer={<><Button variant="ghost" onClick={() => setAsk(null)}>Cancel</Button><Button variant="danger" onClick={() => decide(ask.id, 'CONFIRMED')}>Close {c.ref}</Button></>}><p>{c.ref} will be closed and its reporter will be pointed to {ask.ref}. The record stays public.</p></Modal>}
    </Tile>
  );
}
