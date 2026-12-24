import { ComplaintTable } from '../../components/ComplaintTable.tsx';
import { MoreFilters, PeriodPick, Pick, PlacePick, ResetFilters, SearchBox, StatusPicks, useFilters } from '../../components/ListFilters.tsx';
import { PageHead } from '../../components/ui.tsx';
import { useSession } from '../../lib/session.tsx';

const KEYS = ['q', 'category', 'group', 'priority', 'departmentId', 'city', 'areaId', 'period', 'from', 'to'];

export default function AdminComplaints() {
  const { meta } = useSession();
  const { get, patch } = useFilters();
  return (
    <>
      <PageHead title="Complaints">All reports from every department. Sorting covers every matching report, not only this page.</PageHead>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <SearchBox value={get('q')} onChange={(v) => patch({ q: v })} label="Search by place, words or ID" />
          <MoreFilters on={['category', 'group', 'priority', 'departmentId', 'city', 'areaId', 'period'].filter((k) => get(k)).length}><StatusPicks get={get} patch={patch} />
          <Pick label="Department" all="Any department" value={get('departmentId')} onChange={(v) => patch({ departmentId: v })} options={(meta?.departments ?? []).map((d) => [String(d.id), d.name])} />
          <PlacePick get={get} patch={patch} /><PeriodPick get={get} patch={patch} /></MoreFilters>
          <ResetFilters on={KEYS.some((k) => get(k))} onClick={() => patch(Object.fromEntries(KEYS.map((k) => [k, ''])))} />
        </div>
        <ComplaintTable path="/admin/complaints" get={get} patch={patch} />
      </section>
    </>
  );
}
