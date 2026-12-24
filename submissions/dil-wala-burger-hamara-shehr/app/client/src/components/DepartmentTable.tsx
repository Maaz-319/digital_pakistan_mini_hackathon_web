import { useState } from 'react';
import type { Department } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { SortButton } from './ComplaintTable.tsx';
import { Tile, TileHead, cx } from './ui.tsx';

const COLS = [
  { key: 'name', label: 'Department' }, { key: 'total', label: 'Assigned' }, { key: 'resolved', label: 'Resolved' }, { key: 'open', label: 'Open' }, { key: 'overdue', label: 'Overdue' },
  { key: 'avgDays', label: 'Average days' }, { key: 'onTimePct', label: 'On time' },
] as const;
type Key = (typeof COLS)[number]['key'];

/** How each department is doing, sortable by any column. Departments without finished repairs show a dash, never a made-up score. */
export function DepartmentTable({ departments, at = '12' }: { departments: Department[]; at?: string }) {
  const { t } = useI18n();
  const [sort, setSort] = useState<{ key: Key; down: boolean }>({ key: 'open', down: true });
  const rows = [...departments].sort((a, b) => {
    const [x, y] = [a[sort.key], b[sort.key]];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const n = typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number);
    return sort.down ? -n : n;
  });
  return (
    <Tile at={at} pad={false} className="overflow-hidden">
      <div className="px-4 pt-4 sm:px-5"><TileHead title={t('Department performance')} sub={t('Choose a column heading to sort.')} /></div>
      <div className="@container relative overflow-x-auto">
        <table className="grid-table sm:min-w-[38rem] [&_:is(th,td)]:px-2! [&_:is(th,td):first-child]:ps-5! [&_:is(th,td):last-child]:pe-5!">
          <thead><tr>{COLS.map((c, i) => <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.down ? 'descending' : 'ascending') : 'none'} className={cx(i > 0 && 'text-end!', ['total', 'avgDays', 'resolved'].includes(c.key) && 'max-sm:hidden')}><SortButton on={sort.key === c.key} down={sort.down} onClick={() => setSort({ key: c.key, down: sort.key === c.key ? !sort.down : c.key !== 'name' })}>{t(c.label)}</SortButton></th>)}</tr></thead>
          <tbody>{rows.map((d) => (
            <tr key={d.id} >
              <td className="font-semibold">{t(d.name)}</td><td className="tnum text-end max-sm:hidden">{d.total}</td><td className="tnum text-end max-sm:hidden">{d.resolved}</td><td className="tnum text-end">{d.open}</td>
              <td className={cx('tnum text-end', d.overdue > 0 && 'font-semibold text-crit-ink')}>{d.overdue}</td><td className="tnum text-end max-sm:hidden">{d.avgDays ?? '—'}</td>
              <td className="tnum text-end">{d.onTimePct === null ? '—' : <span className="inline-flex items-center gap-2.5"><span className="h-1.5 hidden w-14 overflow-hidden rounded-full bg-fg/12 @4xl:block" aria-hidden><span className="block h-full bg-good" style={{ width: `${d.onTimePct}%` }} /></span><span className="w-9">{d.onTimePct}%</span></span>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Tile>
  );
}
