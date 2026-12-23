import { ClipboardList } from 'lucide-react';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GROUP_LABEL, PRIORITIES, PRIORITY_LABEL, type StatusGroup } from '../../../../shared/rules.ts';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { ReportRow } from '../../components/ReportRow.tsx';
import { Async, Empty, PageHead, Pager } from '../../components/ui.tsx';
import { qs, useApi, type Complaint, type Paged } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';

export default function AdminComplaints() {
  const { meta } = useSession();
  const [p, setP] = useSearchParams();
  const get = (k: string) => p.get(k) ?? '';
  const set = useCallback((k: string, v: string) => setP((o) => { const n = new URLSearchParams(o); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n; }, { replace: true }), [setP]);
  const search = useCallback((v: string) => set('q', v), [set]);
  const q = useApi<Paged<Complaint>>(`/admin/complaints${qs({ q: get('q'), group: get('group'), category: get('category'), priority: get('priority'), areaId: get('areaId'), page: get('page') || 1, pageSize: 15 })}`);
  return (
    <>
      <PageHead title="Complaints">All reports from every department.</PageHead>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-3">
          <SearchBox value={get('q')} onChange={search} label="Search by place, words or ID" />
          <Pick label="Status" all="Any status" value={get('group')} onChange={(v) => set('group', v)} options={(Object.keys(GROUP_LABEL) as StatusGroup[]).map((g) => [g, GROUP_LABEL[g]])} />
          <Pick label="Category" all="Any category" value={get('category')} onChange={(v) => set('category', v)} options={(meta?.categories ?? []).map((c) => [c.key, c.label])} />
          <Pick label="Priority" all="Any priority" value={get('priority')} onChange={(v) => set('priority', v)} options={PRIORITIES.map((x) => [x, PRIORITY_LABEL[x]])} />
          <Pick label="Area" all="Any area" value={get('areaId')} onChange={(v) => set('areaId', v)} options={(meta?.areas ?? []).map((a) => [String(a.id), a.name])} />
        </div>
        <Async q={q}>{(d) => d.items.length ? <><ul>{d.items.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul><Pager {...d} onPage={(n) => set('page', String(n))} /></> : <Empty icon={ClipboardList} title="No complaints match">Try fewer filters.</Empty>}</Async>
      </section>
    </>
  );
}
