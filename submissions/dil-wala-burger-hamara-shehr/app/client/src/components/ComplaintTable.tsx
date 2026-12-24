import { ArrowDown, ArrowRight, ArrowUp, BadgeCheck, ChevronsUpDown, ClipboardList } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cityByKey } from '../../../shared/cities.ts';
import { VERIFICATIONS_NEEDED } from '../../../shared/rules.ts';
import { useApi, qs, type Complaint, type Paged } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { periodRange } from '../lib/place.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import { Pick } from './ListFilters.tsx';
import { DueLabel, ReportRow } from './ReportRow.tsx';
import { Async, Empty, LoadingRows, Pager, PriorityBadge, StatusCell, cx, useMedia } from './ui.tsx';

const COLUMNS = [
  { key: 'id', label: 'ID' }, { key: 'title', label: 'Problem' }, { key: 'category', label: 'Category' }, { key: 'location', label: 'Location' }, { key: 'date', label: 'Reported', desc: true },
  { key: 'priority', label: 'Priority', desc: true }, { key: 'confirmations', label: 'Verification', desc: true }, { key: 'department', label: 'Department' }, { key: 'status', label: 'Status' },
] as const;

export function SortButton({ on, down, onClick, children }: { on: boolean; down: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" onClick={onClick} className={cx('inline-flex min-h-8 items-center gap-1.5 font-semibold whitespace-nowrap', on ? 'text-accent underline underline-offset-4' : 'hover:underline hover:underline-offset-4')}>{children}{on ? (down ? <ArrowDown size={14} aria-hidden /> : <ArrowUp size={14} aria-hidden />) : <ChevronsUpDown size={14} className="opacity-45" aria-hidden />}</button>;
}

/** Three blocks, one for each neighbour who confirmed. */
const Confirmed = ({ n, label, strong }: { n: number; label: string; strong?: boolean }) => (
  <span className="inline-grid gap-1.5"><span className={cx('flex items-center gap-1 text-[0.8125rem] leading-tight font-semibold', strong && 'text-good-ink')}>{strong && <BadgeCheck size={15} aria-hidden />}{label}</span><span className="flex h-2 w-fit gap-[3px] rounded-full bg-raised p-[1.5px] neu-in-sm" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={cx('w-4 rounded-full', i < n ? (strong ? 'bg-good' : 'bg-wait') : 'bg-fg/14')} />)}</span></span>
);
/** Builds the list query from the filters in the address bar. */
export const listQuery = (get: (k: string) => string, extra: Record<string, string | number> = {}) => {
  const { from, to } = periodRange(get);
  return qs({ q: get('q'), city: get('city'), areaId: get('areaId'), category: get('category'), group: get('group'), priority: get('priority'), departmentId: get('departmentId'), from, to, sort: get('sort'), dir: get('sort') ? get('dir') : '', page: get('page') || 1, ...extra });
};

/**
 * The complaints table. Sorting and paging happen on the server, so they cover every matching record
 * and not only the rows on screen. Narrow screens get the same records as a list.
 */
export function ComplaintTable({ path, get, patch, hide = [], action, empty, extra }: {
  path: string; get: (k: string) => string; patch: (c: Record<string, string>) => void; hide?: string[]; action?: string; empty?: ReactNode; extra?: Record<string, string | number>;
}) {
  const { t } = useI18n();
  const f = useFormat();
  const table = useMedia('(min-width: 1024px)');
  const q = useApi<Paged<Complaint>>(`${path}${listQuery(get, { pageSize: 12, ...extra })}`);
  const cols = COLUMNS.filter((c) => !hide.includes(c.key));
  const sort = get('sort');
  const dirOf = (c: (typeof COLUMNS)[number]) => get('dir') || ('desc' in c ? 'desc' : 'asc');
  const by = (c: (typeof COLUMNS)[number]) => {
    const usual = 'desc' in c ? 'desc' : 'asc';
    // First press sorts, second reverses, third returns to the usual order.
    if (sort !== c.key) patch({ sort: c.key, dir: usual });
    else if (dirOf(c) === usual) patch({ dir: usual === 'asc' ? 'desc' : 'asc' });
    else patch({ sort: '', dir: '' });
  };
  return (
    <Async q={q} loading={<LoadingRows rows={8} />}>
      {(d) => !d.items.length ? (empty ?? <Empty icon={ClipboardList} title={t('No complaints match')}>{t('Try fewer filters.')}</Empty>) : (
        <div className="settle" data-busy={q.loading}>
          {table ? (
            <div className="relative overflow-x-auto">
              <table className="grid-table min-w-[64rem]">
                <thead className="sticky top-0 z-10">
                  <tr>
                    {cols.map((c) => {
                      const on = sort === c.key;
                      const down = on && dirOf(c) === 'desc';
                      return (
                        <th key={c.key} scope="col" aria-sort={on ? (down ? 'descending' : 'ascending') : 'none'} >
                          <SortButton on={on} down={down} onClick={() => by(c)}>{t(c.label)}</SortButton>
                        </th>
                      );
                    })}
                    <th scope="col" className="pe-5"><span className="sr-only">{t('Action')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {d.items.map((c) => (
                    <tr key={c.ref} >
                      <td className="tnum whitespace-nowrap"><Link to={`/complaints/${c.ref}`} className="link" dir="ltr">{c.ref}</Link></td>
                      {cols.some((x) => x.key === 'title') && <td className="max-w-72 min-w-40"><Link to={`/complaints/${c.ref}`} tabIndex={-1} dir="auto" className="line-clamp-2 text-sm leading-snug font-semibold hover:underline">{c.title}</Link>{c.isDemo && <span className="text-[0.6875rem] text-muted">{t('Demo record')}</span>}</td>}
                      {cols.some((x) => x.key === 'category') && <td><span className="flex items-start gap-2"><CategoryIcon k={c.category.key} size={16} className="mt-px shrink-0" />{f.name(c.category)}</span></td>}
                      <td className="max-w-44"><span className="block">{c.area ? f.name(c.area) : c.address || t('Outside the mapped areas')}</span>{c.city && !(c.area && f.name(c.area).includes(f.name(cityByKey(c.city)))) && <span className="text-muted">{f.name(cityByKey(c.city))}</span>}</td>
                      <td className="whitespace-nowrap">{f.date(c.createdAt)}<DueLabel c={c} short /></td>
                      <td><PriorityBadge level={c.priority.level} score={c.priority.score} /></td>
                      <td className="whitespace-nowrap">{c.communityVerified ? <Confirmed n={VERIFICATIONS_NEEDED} label={t('Verified')} strong /> : <Confirmed n={Math.min(c.confirmations, VERIFICATIONS_NEEDED)} label={t('{n} of 3', { n: Math.min(c.confirmations, VERIFICATIONS_NEEDED) })} />}</td>
                      {cols.some((x) => x.key === 'department') && <td>{t(c.department.name)}</td>}
                      <td><span className="block w-40"><StatusCell status={c.status} /></span></td>
                      <td className="pe-5! text-end"><Link to={`/complaints/${c.ref}`} aria-label={`${t(action ?? 'Open')} ${c.ref}`} className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-[10px] px-3 font-semibold whitespace-nowrap neu-sm transition-shadow hover:text-accent active:neu-in-sm">{action ? t(action) : <ArrowRight size={15} className="rtl:rotate-180" aria-hidden />}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-sm text-muted"><span className="tnum">{d.total === 1 ? t('1 report') : t('{n} reports', { n: d.total })}</span><Pick label={t('Sort by')} all={t('Usual order')} value={sort} onChange={(v) => patch({ sort: v, dir: '' })} options={[['newest', t('Newest first')], ['priority', t('Most urgent first')], ['due', t('Nearest deadline first')], ['confirmations', t('Most confirmed first')]]} /></div>
              <ul>{d.items.map((c) => <ReportRow key={c.ref} c={c} showDue />)}</ul>
            </>
          )}
          <Pager {...d} onPage={(n) => patch({ page: String(n) })} />
        </div>
      )}
    </Async>
  );
}
