import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Complaint } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { PriorityBadge, StatusCell, cx } from './ui.tsx';

export function DueLabel({ c, short }: { c: Pick<Complaint, 'dueAt' | 'overdue' | 'status'>; short?: boolean }) {
  const f = useFormat();
  const { t } = useI18n();
  if (!c.dueAt || ['RESOLVED', 'RESOLVED_UNCONFIRMED', 'REJECTED', 'AWAITING_CONFIRMATION'].includes(c.status)) return null;
  if (short) return <span className={cx('block', c.overdue ? 'font-medium text-crit-ink' : 'text-muted')}>{c.overdue ? t('Overdue') : t('Due {when}', { when: f.ago(c.dueAt) })}</span>;
  return (
    <span className={cx('inline-flex items-center gap-1 text-[0.8125rem] font-medium', c.overdue ? 'text-crit-ink' : 'text-muted')}>
      <Clock size={14} aria-hidden />
      {c.overdue ? t('Overdue, was due {when}', { when: f.ago(c.dueAt) }) : t('Due {when}', { when: f.ago(c.dueAt) })}
    </span>
  );
}
/** One complaint in a list. Used by every role so the same record always looks the same. */
export function ReportRow({ c, showDue }: { c: Complaint; showDue?: boolean }) {
  const f = useFormat();
  const { t } = useI18n();
  return (
    <li className="@container border-t border-line first:border-t-0">
      <Link to={`/complaints/${c.ref}`} className="flex items-start gap-3.5 px-4 py-3 transition-colors hover:bg-tint @2xl:items-center sm:px-5">
        {c.photo && <img src={c.photo.replace(/^(\/demo\/.+)\.webp$/, '$1-sm.webp')} alt="" loading="lazy" className="h-14 w-18 shrink-0 rounded-[10px] object-cover" />}
        <div className="min-w-0 flex-1">
          <p dir="auto" className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold">{c.title}</p>
          <p className="mt-0.5 text-[0.8125rem] text-muted">
            <span dir="ltr" className="tnum">{c.ref}</span> · {f.name(c.category)}{c.area && <> <span className="whitespace-nowrap">· {f.name(c.area)}</span></>} <span className="whitespace-nowrap">· {f.ago(c.createdAt)}</span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-end gap-x-5 gap-y-2.5 @2xl:hidden"><StatusCell status={c.status} /><PriorityBadge level={c.priority.level} /></div>
          {showDue && <div className="mt-1"><DueLabel c={c} /></div>}
        </div>
        {/* Fixed columns, so priorities and statuses line up from row to row. The row's own width decides, not the screen's. */}
        <div className="hidden shrink-0 items-center gap-5 @2xl:flex">
          <PriorityBadge level={c.priority.level} score={c.priority.score} />
          <StatusCell status={c.status} />
        </div>
      </Link>
      <span className="sr-only">{c.confirmations === 1 ? t('1 confirmation') : t('{n} confirmations', { n: c.confirmations })}</span>
    </li>
  );
}
