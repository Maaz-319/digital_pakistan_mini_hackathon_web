import { Copy, Flag, Scale } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Status } from '../../../../shared/rules.ts';
import { Async, Button, Empty, Field, Modal, Notice, PageHead, StatusBadge, cx, useToast } from '../../components/ui.tsx';
import { ApiError, post, useApi, type Complaint } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';

type Tab = 'disputes' | 'flags' | 'duplicates';
interface Dispute extends Complaint { votes: { vote: string; comment: string; createdAt: number }[]; after: string | null }
interface FlagRow { id: number; ref: string; title: string; reason: string; createdAt: number; complaintStatus: Status; confirmations: number }
interface DupRow { id: number; ref: string; title: string; status: Status; otherRef: string; otherTitle: string; otherStatus: Status; distanceM: number }

const PAGE: Record<Tab, [string, string]> = {
  disputes: ['Disputes', 'A citizen says a repair is not real. Compare the photos and decide. Your reason goes on the public record.'],
  flags: ['False reports', 'Reports that a citizen says are not true. Check the evidence before you reject one. Your reason goes on the public record.'],
  duplicates: ['Duplicates', 'Reports in the same category and very close together. Closing one points its reporter to the other.'],
};

export default function AdminReview({ kind: tab }: { kind: Tab }) {
  const f = useFormat();
  const toast = useToast();
  const disputes = useApi<{ items: Dispute[] }>(tab === 'disputes' ? '/admin/disputes' : null);
  const flags = useApi<{ items: FlagRow[] }>(tab === 'flags' ? '/admin/flags' : null);
  const dups = useApi<{ items: DupRow[] }>(tab === 'duplicates' ? '/admin/duplicates' : null);
  const [ask, setAsk] = useState<{ title: string; text: string; button: string; danger?: boolean; note: boolean; send: (note: string) => Promise<unknown>; done: string } | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const open = (a: NonNullable<typeof ask>) => { setNote(''); setErr(null); setAsk(a); };
  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      await ask!.send(note);
      toast(ask!.done);
      setAsk(null);
      ({ disputes, flags, duplicates: dups })[tab].reload();
    } catch (e) { setErr(e as ApiError); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead title={PAGE[tab][0]}>{PAGE[tab][1]}</PageHead>
      {tab === 'disputes' && <Async q={disputes}>{(d) => d.items.length ? (
        <ul className="grid gap-6">{d.items.map((c) => (
          <li key={c.ref} className="tile overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5"><div><Link to={`/complaints/${c.ref}`} className="link text-sm">{c.ref}</Link><h2 dir="auto" className="feature mt-0.5">{c.title}</h2><p className="mt-0.5 text-[0.8125rem] text-muted">{c.department.name} · {c.address}</p></div><StatusBadge status={c.status} /></div>
            <div className="grid grid-cols-2 gap-px border-t border-line bg-line lg:grid-cols-3">
              {([['Before', c.photo], ['After', c.after]] as const).map(([l, u]) => u && <figure key={l} className="flex flex-col bg-surface"><img src={u} alt={`${l}: ${c.title}`} className="h-40 w-full flex-1 object-cover sm:h-60" /><figcaption className="border-t border-line px-4 py-2 text-[0.8125rem] font-semibold sm:px-5">{l === 'After' ? 'After, as the department reported it' : 'Before'}</figcaption></figure>)}
              <div className="col-span-2 flex flex-col bg-surface p-4 sm:p-5 lg:col-span-1">{c.votes.map((v) => <blockquote key={v.createdAt} className="mb-4"><p className={cx('text-[0.8125rem] font-semibold', v.vote === 'REJECT' ? 'text-crit-ink' : 'text-good-ink')}>{v.vote === 'REJECT' ? 'Not fixed' : 'Fixed'} <span className="font-normal text-muted">{f.ago(v.createdAt)}</span></p><p dir="auto" className="mt-1 text-sm">{v.comment}</p></blockquote>)}
                <div className="mt-auto flex flex-wrap gap-2">
                  <Button onClick={() => open({ title: `Reopen ${c.ref}?`, text: 'The complaint goes back to the department with a new deadline.', button: 'Reopen complaint', note: true, send: (n) => post(`/admin/disputes/${c.ref}`, { decision: 'REOPEN', note: n }), done: 'Complaint reopened.' })}>Reopen</Button>
                  <Button variant="secondary" onClick={() => open({ title: `Accept the repair for ${c.ref}?`, text: 'It closes as “Resolved — Unconfirmed”, because a citizen did not agree.', button: 'Accept repair', note: true, send: (n) => post(`/admin/disputes/${c.ref}`, { decision: 'ACCEPT_FIX', note: n }), done: 'Repair accepted.' })}>Accept repair</Button>
                </div>
              </div>
            </div>
          </li>
        ))}</ul>
      ) : <div className="panel"><Empty icon={Scale} title="No disputed repairs" /></div>}</Async>}
      {tab === 'flags' && <Async q={flags}>{(d) => d.items.length ? (
        <ul className="grid gap-6">{d.items.map((x) => (
          <li key={x.id} className="tile flex-row! flex-wrap items-end gap-4 p-4 sm:p-5">
            <div className="min-w-0 flex-1 basis-72"><p className="flex flex-wrap items-center gap-2.5"><Link to={`/complaints/${x.ref}`} className="link">{x.ref}</Link><StatusBadge status={x.complaintStatus} /><span className="text-sm text-muted">{x.confirmations} {x.confirmations === 1 ? 'confirmation' : 'confirmations'}</span></p><p dir="auto" className="feature mt-2">{x.title}</p><p dir="auto" className="amaranth-regular-italic mt-1.5 max-w-[60ch] text-base leading-snug">“{x.reason}”</p><p className="mt-1 text-xs text-muted">Flagged {f.ago(x.createdAt)}</p></div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => open({ title: 'Dismiss this flag?', text: `${x.ref} stays open.`, button: 'Dismiss flag', note: true, send: (n) => post(`/admin/flags/${x.id}`, { decision: 'DISMISSED', note: n }), done: 'Flag dismissed.' })}>Dismiss flag</Button>
              <Button size="sm" variant="danger" onClick={() => open({ title: `Reject ${x.ref} as false?`, text: 'The report closes as rejected and the reporter sees your reason.', button: 'Reject report', danger: true, note: true, send: (n) => post(`/admin/flags/${x.id}`, { decision: 'UPHELD', note: n }), done: 'Report rejected.' })}>Reject report</Button>
            </div>
          </li>
        ))}</ul>
      ) : <div className="panel"><Empty icon={Flag} title="No open flags" /></div>}</Async>}
      {tab === 'duplicates' && <Async q={dups}>{(d) => d.items.length ? (
        <ul className="grid gap-6">{d.items.map((x) => (
          <li key={x.id} className="tile flex-row! flex-wrap items-end gap-4 p-4 sm:p-5">
            <div className="grid min-w-0 flex-1 basis-96 gap-4 sm:grid-cols-2">
              {([['Newer report', x.ref, x.title, x.status], ['Existing report', x.otherRef, x.otherTitle, x.otherStatus]] as const).map(([l, r, t, s]) => <div key={l} className="rule pt-3"><p className="flex justify-between gap-3 text-sm"><span className="text-muted">{l}</span><Link to={`/complaints/${r}`} className="link">{r}</Link></p><p dir="auto" className="mt-1.5 leading-snug font-semibold">{t}</p><div className="mt-2"><StatusBadge status={s} /></div></div>)}
              <p className="text-sm text-muted sm:col-span-2">Same category, {x.distanceM} m apart</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => open({ title: 'Keep both reports?', text: 'They will be treated as two separate problems.', button: 'Keep both', note: false, send: () => post(`/complaints/${x.ref}/duplicates/${x.id}`, { decision: 'DISMISSED' }), done: 'Marked as separate problems.' })}>Keep both</Button>
              <Button size="sm" variant="danger" onClick={() => open({ title: `Close ${x.ref} as a duplicate?`, text: `Its reporter will be pointed to ${x.otherRef}. The record stays public.`, button: 'Close duplicate', danger: true, note: false, send: () => post(`/complaints/${x.ref}/duplicates/${x.id}`, { decision: 'CONFIRMED' }), done: 'Duplicate closed.' })}>Close newer</Button>
            </div>
          </li>
        ))}</ul>
      ) : <div className="panel"><Empty icon={Copy} title="No possible duplicates" /></div>}</Async>}
      {ask && (
        <Modal title={ask.title} onClose={() => setAsk(null)} footer={<><Button variant="ghost" onClick={() => setAsk(null)}>Cancel</Button><Button variant={ask.danger ? 'danger' : 'primary'} busy={busy} onClick={send}>{ask.button}</Button></>}>
          <p className="mb-4 text-muted">{ask.text}</p>
          {err && !err.fields.note && <div className="mb-4"><Notice tone="danger" title={err.message} /></div>}
          {ask.note && <Field label="Reason" error={err?.fields.note}>{(x) => <textarea {...x} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>}
        </Modal>
      )}
    </>
  );
}
