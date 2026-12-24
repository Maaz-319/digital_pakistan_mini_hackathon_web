import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CategoryIcon } from '../../components/CategoryIcon.tsx';
import { DepartmentTable } from '../../components/DepartmentTable.tsx';
import { Async, Bento, Button, Field, Modal, Notice, PageHead, Tile, cx, useToast } from '../../components/ui.tsx';
import { ApiError, api, post, useApi, type Analytics } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';

interface Dept { id: number; name: string; officers: number; workers: { id: number; name: string; active: number }[] }
interface Cat { id: number; key: string; label: string; labelUr: string; departmentId: number; active: number; reports: number }
type Form = { kind: 'department' | 'team' | 'category'; id?: number; name: string; nameUr: string; departmentId: string };

export const AdminCategories = () => <Manage view="categories" />;
export default function AdminDepartments() { return <Manage view="departments" />; }

function Manage({ view }: { view: 'departments' | 'categories' }) {
  const toast = useToast();
  const { reloadMeta } = useSession();
  const q = useApi<{ items: Dept[]; categories: Cat[] }>('/admin/departments');
  const stats = useApi<Analytics>(view === 'departments' ? '/analytics' : null);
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
      {view === 'departments'
        ? <PageHead title="Departments" action={<Button icon={Plus} onClick={() => open({ kind: 'department' })}>Add department</Button>}>Each department has its own officers and field teams.</PageHead>
        : <PageHead title="Categories" action={<Button icon={Plus} onClick={() => open({ kind: 'category' })}>Add category</Button>}>A category sends its reports to one department. Hiding one does not change reports that already use it.</PageHead>}
      <Async q={q}>
        {(d) => view === 'departments' ? (
          <Bento>
            {d.items.map((x, i) => {
              const cats = d.categories.filter((c) => c.departmentId === x.id && c.active);
              return (
                <Tile key={x.id} at={i % 3 === 0 ? '12 12 5' : i % 3 === 1 ? '12 12 7' : '12'} tone={i % 3 === 0 ? 'pine' : 'plain'} className="justify-between gap-4">
                  <div className="flex items-start justify-between gap-3"><div><h2 className="feature">{x.name}</h2><p className="mt-0.5 text-[0.8125rem] text-muted">{x.officers} {x.officers === 1 ? 'officer' : 'officers'}{cats.length > 0 && ` · ${cats.map((c) => c.label).join(', ')}`}</p></div><Button size="sm" variant="ghost" className="-me-2" onClick={() => open({ kind: 'department', id: x.id, name: x.name })}>Rename</Button></div>
                  <div className="border-t border-line pt-3"><h3 className="text-[0.8125rem] text-muted">Field teams</h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">{x.workers.map((w) => <li key={w.id}><button type="button" title={w.active ? 'Retire this team' : 'Restore this team'} onClick={() => {
                    const run = () => api(`/admin/workers/${w.id}`, { method: 'PATCH', body: { active: !w.active } });
                    if (w.active) setAsk({ title: `Retire ${w.name}?`, text: 'Officers can no longer assign new work to this team. Work it already has is not changed, and you can restore it later.', button: 'Retire team', run, done: `${w.name} retired.` });
                    else act(run, `${w.name} restored.`);
                  }} className={cx('min-h-8 rounded-[3px] border px-2.5 py-1 text-[0.8125rem] font-medium transition-colors', w.active ? 'border-line-strong hover:border-crit hover:text-crit-ink' : 'border-dashed border-line-strong text-muted line-through')}>{w.name}</button></li>)}
                    <li><Button size="sm" variant="ghost" icon={Plus} onClick={() => open({ kind: 'team', departmentId: String(x.id) })}>Add team</Button></li></ul></div>
                </Tile>
              );
            })}
            {stats.data && <DepartmentTable departments={stats.data.departments} />}
          </Bento>
        ) : (
          <Bento>{d.categories.map((c, i) => (
            <Tile key={c.id} at={[0, 1, 5, 6].includes(i) ? '12 6 6' : '12 6 4'} className="justify-between gap-4">
              <div className="flex items-start gap-3">
                <CategoryIcon k={c.key} size={22} className={cx('mt-0.5 shrink-0', c.active ? 'text-accent' : 'text-muted')} />
                <div className="min-w-0 flex-1"><h2 className={cx('feature', !c.active && 'text-muted line-through')}>{c.label}</h2><p lang="ur" dir="rtl" className="text-left text-[0.8125rem] text-muted">{c.labelUr}</p></div>
                <p className="text-end"><span className="figure-sm block">{c.reports}</span><span className="block text-xs text-muted">{c.reports === 1 ? 'report' : 'reports'}</span></p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                <p className="text-sm text-muted">{c.active ? d.items.find((x) => x.id === c.departmentId)?.name : 'Hidden from new reports'}</p>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => open({ kind: 'category', id: c.id, name: c.label, nameUr: c.labelUr, departmentId: String(c.departmentId) })}>Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => {
                    const run = () => api(`/admin/categories/${c.id}`, { method: 'PATCH', body: { active: !c.active } });
                    if (c.active) setAsk({ title: `Hide “${c.label}”?`, text: 'Citizens can no longer choose it for new reports. Existing reports stay as they are, and you can restore it later.', button: 'Hide category', run, done: 'Category hidden from new reports.' });
                    else act(run, 'Category restored.');
                  }}>{c.active ? 'Hide' : 'Restore'}</Button>
                </div>
              </div>
            </Tile>
          ))}</Bento>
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
