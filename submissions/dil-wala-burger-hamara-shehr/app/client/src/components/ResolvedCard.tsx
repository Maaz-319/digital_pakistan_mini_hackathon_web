import { CircleCheckBig } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cityByKey } from '../../../shared/cities.ts';
import type { Complaint } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { DemoTag, cx } from './ui.tsx';

/** A finished repair, with the photo from before beside the one from after. `big` is the lead story of a group. */
export function ResolvedCard({ c, big }: { c: Complaint; big?: boolean }) {
  const { t } = useI18n();
  const f = useFormat();
  const place = [c.area && f.name(c.area), c.city && f.name(cityByKey(c.city))].filter(Boolean).join(t(', '));
  const days = c.closedAt ? Math.max(1, Math.round((c.closedAt - c.createdAt) / 86_400_000)) : null;
  return (
    <Link to={`/complaints/${c.ref}`} className={cx('tile tile-link group h-full overflow-hidden')}>
      <span className="grid grid-cols-2 gap-px">
        {([['Before', c.photo], ['After', c.after]] as const).map(([l, u]) => u && (
          <span key={l} className="block min-w-0">
            <span className={cx('block overflow-hidden bg-raised', big ? 'h-44 sm:h-60' : 'h-36')}><img src={u} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-[var(--ease-calm)] group-hover:scale-[1.03]" /></span>
            <span className={cx('flex items-center gap-1.5 border-b border-line px-4 py-1.5 text-xs font-semibold', l === 'After' ? 'text-good-ink' : 'text-muted')}>{l === 'After' && <CircleCheckBig size={13} aria-hidden />}{t(l)}</span>
          </span>
        ))}
      </span>
      <span className="flex flex-1 flex-col gap-3 p-4">
        <span className="block">
          <h3 dir="auto" className={big ? 'feature' : 'text-[0.9375rem] leading-snug'}>{c.title}</h3>
          <span className="mt-0.5 block text-[0.8125rem] text-muted">{place}</span>
        </span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[0.8125rem]">
          <span className={cx('font-semibold', c.status === 'RESOLVED' ? 'text-good-ink' : 'text-idle-ink')}>{c.status === 'RESOLVED' ? t('Confirmed by citizens') : t('Not yet confirmed')}</span>
          <span className="text-muted">{days !== null && (days === 1 ? t('Closed in 1 day') : t('Closed in {n} days', { n: days }))}{c.closedAt ? ` · ${f.ago(c.closedAt)}` : ''}</span>
          {c.isDemo && <DemoTag />}
        </span>
      </span>
    </Link>
  );
}
