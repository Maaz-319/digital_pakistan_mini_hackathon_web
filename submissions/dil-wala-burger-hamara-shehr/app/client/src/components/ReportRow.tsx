import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Complaint } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { PriorityBadge, StatusBadge, cx } from './ui.tsx';

export function DueLabel({ c }: { c: Pick<Complaint, 'dueAt' | 'overdue' | 'status'> }) {
  const f = useFormat();
  const { t } = useI18n();
  if (!c.dueAt || ['RESOLVED', 'RESOLVED_UNCONFIRMED', 'REJECTED', 'AWAITING_CONFIRMATION'].includes(c.status)) return null;
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap', c.overdue ? 'text-danger' : 'text-muted')}>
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
      <Link to={`/complaints/${c.ref}`} className="flex items-start gap-4 px-4 py-3.5 transition-colors hover:bg-canvas/70 @2xl:items-center">
        {c.photo && <img src={c.photo} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg border border-line object-cover" />}
        <div className="min-w-0 flex-1">
          <p dir="auto" className="line-clamp-2 font-semibold">{c.title}</p>
          <p className="mt-0.5 text-sm text-muted">
            <span dir="ltr" className="tnum">{c.ref}</span> · {f.name(c.category)}{c.area ? ` · ${f.name(c.area)}` : ''} <span className="whitespace-nowrap">· {f.ago(c.createdAt)}</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 @2xl:hidden"><StatusBadge status={c.status} /><PriorityBadge level={c.priority.level} /></div>
          {showDue && <div className="mt-1"><DueLabel c={c} /></div>}
        </div>
        {/* Fixed columns, so priorities and statuses line up from row to row. The row's own width decides, not the screen's. */}
        <div className="hidden shrink-0 items-center gap-4 @2xl:flex">
          <span className="flex w-24"><PriorityBadge level={c.priority.level} score={c.priority.score} /></span>
          <span className="flex min-w-47 justify-start"><StatusBadge status={c.status} /></span>
        </div>
      </Link>
      <span className="sr-only">{t('{n} confirmations', { n: c.confirmations })}</span>
    </li>
  );
}
