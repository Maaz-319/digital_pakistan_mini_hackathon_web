import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CategoryIcon } from '../../components/CategoryIcon.tsx';
import { Async, Button, Field, Modal, Notice, PageHead, cx, useToast } from '../../components/ui.tsx';
import { ApiError, api, post, useApi } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';

interface Dept { id: number; name: string; officers: number; workers: { id: number; name: string; active: number }[] }
interface Cat { id: number; key: string; label: string; labelUr: string; departmentId: number; active: number; reports: number }
type Form = { kind: 'department' | 'team' | 'category'; id?: number; name: string; nameUr: string; departmentId: string };

export default function AdminDepartments() {
  const toast = useToast();
  const { reloadMeta } = useSession();
  const q = useApi<{ items: Dept[]; categories: Cat[] }>('/admin/departments');
  const [form, setForm] = useState<Form | null>(null);
  const [ask, setAsk] = useState<{ title: string; text: string; button: string; run: () => Promise<unknown>; done: string } | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const open = (f: Partial<Form> & Pick<Form, 'kind'>) => { setErr(null); setForm({ name: '', nameUr: '', departmentId: '', ...f }); };
  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setErr(null);
    try { await fn(); toast(done); setForm(null); setAsk(null); q.reload(); reloadMeta(); } catch (e) { if (form) setErr(e as ApiError); else toast((e as Error).message, 'danger'); } finally { setBusy(false); }
  };
  const save = () => {
    const f = form!;
    const method = f.id ? 'PATCH' : 'POST';
    const tail = f.id ? `/${f.id}` : '';
    if (f.kind === 'department') return act(() => api(`/admin/departments${tail}`, { method, body: { name: f.name } }), 'Department saved.');
    if (f.kind === 'team') return act(() => post('/admin/workers', { name: f.name, departmentId: Number(f.departmentId) || undefined }), 'Field team added.');
    return act(() => api(`/admin/categories${tail}`, { method, body: { label: f.name, labelUr: f.nameUr, departmentId: Number(f.departmentId) || undefined } }), 'Category saved.');
  };
  const e = err?.fields ?? {};
  return (
    <>
      <PageHead title="Departments and categories" action={<><Button variant="secondary" icon={Plus} onClick={() => open({ kind: 'category' })}>Category</Button><Button icon={Plus} onClick={() => open({ kind: 'department' })}>Department</Button></>}>Each category sends its reports to one department.</PageHead>
      <Async q={q}>
        {(d) => (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <section className="panel overflow-hidden">
              <h2 className="border-b border-line px-5 py-4 text-lg">Departments and field teams</h2>
              <ul>{d.items.map((x) => (
                <li key={x.id} className="border-t border-line px-5 py-4 first:border-0">
                  <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold tracking-normal">{x.name}</h3><p className="text-sm text-muted">{x.officers} {x.officers === 1 ? 'officer' : 'officers'}</p></div><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => open({ kind: 'department', id: x.id, name: x.name })}>Rename</Button><Button size="sm" variant="secondary" onClick={() => open({ kind: 'team', departmentId: String(x.id) })}>Add team</Button></div></div>
                  <ul className="mt-2 flex flex-wrap gap-2">{x.workers.map((w) => <li key={w.id}><button type="button" title={w.active ? 'Retire this team' : 'Restore this team'} onClick={() => {
                    const run = () => api(`/admin/workers/${w.id}`, { method: 'PATCH', body: { active: !w.active } });
                    if (w.active) setAsk({ title: `Retire ${w.name}?`, text: 'Officers can no longer assign new work to this team. Work it already has is not changed, and you can restore it later.', button: 'Retire team', run, done: `${w.name} retired.` });
                    else act(run, `${w.name} restored.`);
                  }} className={cx('rounded-lg border px-2.5 py-1 text-sm', w.active ? 'border-line-strong hover:border-danger hover:text-danger' : 'border-dashed border-line-strong text-muted line-through')}>{w.name}</button></li>)}</ul>
                </li>
              ))}</ul>
            </section>
            <section className="panel overflow-hidden">
              <h2 className="border-b border-line px-5 py-4 text-lg">Categories</h2>
              <ul>{d.categories.map((c) => (
                <li key={c.id} className="flex items-center gap-4 border-t border-line px-5 py-3 first:border-0">
                  <CategoryIcon k={c.key} className={c.active ? 'text-emerald' : 'text-muted'} />
                  <div className="min-w-0 flex-1"><p className={cx('font-semibold', !c.active && 'text-muted line-through')}>{c.label} <span lang="ur" className="ms-1 font-normal text-muted">{c.labelUr}</span></p><p className="text-sm text-muted">{d.items.find((x) => x.id === c.departmentId)?.name} · {c.reports} {c.reports === 1 ? 'report' : 'reports'}</p></div>
                  <Button size="sm" variant="ghost" onClick={() => open({ kind: 'category', id: c.id, name: c.label, nameUr: c.labelUr, departmentId: String(c.departmentId) })}>Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => {
                    const run = () => api(`/admin/categories/${c.id}`, { method: 'PATCH', body: { active: !c.active } });
                    if (c.active) setAsk({ title: `Hide “${c.label}”?`, text: 'Citizens can no longer choose it for new reports. Existing reports stay as they are, and you can restore it later.', button: 'Hide category', run, done: 'Category hidden from new reports.' });
                    else act(run, 'Category restored.');
                  }}>{c.active ? 'Hide' : 'Restore'}</Button>
                </li>
              ))}</ul>
            </section>
          </div>
        )}
      </Async>
      {ask && (
        <Modal title={ask.title} onClose={() => setAsk(null)} footer={<><Button variant="ghost" onClick={() => setAsk(null)}>Cancel</Button><Button variant="danger" busy={busy} onClick={() => act(ask.run, ask.done)}>{ask.button}</Button></>}><p>{ask.text}</p></Modal>
      )}
      {form && (
        <Modal title={`${form.id ? 'Edit' : 'Add'} ${form.kind === 'team' ? 'field team' : form.kind}`} onClose={() => setForm(null)} footer={<><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button busy={busy} onClick={save}>Save</Button></>}>
          <div className="grid gap-4">
            {err && !Object.keys(e).length && <Notice tone="danger" title={err.message} />}
            <Field label="Name" error={e.name ?? e.label}>{(x) => <input {...x} value={form.name} onChange={(ev) => setForm({ ...form, name: ev.target.value })} />}</Field>
            {form.kind === 'category' && <Field label="Name in Urdu" optional error={e.labelUr}>{(x) => <input {...x} dir="rtl" lang="ur" value={form.nameUr} onChange={(ev) => setForm({ ...form, nameUr: ev.target.value })} />}</Field>}
            {form.kind !== 'department' && <Field label="Department" error={e.departmentId}>{(x) => <select {...x} value={form.departmentId} onChange={(ev) => setForm({ ...form, departmentId: ev.target.value })}><option value="">Choose a department</option>{q.data?.items.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>}</Field>}
          </div>
        </Modal>
      )}
    </>
  );
}
