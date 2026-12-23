import { AlertTriangle, ArrowLeft, CheckCircle2, Flag, Link2, Link2Off, ShieldAlert, ThumbsDown, ThumbsUp, UserCheck } from 'lucide-react';
import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CLOSED, CONFIRMATION_WINDOW_DAYS, DAY, HAZARDS, STATUS_LABEL, VERIFICATIONS_NEEDED, type Status } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { OfficerActions } from '../components/OfficerActions.tsx';
import { DueLabel } from '../components/ReportRow.tsx';
import { Async, Button, DemoTag, Field, LinkButton, Modal, Notice, PhotoPicker, PriorityBadge, Skeleton, StatusBadge, cx, useMedia, useToast } from '../components/ui.tsx';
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

function Stepper({ c }: { c: Detail }) {
  const { t } = useI18n();
  if (c.status === 'REJECTED') return null;
  const order: Record<Status, number> = { PENDING: 0, VERIFIED: 1, ACCEPTED: 2, ASSIGNED: 2, REOPENED: 2, IN_PROGRESS: 3, AWAITING_CONFIRMATION: 4, DISPUTED: 4, RESOLVED: 5, RESOLVED_UNCONFIRMED: 5, REJECTED: 0 };
  const at = order[c.status];
  const labels = ['Reported', 'Verified', 'Accepted', 'In progress', 'Repair submitted', c.status === 'RESOLVED_UNCONFIRMED' ? 'Unconfirmed' : 'Confirmed'];
  // A report can be accepted before three neighbours confirm it; that step is then shown as skipped, not done.
  const skipped = (i: number) => i === 1 && at > 1 && !c.communityVerified;
  return (
    <ol className="grid grid-cols-6 gap-1.5" aria-label={t('Progress')}>
      {labels.map((l, i) => (
        <li key={l} aria-current={i === at ? 'step' : undefined}>
          <span className={cx('block h-1.5 rounded-full', skipped(i) ? 'bg-emerald/30' : i <= at ? 'bg-emerald' : 'bg-line-strong')} />
          <span className={cx('mt-1.5 hidden text-xs leading-snug sm:block', i === at ? 'font-semibold text-ink' : 'text-muted')}>{skipped(i) ? t('Not needed') : t(l)}</span>
        </li>
      ))}
    </ol>
  );
}

function Photos({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  const [open, setOpen] = useState<string | null>(null);
  const before = c.evidence.filter((e) => e.kind === 'REPORT');
  const after = c.evidence.filter((e) => e.kind === 'RESOLUTION' && e.round === c.resolutionRound);
  const other = c.evidence.filter((e) => !before.includes(e) && !after.includes(e));
  const label = { REPORT: 'Report', SUPPORT: 'Citizen evidence', PROGRESS: 'Work in progress', RESOLUTION: 'Earlier repair', DISPUTE: 'Still a problem' };
  const Big = ({ url, tag, sub }: { url: string; tag: string; sub: string }) => (
    <button type="button" onClick={() => setOpen(url)} className="group relative block w-full overflow-hidden rounded-xl border border-line bg-canvas " style={{ aspectRatio: after.length ? '4/3' : '16/9' }}>
      <img src={url} alt={`${tag}: ${c.title}`} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
      <span className="absolute start-3 bottom-3 rounded-lg bg-white/95 px-2.5 py-1 text-sm font-semibold shadow-sm">{tag} <span className="font-normal text-muted">{sub}</span></span>
    </button>
  );
  return (
    <>
      <div className={cx('grid gap-3', after.length > 0 && 'sm:grid-cols-2')}>
        {before[0] && <Big url={before[0].url} tag={after.length ? t('Before') : t('Reported')} sub={f.date(before[0].createdAt)} />}
        {after[0] && <Big url={after[0].url} tag={t('After')} sub={f.date(after[0].createdAt)} />}
      </div>
      {before.length + after.length + other.length > 2 || other.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2.5">
          {[...before.slice(1), ...after.slice(1), ...other].map((e) => <li key={e.id}><button type="button" onClick={() => setOpen(e.url)} className="text-start"><img src={e.url} alt="" className="size-20 rounded-lg border border-line object-cover" /><span className="mt-1 block max-w-20 text-xs leading-tight text-muted">{t(label[e.kind])}</span></button></li>)}
        </ul>
      ) : null}
      {open && <Modal title={t('Photo')} onClose={() => setOpen(null)} wide><img src={open} alt="" className="max-h-[70vh] w-full rounded-lg object-contain" /></Modal>}
    </>
  );
}

function PriorityCard({ c }: { c: Detail }) {
  const { t } = useI18n();
  const p = c.priority;
  return (
    <section className="panel p-5" aria-labelledby="prio">
      <div className="flex items-center justify-between gap-3"><h2 id="prio" className="font-semibold tracking-normal">{t('Priority')}</h2><PriorityBadge level={p.level} /></div>
      <p className="tnum mt-1 text-3xl font-semibold tracking-tight"><bdi dir="ltr">{p.score}<span className="text-base font-normal text-muted"> / 100</span></bdi></p>
      {p.override && <p className="mt-2 text-sm text-danger">{t('Raised to Critical because it is a safety hazard, whatever the score.')}</p>}
      <ul className="mt-4 grid gap-3">
        {p.factors.map((x) => (
          <li key={x.key}>
            <div className="flex justify-between gap-2 text-sm"><span><span className="font-medium">{t(x.label)}</span> <span dir="ltr" className="text-muted">({Math.round(x.weight * 100)}%)</span></span><span dir="ltr" className="tnum font-medium">+{x.points}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-emerald/12"><div className="h-full rounded-full bg-emerald" style={{ width: `${x.raw}%` }} /></div>
            <p className="mt-1 text-xs text-muted">{x.key === 'verification' ? t('{n} of 3 confirmations', { n: c.confirmations }) : x.key === 'age' ? t('{n} days', { n: parseInt(x.detail) }) : t(x.detail)}</p>
          </li>
        ))}
      </ul>
    </section>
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
  if (!user && !CLOSED.includes(c.status)) body = <><h2 className="font-semibold tracking-normal">{t('Have you seen this problem?')}</h2><p className="mt-1 text-muted">{t('Sign in to confirm it.')}</p><Link to="/login" state={{ from: loc.pathname }} className="link mt-3 inline-block">{t('Sign in')}</Link></>;
  else if (v.canVote)
    body = (
      <>
        <h2 className="text-lg">{t('Is it really fixed?')}</h2>
        <p className="mt-1 text-ink/75">{c.status === 'AWAITING_CONFIRMATION' && c.resolutionAt ? t('The department says yes. Please check by {date}.', { date: f.date(c.resolutionAt + CONFIRMATION_WINDOW_DAYS * DAY) }) : t('Please check and tell us.')}</p>
        <div className="mt-4 grid gap-2"><Button icon={ThumbsUp} onClick={() => open('yes')}>{t('Yes, it is fixed')}</Button><Button variant="secondary" icon={ThumbsDown} onClick={() => open('no')}>{t('No, not yet')}</Button></div>
      </>
    );
  else if (v.canVerify)
    body = (
      <>
        <h2 className="text-lg">{t('Have you seen this problem?')}</h2>
        <p className="mt-1 text-ink/75">{c.communityVerified ? t('It is already verified. More confirmations still help.') : t('{n} more confirmations will verify it.', { n: Math.max(0, VERIFICATIONS_NEEDED - c.confirmations) })}</p>
        <Button className="mt-4 w-full" icon={UserCheck} onClick={() => open('verify')}>{t('Yes, I confirm it')}</Button>
      </>
    );
  else if (v.isReporter) body = <><h2 className="font-semibold tracking-normal">{t('This is your report')}</h2><p className="mt-1 text-muted">{c.status === 'PENDING' ? t('You cannot confirm it yourself. Share the ID {ref} with neighbours.', { ref: c.ref }) : t('You will get a notification when something changes.')}</p></>;
  else if (v.verified) body = <p className="flex items-center gap-2 font-semibold text-emerald"><CheckCircle2 size={18} aria-hidden />{t('You confirmed this report')}</p>;
  else if (v.flagged) body = <p className="flex items-center gap-2 font-semibold text-warn"><Flag size={17} aria-hidden />{t('You flagged this report')}</p>;
  if (!body) return null;
  return (
    <section className={cx('rounded-2xl p-5', v.canVote ? 'border border-gold bg-cream' : v.canVerify ? 'border border-emerald/25 bg-mint' : 'panel')}>
      {body}
      {v.canFlag && <button type="button" onClick={() => open('flag')} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-danger"><Flag size={14} aria-hidden />{t('Report as false')}</button>}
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
    </section>
  );
}

function Ledger({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  const events = [...c.events].reverse();
  return (
    <section className="panel" aria-labelledby="ledger">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="ledger" className="text-lg">{t('Public record')}</h2>
        <span className={cx('inline-flex items-center gap-1.5 text-sm font-semibold', c.ledger.intact ? 'text-emerald' : 'text-danger')}>{c.ledger.intact ? <Link2 size={16} aria-hidden /> : <Link2Off size={16} aria-hidden />}{c.ledger.intact ? t('Unbroken: {n} linked entries', { n: c.ledger.entries }) : t('Broken: an entry was changed or removed')}</span>
      </div>
      <ol className="px-5 py-5">
        {events.map((e, i) => (
          <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
            {i < events.length - 1 && <span className="absolute start-[5px] top-4 bottom-0 w-px bg-line-strong" aria-hidden />}
            <span className={cx('relative mt-1.5 size-[11px] shrink-0 rounded-full border-2', e.to ? 'border-emerald bg-emerald' : 'border-line-strong bg-surface')} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t(EVENT[e.type] ?? e.type)}</p>
              {e.note && !['COMMUNITY_VERIFIED', 'SAFETY_ESCALATION', 'WINDOW_EXPIRED'].includes(e.type) && <p dir="auto" className="mt-0.5 break-words text-ink/80">{e.note}</p>}
              <p className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-muted"><span>{t(e.actor)}</span><span aria-hidden>·</span><span>{f.dateTime(e.createdAt)}</span>{e.to && e.from !== e.to && <><span aria-hidden>·</span><span>{t(STATUS_LABEL[e.to])}</span></>}<code dir="ltr" className="text-xs leading-5 text-[#7c867f]" title={t('Fingerprint of this entry')}>{e.hash}</code></p>
            </div>
          </li>
        ))}
      </ol>
      <p className="border-t border-line px-5 py-3 text-sm text-muted">{t('Each entry contains the fingerprint of the one before it, so past entries cannot be changed without breaking the chain.')}</p>
    </section>
  );
}

export default function ComplaintPage() {
  const { ref } = useParams();
  const { t } = useI18n();
  const f = useFormat();
  const { user, refreshUnread } = useSession();
  const nav = useNavigate();
  const loc = useLocation();
  const wide = useMedia('(min-width: 1024px)');
  const q = useApi<Detail>(`/complaints/${encodeURIComponent(ref!)}`);
  const update = (d: Detail) => { q.setData(d); refreshUnread(); };
  if (q.error?.status === 404) return <div className="container-page max-w-xl! py-10"><Notice tone="warn" title={t(q.error.message)} action={<LinkButton to="/explore" size="sm">{t('Search the Civic Grid')}</LinkButton>} /></div>;
  return (
    <Async q={q} loading={<div className={cx('grid gap-5', !user && 'container-page')}><Skeleton className="h-8 w-2/3" /><Skeleton className="h-80" /><Skeleton className="h-40" /></div>}>
      {(c) => (
        <div className={user ? '' : 'container-page'}>
          <button type="button" onClick={() => (loc.key !== 'default' ? nav(-1) : nav(user ? homeFor(user.role) : '/explore'))} className="link mb-4 inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t('Back')}</button>
          <header className="mb-6">
            <div className="flex flex-wrap items-center gap-2.5"><span dir="ltr" className="tnum font-semibold text-muted">{c.ref}</span><StatusBadge status={c.status} />{c.isDemo && <DemoTag />}<DueLabel c={c} /></div>
            <h1 dir="auto" className="mt-2.5 text-2xl sm:text-[2rem]">{c.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted"><CategoryIcon k={c.category.key} size={17} /><span>{f.name(c.category)}</span><span aria-hidden>·</span><span dir="auto">{c.address || t('Address not available')}</span><span aria-hidden>·</span><span>{t('Reported {when} by {who}', { when: f.ago(c.createdAt), who: `\u2068${c.reporter}\u2069` })}</span></p>
          </header>
          <div className="mb-7"><Stepper c={c} /></div>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="grid min-w-0 grid-cols-1 gap-6">
              {c.hazard && !CLOSED.includes(c.status) && <EmergencyNotice />}
              {c.status === 'REJECTED' && <Notice tone="warn" title={t('This report was rejected')}><bdi>{c.rejectReason}</bdi></Notice>}
              {c.status === 'RESOLVED_UNCONFIRMED' && <Notice tone="info" title={t('Resolved — Unconfirmed')}>{t('The department says this is fixed, but no citizen has confirmed it.')}</Notice>}
              {c.status === 'DISPUTED' && <Notice tone="danger" title={t('A citizen says this is not fixed')}>{t('An admin is reviewing it. If a second citizen agrees, the complaint reopens automatically.')}</Notice>}
              <Photos c={c} />
              <p dir="auto" className="max-w-[68ch] text-[1.05rem] whitespace-pre-line text-ink/90">{c.description}</p>
              <Ledger c={c} />
            </div>
            <aside className="grid gap-5 max-lg:order-first lg:sticky lg:top-24">
              {c.viewer.canManage ? <OfficerActions c={c} update={update} /> : <CitizenActions c={c} update={update} />}
              {c.duplicates.some((d) => d.status === 'OPEN') && <Duplicates c={c} update={update} />}
              {wide && <Side c={c} />}
            </aside>
            {!wide && <div className="grid min-w-0 gap-5"><Side c={c} /></div>}
          </div>
        </div>
      )}
    </Async>
  );
}

function Side({ c }: { c: Detail }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <>
      <PriorityCard c={c} />
      <section className="panel p-5">
        <h2 className="flex items-center justify-between font-semibold tracking-normal">{t('Community verification')}<span className="tnum text-muted">{c.confirmations}/{VERIFICATIONS_NEEDED}</span></h2>
        <div className="mt-3 flex gap-1.5" aria-hidden>{Array.from({ length: VERIFICATIONS_NEEDED }, (_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < c.confirmations ? 'bg-emerald' : 'bg-line-strong')} />)}</div>
        {c.verifications.length ? (
          <ul className="mt-4 grid gap-3 text-sm">{c.verifications.slice(-5).map((v) => <li key={v.id}><p><bdi className="font-semibold">{v.name}</bdi> <span className="text-muted">{f.ago(v.createdAt)}</span></p>{v.note && <p dir="auto" className="text-ink/80">{v.note}</p>}</li>)}</ul>
        ) : <p className="mt-3 text-sm text-muted">{t('Nobody has confirmed it yet.')}</p>}
        <p className="mt-4 border-t border-line pt-3 text-xs text-muted">{t('Prototype limit: one confirmation per account. Phone numbers are not verified yet.')}</p>
      </section>
      <section className="panel overflow-hidden">
        <Suspense fallback={<Skeleton className="h-44 rounded-none!" />}><PointMap lat={c.lat} lng={c.lng} pin={c} zoom={15} className="h-44 w-full" label={t('Location of the problem')} /></Suspense>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-5 text-sm [&_dt]:text-muted">
          <dt>{t('Coordinates')}</dt><dd dir="ltr" className="tnum rtl:text-end">{c.lat.toFixed(5)}, {c.lng.toFixed(5)}</dd>
          <dt>{t('Source')}</dt><dd>{c.locationSource === 'GPS' ? (c.accuracyM !== null ? t('GPS, accurate to about {n} m', { n: f.n(Math.round(c.accuracyM)) }) : t('GPS')) : c.locationSource === 'MANUAL' ? t('Set by hand on the map') : t('Demonstration location')}</dd>
          <dt>{t('Area')}</dt><dd>{c.area ? f.name(c.area) : t('Outside the mapped areas')}</dd>
          <dt>{t('Department')}</dt><dd>{t(c.department.name)}</dd>
          {c.worker && <><dt>{t('Field team')}</dt><dd>{c.worker}</dd></>}
          {c.dueAt && <><dt>{t('Deadline')}</dt><dd>{f.dateTime(c.dueAt)}</dd></>}
          {c.hazard && <><dt>{t('Hazard')}</dt><dd className="flex items-center gap-1 text-danger"><ShieldAlert size={15} aria-hidden />{t(HAZARDS.find((h) => h.value === c.hazard)?.label ?? '')}</dd></>}
        </dl>
      </section>
    </>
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
    <section className="rounded-2xl border border-gold/60 bg-cream p-5">
      <h2 className="flex items-center gap-2 font-semibold tracking-normal"><AlertTriangle size={17} aria-hidden />Possible duplicate</h2>
      {c.duplicates.filter((d) => d.status === 'OPEN').map((d) => (
        <div key={d.id} className="mt-3">
          <p><Link to={`/complaints/${d.ref}`} className="link">{d.ref}</Link> is {d.distanceM} m away in the same category.</p>
          <div className="mt-2.5 flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => setAsk(d)}>Close as duplicate</Button><Button size="sm" variant="ghost" onClick={() => decide(d.id, 'DISMISSED')}>Different problem</Button></div>
        </div>
      ))}
      {ask && <Modal title="Close as a duplicate?" onClose={() => setAsk(null)} footer={<><Button variant="ghost" onClick={() => setAsk(null)}>Cancel</Button><Button variant="danger" onClick={() => decide(ask.id, 'CONFIRMED')}>Close {c.ref}</Button></>}><p>{c.ref} will be closed and its reporter will be pointed to {ask.ref}. The record stays public.</p></Modal>}
    </section>
  );
}
