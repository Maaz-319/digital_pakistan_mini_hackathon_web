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
      <li key={e.id} className="flex flex-wrap gap-x-4 gap-y-0.5 border-t border-line px-5 py-3 text-sm">
        <div className="min-w-0 flex-1 basis-60"><p><span className="font-semibold">{words(e.action)}</span>{e.ref && <> <Link to={`/complaints/${e.ref}`} className="link">{e.ref}</Link></>}</p>{e.detail && <p dir="auto" className="break-words text-ink/75">{e.detail}</p>}</div>
        <p className="text-muted sm:text-end">{e.actor ?? 'System rule'}<br />{f.dateTime(e.createdAt)}</p>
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
        <div className="flex flex-wrap gap-3 p-3"><SearchBox value={q} onChange={search} label="Search by action, person, ID or detail" /><Pick label="Type" all="All activity" value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[['complaint', 'Complaints'], ['admin', 'Administration']]} /></div>
        <Async q={r}>{(d) => <><AuditList items={d.items} /><Pager {...d} onPage={setPage} /></>}</Async>
      </section>
    </>
  );
}
