import { ComplaintTable } from '../../components/ComplaintTable.tsx';
import { MoreFilters, PeriodPick, PlacePick, ResetFilters, SearchBox, StatusPicks, useFilters } from '../../components/ListFilters.tsx';
import { PageHead, Tabs } from '../../components/ui.tsx';

const VIEWS = [['open', 'All open'], ['review', 'To review'], ['working', 'Being worked on'], ['mine', 'My cases'], ['overdue', 'Overdue'], ['awaiting', 'Citizens checking'], ['completed', 'Closed']] as const;
const KEYS = ['q', 'category', 'priority', 'city', 'areaId', 'period', 'from', 'to'];

export default function OfficerQueue() {
  const { get, patch } = useFilters();
  const view = (get('view') || 'open') as (typeof VIEWS)[number][0];
  return (
    <>
      <PageHead title="Complaints">Every report routed to your department. Open one to accept, assign, update or resolve it.</PageHead>
      <section className="panel overflow-hidden">
        <div className="border-b border-line"><Tabs label="View" value={view} onChange={(v) => patch({ view: v })} items={VIEWS.map(([key, label]) => ({ key, label }))} /></div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <SearchBox value={get('q')} onChange={(v) => patch({ q: v })} label="Search by place, words or ID" />
          <MoreFilters on={['category', 'group', 'priority', 'departmentId', 'city', 'areaId', 'period'].filter((k) => get(k)).length}><StatusPicks get={get} patch={patch} skip={['group']} /><PlacePick get={get} patch={patch} /><PeriodPick get={get} patch={patch} /></MoreFilters>
          <ResetFilters on={KEYS.some((k) => get(k))} onClick={() => patch(Object.fromEntries(KEYS.map((k) => [k, ''])))} />
        </div>
        <ComplaintTable path="/officer/complaints" get={get} patch={patch} hide={['department']} action="Manage" extra={{ view }} />
      </section>
    </>
  );
}
