import { CalendarClock, Check, HardHat, MessageSquarePlus, PackageCheck, X } from 'lucide-react';
import { useState } from 'react';
import { CONFIRMATION_WINDOW_DAYS, DAY } from '../../../shared/rules.ts';
import { ApiError, api, post, useApi, type Detail } from '../lib/api.ts';
import { toForm } from '../lib/outbox.ts';
import { Button, Field, Modal, Notice, PhotoPicker, useToast } from './ui.tsx';

type Action = 'accept' | 'reject' | 'assign' | 'progress' | 'deadline' | 'resolve';
const COPY: Record<Action, { title: string; button: string; done: string }> = {
  accept: { title: 'Accept this complaint', button: 'Accept complaint', done: 'Complaint accepted.' },
  reject: { title: 'Reject this complaint', button: 'Reject complaint', done: 'Complaint rejected. The citizen can read your reason.' },
  assign: { title: 'Assign a field team', button: 'Assign team', done: 'Field team assigned.' },
  progress: { title: 'Add a progress update', button: 'Post update', done: 'Progress update posted.' },
  deadline: { title: 'Change the deadline', button: 'Save deadline', done: 'Deadline changed.' },
  resolve: { title: 'Submit the finished repair', button: 'Submit repair', done: 'Repair submitted. Citizens will now check it.' },
};
const NEXT: Partial<Record<Detail['status'], { text: string; main: Action; others: Action[] }>> = {
  PENDING: { text: 'Not yet verified by the community. Check the evidence, then accept or reject.', main: 'accept', others: ['reject'] },
  VERIFIED: { text: 'Verified by the community. Accept it to start work, or reject it with a reason.', main: 'accept', others: ['reject'] },
  ACCEPTED: { text: 'Choose who will do the work.', main: 'assign', others: ['deadline', 'reject'] },
  ASSIGNED: { text: 'Post an update when work starts, or submit the repair if it is done.', main: 'progress', others: ['resolve', 'assign', 'deadline'] },
  IN_PROGRESS: { text: 'Submit a photo of the finished repair when it is done.', main: 'resolve', others: ['progress', 'assign', 'deadline'] },
  REOPENED: { text: 'Citizens said the problem is not fixed. Assign a team again.', main: 'assign', others: ['deadline'] },
};
const ICON = { accept: Check, reject: X, assign: HardHat, progress: MessageSquarePlus, deadline: CalendarClock, resolve: PackageCheck };
const LABEL: Record<Action, string> = { accept: 'Accept', reject: 'Reject', assign: 'Assign team', progress: 'Add update', deadline: 'Change deadline', resolve: 'Submit repair' };

export function OfficerActions({ c, update }: { c: Detail; update: (d: Detail) => void }) {
  const toast = useToast();
  const [act, setAct] = useState<Action | null>(null);
  const [text, setText] = useState('');
  const [worker, setWorker] = useState('');
  const [date, setDate] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const workers = useApi<{ items: { id: number; name: string; load: number }[] }>(act === 'assign' ? '/officer/workers' : null);
  const next = NEXT[c.status];
  const open = (a: Action) => { setAct(a); setText(''); setWorker(''); setPhotos([]); setErr(null); setDate(new Date((c.dueAt && c.dueAt > Date.now() ? c.dueAt : Date.now()) + DAY).toISOString().slice(0, 10)); };
  const send = async () => {
    setBusy(true);
    setErr(null);
    const base = `/complaints/${c.ref}/${act}`;
    try {
      const d = act === 'accept' ? await post<Detail>(base, { note: text }) : act === 'reject' ? await post<Detail>(base, { reason: text })
        : act === 'assign' ? await post<Detail>(base, { workerId: Number(worker) || undefined })
        : act === 'deadline' ? await post<Detail>(base, { dueAt: new Date(`${date}T23:59:00+05:00`).getTime() || undefined, reason: text })
        : await api<Detail>(base, { method: 'POST', body: toForm({ note: text }, photos) });
      update(d);
      toast(COPY[act!].done);
      setAct(null);
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  const e = err?.fields ?? {};
  return (
    <section className="rounded-2xl border border-emerald/25 bg-mint p-5">
      <h2 className="text-lg">Department actions</h2>
      {next ? (
        <>
          <p className="mt-1 text-ink/75">{next.text}</p>
          <div className="mt-4 grid gap-2">
            <Button icon={ICON[next.main]} onClick={() => open(next.main)}>{LABEL[next.main]}</Button>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(8.2rem,1fr))] gap-2">{next.others.map((a) => <Button key={a} variant="secondary" size="sm" icon={ICON[a]} onClick={() => open(a)}>{LABEL[a]}</Button>)}</div>
          </div>
        </>
      ) : (
        <p className="mt-1 text-ink/75">{c.status === 'AWAITING_CONFIRMATION' ? `Waiting for citizens to check the repair. You cannot close it yourself. It becomes “Unconfirmed” after ${CONFIRMATION_WINDOW_DAYS} days without an answer.` : c.status === 'DISPUTED' ? 'A citizen says it is not fixed. An admin is reviewing it.' : 'This complaint is closed. Its record stays public.'}</p>
      )}
      {act && (
        <Modal title={COPY[act].title} onClose={() => setAct(null)} footer={<><Button variant="ghost" onClick={() => setAct(null)}>Cancel</Button><Button variant={act === 'reject' ? 'danger' : 'primary'} busy={busy} onClick={send}>{COPY[act].button}</Button></>}>
          <div className="grid gap-4">
            {err && !Object.keys(e).length && <Notice tone="danger" title={err.message} />}
            {act === 'accept' && <Field label="Note for the public record" optional error={e.note}>{(p) => <textarea {...p} rows={3} maxLength={500} value={text} onChange={(x) => setText(x.target.value)} />}</Field>}
            {act === 'reject' && <Field label="Reason" error={e.reason} hint="Public. Explain it so the citizen understands.">{(p) => <textarea {...p} rows={4} maxLength={500} value={text} onChange={(x) => setText(x.target.value)} />}</Field>}
            {act === 'assign' && <Field label="Field team" error={e.workerId}>{(p) => <select {...p} value={worker} onChange={(x) => setWorker(x.target.value)}><option value="">Choose a team</option>{workers.data?.items.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.load} active)</option>)}</select>}</Field>}
            {act === 'deadline' && <><Field label="New deadline" error={e.dueAt}>{(p) => <input {...p} type="date" value={date} onChange={(x) => setDate(x.target.value)} />}</Field><Field label="Reason" error={e.reason} hint="Deadline changes are public.">{(p) => <textarea {...p} rows={3} maxLength={300} value={text} onChange={(x) => setText(x.target.value)} />}</Field></>}
            {(act === 'progress' || act === 'resolve') && (
              <>
                <Field label={act === 'resolve' ? 'What was done?' : 'Update'} error={e.note}>{(p) => <textarea {...p} rows={3} maxLength={500} value={text} onChange={(x) => setText(x.target.value)} />}</Field>
                <PhotoPicker files={photos} onChange={setPhotos} label={act === 'resolve' ? 'Photo after the repair' : 'Photos'} optional={act === 'progress'} error={e.photos} />
              </>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
