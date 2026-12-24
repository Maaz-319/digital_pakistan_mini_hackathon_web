import { CircleCheckBig, CircleMinus, UserPlus, Users } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SortButton } from '../../components/ComplaintTable.tsx';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { Async, Button, DemoTag, Empty, Field, Modal, Notice, PageHead, Pager, cx, useToast, CondBlock } from '../../components/ui.tsx';
import { ApiError, api, post, qs, useApi, type Paged } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { useSession } from '../../lib/session.tsx';

interface Row { id: number; name: string; email: string; role: string; active: number; isDemo: number; departmentId: number | null; department: string | null; area: string | null; createdAt: number; lastActiveAt: number; reports: number; confirmations: number }
const ROLE: Record<string, string> = { CITIZEN: 'Citizen', OFFICER: 'Officer', ADMIN: 'Administrator' };

const COLS = [['name', 'Name'], ['role', 'Role'], ['place', 'Department or area'], ['reports', 'Reports'], ['confirmations', 'Confirmations'], ['active', 'Last active'], ['status', 'Status']] as const;
/** The first press on these columns shows the largest or latest first. */
const DOWN = ['reports', 'confirmations', 'active'];

export default function AdminUsers({ officers }: { officers?: boolean }) {
  const f = useFormat();
  const toast = useToast();
  const { meta, user } = useSession();
  const [p, setP] = useSearchParams();
  const role = officers ? 'OFFICER' : (p.get('role') ?? '');
  const [sort, setSort] = useState({ key: officers ? 'name' : 'role', down: false });
  const cols = COLS.filter(([k]) => !officers || !['role', 'reports', 'confirmations'].includes(k));
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  const r = useApi<Paged<Row>>(`/admin/users${qs({ q, role, sort: sort.key, dir: sort.down ? 'desc' : 'asc', page, pageSize: 15 })}`);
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
      <PageHead title={officers ? 'Officers' : 'Users'} action={officers && <Button icon={UserPlus} onClick={() => { setErr(null); setV({ name: '', email: '', password: '', departmentId: '' }); setAdding(true); }}>Add officer</Button>}>{officers ? 'Officers handle the reports of one department. Only administrators can create these accounts.' : 'Everyone with an account. Suspending one signs it out immediately, and its reports stay on the public record.'}</PageHead>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-2 px-4 py-3"><SearchBox value={q} onChange={search} label="Search by name or email" />{!officers && <Pick label="Role" all="Any role" value={role} onChange={(x) => { setP(x ? { role: x } : {}, { replace: true }); setPage(1); }} options={Object.entries(ROLE)} />}</div>
        <Async q={r}>{(d) => d.items.length ? (
          <>
            <div className="relative overflow-x-auto"><table className="grid-table lg:min-w-[46rem]">
              <thead><tr>{cols.map(([k, l]) => <th key={k} scope="col" className={cx(k !== 'name' && 'max-lg:hidden')} aria-sort={sort.key === k ? (sort.down ? 'descending' : 'ascending') : 'none'}><SortButton on={sort.key === k} down={sort.down} onClick={() => { setSort({ key: k, down: sort.key === k ? !sort.down : DOWN.includes(k) }); setPage(1); }}>{officers && k === 'place' ? 'Department' : l}</SortButton></th>)}<th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{d.items.map((u) => (
                <tr key={u.id}>
                  <td><p className="font-semibold">{u.name}</p><p className="break-all text-muted">{u.email}</p><p className="mt-0.5 text-muted lg:hidden">{ROLE[u.role]}{u.department ? `, ${u.department}` : ''}{!u.active && <span className="font-semibold text-idle-ink"> · Suspended</span>}</p></td>{!officers && <td className="max-lg:hidden">{ROLE[u.role]}</td>}<td className="max-lg:hidden">{u.department ?? u.area ?? '—'}</td>{!officers && <><td className="tnum max-lg:hidden">{u.role === 'CITIZEN' ? u.reports : '—'}</td><td className="tnum max-lg:hidden">{u.role === 'CITIZEN' ? u.confirmations : '—'}</td></>}<td className="whitespace-nowrap max-lg:hidden">{f.ago(u.lastActiveAt)}</td>
                  <td className="max-lg:hidden"><CondBlock cond={u.active ? 'good' : 'idle'} icon={u.active ? CircleCheckBig : CircleMinus}>{u.active ? 'Active' : 'Suspended'}</CondBlock></td><td className="text-end"><Button size="sm" variant="secondary" onClick={() => show(u)}>Details</Button></td>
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
