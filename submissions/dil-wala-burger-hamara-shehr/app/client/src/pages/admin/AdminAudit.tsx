import { ScrollText } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { Async, Empty, PageHead, Pager } from '../../components/ui.tsx';
import { qs, useApi, type Paged } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';

export interface AuditRow { id: string; kind: string; action: string; ref: string | null; detail: string; role: string; actor: string | null; createdAt: number }
const words = (s: string) => { const x = s.toLowerCase().replace(/_/g, ' '); return x[0].toUpperCase() + x.slice(1); };

export function AuditList({ items }: { items: AuditRow[] }) {
  const f = useFormat();
  if (!items.length) return <Empty icon={ScrollText} title="No matching entries" />;
  return (
    <ul>{items.map((e) => (
      <li key={e.id} className="grid gap-x-6 gap-y-1 border-t border-line px-4 py-2.5 text-[0.8125rem] transition-colors hover:bg-tint sm:grid-cols-[12rem_1fr_auto] sm:px-5">
        <p><span className="font-semibold">{words(e.action)}</span>{e.ref && <span className="tnum block max-sm:ms-2 max-sm:inline"><Link to={`/complaints/${e.ref}`} className="link">{e.ref}</Link></span>}</p>
        <p dir="auto" className="min-w-0 break-words text-fg/80">{e.detail}</p>
        <p className="text-muted sm:text-end"><span className="font-medium text-fg">{e.actor ?? 'System rule'}</span><span className="mx-1.5 sm:hidden" aria-hidden>·</span><span className="sm:block">{f.dateTime(e.createdAt)}</span></p>
      </li>
    ))}</ul>
  );
}
export default function AdminAudit() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  const r = useApi<Paged<AuditRow>>(`/admin/audit${qs({ q, kind, page, pageSize: 20 })}`);
  return (
    <>
      <PageHead title="Audit log">Every complaint change and administrative action. Entries cannot be edited or deleted.</PageHead>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-2 px-4 py-3"><SearchBox value={q} onChange={search} label="Search by action, person, ID or detail" /><Pick label="Type" all="All activity" value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[['complaint', 'Complaints'], ['admin', 'Administration']]} /></div>
        <Async q={r}>{(d) => <><AuditList items={d.items} /><Pager {...d} onPage={setPage} /></>}</Async>
      </section>
    </>
  );
}
