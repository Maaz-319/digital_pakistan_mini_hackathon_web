import { ClipboardList } from 'lucide-react';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PRIORITIES, PRIORITY_LABEL } from '../../../../shared/rules.ts';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { ReportRow } from '../../components/ReportRow.tsx';
import { Async, Empty, PageHead, Pager, Tabs } from '../../components/ui.tsx';
import { qs, useApi, type Complaint, type Paged } from '../../lib/api.ts';

const VIEWS = [['open', 'All open'], ['review', 'To review'], ['working', 'Being worked on'], ['mine', 'My cases'], ['overdue', 'Overdue'], ['awaiting', 'Citizens checking'], ['completed', 'Closed']] as const;

export default function OfficerQueue() {
  const [p, setP] = useSearchParams();
  const get = (k: string) => p.get(k) ?? '';
  const set = useCallback((k: string, v: string) => setP((o) => { const n = new URLSearchParams(o); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n; }, { replace: true }), [setP]);
  const search = useCallback((v: string) => set('q', v), [set]);
  const view = (get('view') || 'open') as (typeof VIEWS)[number][0];
  const q = useApi<Paged<Complaint>>(`/officer/complaints${qs({ view, q: get('q'), priority: get('priority'), sort: get('sort'), page: get('page') || 1, pageSize: 12 })}`);
  return (
    <>
      <PageHead title="Complaints">Every report routed to your department.</PageHead>
      <section className="panel overflow-hidden">
        <div className="border-b border-line px-3 py-2"><Tabs label="View" value={view} onChange={(v) => set('view', v)} items={VIEWS.map(([key, label]) => ({ key, label }))} /></div>
        <div className="flex flex-wrap gap-3 border-b border-line p-3">
          <SearchBox value={get('q')} onChange={search} label="Search by place, words or ID" />
          <Pick label="Priority" all="Any priority" value={get('priority')} onChange={(v) => set('priority', v)} options={PRIORITIES.map((x) => [x, PRIORITY_LABEL[x]])} />
          <Pick label="Sort by" all="Most urgent first" value={get('sort')} onChange={(v) => set('sort', v)} options={[['due', 'Nearest deadline first'], ['newest', 'Newest first']]} />
        </div>
        <Async q={q}>{(d) => d.items.length ? <><ul>{d.items.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul><Pager {...d} onPage={(n) => set('page', String(n))} /></> : <Empty icon={ClipboardList} title="Nothing here">No complaints match this view.</Empty>}</Async>
      </section>
    </>
  );
}
