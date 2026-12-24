import { AlertTriangle, Bell, CheckCheck, CheckCircle2, HardHat, MapPinned, PackageCheck, RotateCcw, Send, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { noteLink, useNoteText, type Note } from '../components/AppShell.tsx';
import { Async, Button, Empty, PageHead, Segmented, cx } from '../components/ui.tsx';
import { post, useApi } from '../lib/api.ts';
import { markOf, textOf, type Cond } from '../lib/conditions.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { dayKey } from '../lib/place.ts';
import { useSession } from '../lib/session.tsx';

/** The symbol of each update and the condition it reports. */
const ICON: Record<string, [typeof Bell, Cond]> = {
  SUBMITTED: [Send, 'wait'], CONFIRMATION: [CheckCheck, 'good'], VERIFIED: [ShieldCheck, 'good'], ACCEPTED: [CheckCircle2, 'active'], ASSIGNED: [HardHat, 'active'], STATUS: [HardHat, 'active'],
  RESOLUTION: [PackageCheck, 'wait'], CONFIRMED: [CheckCircle2, 'good'], REJECTED: [XCircle, 'crit'], REOPENED: [RotateCcw, 'crit'], DISPUTED: [AlertTriangle, 'wait'],
  AREA_ADDED: [MapPinned, 'good'], AREA_LINKED: [MapPinned, 'good'], AREA_DECLINED: [MapPinned, 'wait'],
};

export default function Notifications() {
  const { t } = useI18n();
  const f = useFormat();
  const text = useNoteText();
  const { refreshUnread } = useSession();
  const [only, setOnly] = useState<'all' | 'new'>('all');
  const q = useApi<{ items: Note[]; unread: number }>('/notifications');
  return (
    <>
      <PageHead title={t('Notifications')} action={q.data && q.data.unread > 0 ? <Button variant="secondary" size="sm" onClick={() => post('/notifications/read').then(() => { q.reload(); refreshUnread(); })}>{t('Mark all read')}</Button> : undefined} />
      <Async q={q}>
        {(d) => {
          const items = only === 'new' ? d.items.filter((n) => !n.readAt) : d.items;
          const today = dayKey();
          const groups = ([['Today', items.filter((n) => dayKey(n.createdAt) === today)], ['Earlier', items.filter((n) => dayKey(n.createdAt) !== today)]] as const).filter(([, x]) => x.length);
          return (
            <>
              <Segmented label={t('Show')} value={only} onChange={setOnly} items={[{ key: 'all', label: t('All') }, { key: 'new', label: t('{n} unread', { n: d.unread }) }]} className="mb-3" />
              <div className="grid gap-6">
                {groups.length ? groups.map(([title, list]) => (
                  <section key={title} className="tile overflow-hidden">
                    <h2 className="border-b border-line px-4 py-2.5 text-[0.8125rem] text-muted sm:px-5">{t(title)}</h2>
                    <ul>{list.map((n) => {
                      const [I, cond] = ICON[n.type] ?? [Bell, 'idle'];
                      return (
                        <li key={n.id} className="border-t border-line first:border-0">
                          <Link to={noteLink(n)} onClick={() => post('/notifications/read', { id: n.id }).then(refreshUnread)} className={cx('flex items-start gap-3.5 px-4 py-3 transition-colors hover:bg-hover sm:px-5', !n.readAt && 'bg-tint')}>
                            <span className={cx('grid size-8 shrink-0 place-items-center rounded-[14px]', n.readAt ? 'bg-fg/10' : `${markOf[cond]} text-inkblack`)}><I size={16} className={n.readAt ? textOf[cond] : undefined} aria-hidden /></span>
                            <span className="min-w-0 flex-1"><span className={cx('block text-sm', !n.readAt && 'font-semibold')}>{text(n)}</span><span className="text-xs text-muted">{f.ago(n.createdAt)}</span></span>
                            {!n.readAt && <span className="self-center rounded-[10px] bg-mark px-1.5 py-0.5 text-xs font-semibold text-on-mark">{t('New')}</span>}
                          </Link>
                        </li>
                      );
                    })}</ul>
                  </section>
                )) : <div className="tile"><Empty icon={Bell} title={only === 'new' ? t('You have read everything') : t('Nothing yet')}>{only === 'new' ? undefined : t('Updates about your reports will appear here.')}</Empty></div>}
              </div>
            </>
          );
        }}
      </Async>
    </>
  );
}
