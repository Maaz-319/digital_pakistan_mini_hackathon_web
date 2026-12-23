import { UserPlus, Users } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { Async, Button, DemoTag, Empty, Field, Modal, Notice, PageHead, Pager, cx, useToast } from '../../components/ui.tsx';
import { ApiError, api, post, qs, useApi, type Paged } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { useSession } from '../../lib/session.tsx';

interface Row { id: number; name: string; email: string; role: string; active: number; isDemo: number; departmentId: number | null; department: string | null; area: string | null; createdAt: number; lastActiveAt: number; reports: number; confirmations: number }
const ROLE: Record<string, string> = { CITIZEN: 'Citizen', OFFICER: 'Officer', ADMIN: 'Administrator' };

export default function AdminUsers() {
  const f = useFormat();
  const toast = useToast();
  const { meta, user } = useSession();
  const [p, setP] = useSearchParams();
  const role = p.get('role') ?? '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  const r = useApi<Paged<Row>>(`/admin/users${qs({ q, role, page, pageSize: 15 })}`);
  const [detail, setDetail] = useState<Row | null>(null);
  const [adding, setAdding] = useState(false);
  const [sure, setSure] = useState(false);
  const [v, setV] = useState({ name: '', email: '', password: '', departmentId: '' });
  const [dept, setDept] = useState('');
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setErr(null);
    try { await fn(); toast(done); setDetail(null); setAdding(false); r.reload(); } catch (e) { setErr(e as ApiError); } finally { setBusy(false); }
  };
  const e = err?.fields ?? {};
  const show = (u: Row) => { setErr(null); setDept(String(u.departmentId ?? '')); setSure(false); setDetail(u); };
  return (
    <>
      <PageHead title="Users and officers" action={<Button icon={UserPlus} onClick={() => { setErr(null); setV({ name: '', email: '', password: '', departmentId: '' }); setAdding(true); }}>Add officer</Button>}>Suspending an account signs it out immediately. Its reports stay on the public record.</PageHead>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-3"><SearchBox value={q} onChange={search} label="Search by name or email" /><Pick label="Role" all="Any role" value={role} onChange={(x) => { setP(x ? { role: x } : {}, { replace: true }); setPage(1); }} options={Object.entries(ROLE)} /></div>
        <Async q={r}>{(d) => d.items.length ? (
          <>
            <div className="relative overflow-x-auto"><table className="w-full min-w-[46rem] text-sm">
              <thead><tr className="text-muted [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:font-medium [&_th]:first:ps-5"><th>Name</th><th>Role</th><th>Department or area</th><th>Last active</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{d.items.map((u) => (
                <tr key={u.id} className="border-t border-line [&_td]:px-3 [&_td]:py-3 [&_td]:first:ps-5">
                  <td><p className="font-semibold">{u.name}</p><p className="text-muted">{u.email}</p></td><td>{ROLE[u.role]}</td><td>{u.department ?? u.area ?? '—'}</td><td className="whitespace-nowrap">{f.ago(u.lastActiveAt)}</td>
                  <td><span className={cx('font-semibold', u.active ? 'text-emerald' : 'text-danger')}>{u.active ? 'Active' : 'Suspended'}</span></td><td className="text-end"><Button size="sm" variant="secondary" onClick={() => show(u)}>Details</Button></td>
                </tr>
              ))}</tbody>
            </table></div>
            <Pager {...d} onPage={setPage} />
          </>
        ) : <Empty icon={Users} title="No accounts match" />}</Async>
      </section>
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} footer={detail.id === user?.id ? <p className="text-sm text-muted">This is your account.</p> : <Button variant={detail.active ? 'danger' : 'primary'} busy={busy} onClick={() => (detail.active && !sure ? setSure(true) : act(() => api(`/admin/users/${detail.id}`, { method: 'PATCH', body: { active: !detail.active } }), detail.active ? 'Account suspended.' : 'Account restored.'))}>{!detail.active ? 'Restore account' : sure ? 'Yes, suspend it' : 'Suspend account'}</Button>}>
          {err && <div className="mb-3"><Notice tone="danger" title={err.message} /></div>}
          {sure && <div className="mb-4"><Notice tone="warn" title={`Suspend ${detail.name}?`}>They are signed out at once and cannot sign in until you restore the account.</Notice></div>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 [&_dt]:text-muted"><dt>Email</dt><dd className="break-all">{detail.email}</dd><dt>Role</dt><dd>{ROLE[detail.role]} {detail.isDemo ? <DemoTag>Demo account</DemoTag> : null}</dd><dt>Joined</dt><dd>{f.date(detail.createdAt)}</dd>{detail.role === 'CITIZEN' && <><dt>Home area</dt><dd>{detail.area ?? 'Not set'}</dd><dt>Reports</dt><dd>{detail.reports}</dd><dt>Confirmations</dt><dd>{detail.confirmations}</dd></>}</dl>
          {detail.role === 'OFFICER' && <div className="mt-5 flex items-end gap-2"><div className="flex-1"><Field label="Department">{(x) => <select {...x} value={dept} onChange={(ev) => setDept(ev.target.value)}>{meta?.departments.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>}</Field></div><Button variant="secondary" disabled={dept === String(detail.departmentId)} busy={busy} onClick={() => act(() => api(`/admin/users/${detail.id}`, { method: 'PATCH', body: { departmentId: Number(dept) } }), 'Officer moved.')}>Move</Button></div>}
        </Modal>
      )}
      {adding && (
        <Modal title="Add an officer" onClose={() => setAdding(false)} footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button busy={busy} onClick={() => act(() => post('/admin/officers', { ...v, departmentId: Number(v.departmentId) || undefined }), 'Officer account created.')}>Create account</Button></>}>
          <div className="grid gap-4">
            {err && !Object.keys(e).length && <Notice tone="danger" title={err.message} />}
            <Field label="Full name" error={e.name}>{(x) => <input {...x} value={v.name} onChange={(ev) => setV({ ...v, name: ev.target.value })} />}</Field>
            <Field label="Email" error={e.email}>{(x) => <input {...x} type="email" autoComplete="off" value={v.email} onChange={(ev) => setV({ ...v, email: ev.target.value })} />}</Field>
            <Field label="Temporary password" error={e.password} hint="At least 8 characters, with a letter and a number.">{(x) => <input {...x} type="password" autoComplete="new-password" value={v.password} onChange={(ev) => setV({ ...v, password: ev.target.value })} />}</Field>
            <Field label="Department" error={e.departmentId}>{(x) => <select {...x} value={v.departmentId} onChange={(ev) => setV({ ...v, departmentId: ev.target.value })}><option value="">Choose a department</option>{meta?.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}</Field>
          </div>
        </Modal>
      )}
    </>
  );
}
