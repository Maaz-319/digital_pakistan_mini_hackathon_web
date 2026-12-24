import type { CityHealth } from '../lib/api.ts';
import { cityByKey } from '../../../shared/cities.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { Skeleton, cx } from './ui.tsx';

const PARTS = [['Resolved', 'bg-good'], ['Unresolved', 'bg-active'], ['Rejected', 'bg-crit hatch']] as const;

/** Reports in each city, most first, split into what is resolved and what is still open. Each row selects its city. */
export function CityBars({ cities, on, onPick }: { cities?: CityHealth[]; on: string; onPick: (key: string) => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const rows = [...(cities ?? [])].sort((a, b) => b.total - a.total);
  const most = Math.max(1, ...rows.map((c) => c.total));
  const cols = 'grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3 px-2.5';
  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] font-medium">{PARTS.map(([l, c]) => <li key={l} className="flex items-center gap-2"><span className={cx('h-3 w-4 rounded-[2px]', c)} aria-hidden />{t(l)}</li>)}</ul>
      <ul className="-mx-2.5">
        {!cities && Array.from({ length: 12 }, (_, i) => <li key={i} className="px-2.5 py-1"><Skeleton className="h-6" /></li>)}
        {rows.map((c) => {
          const parts = [c.resolved, c.unresolved, Math.max(0, c.total - c.resolved - c.unresolved)];
          const name = f.name(cityByKey(c.key)!);
          return (
            <li key={c.key}>
              <button type="button" aria-pressed={on === c.key} onClick={() => onPick(c.key)} aria-label={`${name}: ${c.total}. ${PARTS.map(([l], i) => `${t(l)} ${parts[i]}`).join(t(', '))}`}
                className={cx(cols, 'min-h-8 w-full rounded-[3px] text-start text-[0.8125rem] transition-colors', on === c.key ? 'on-pine bg-pine font-semibold' : 'hover:bg-hover')}>
                <span className="truncate font-semibold">{name}</span>
                <span className="flex h-3 gap-[2px]" aria-hidden><span className="anim-grow flex gap-[2px] overflow-hidden rounded-[2px]" style={{ width: `${(c.total / most) * 100}%` }}>{parts.map((n, i) => n > 0 && <span key={i} className={cx('h-full', PARTS[i][1])} style={{ flex: n }} />)}</span></span>
                <span className="tabular text-end font-semibold">{c.total}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
