import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNoteText, type Note } from '../components/AppShell.tsx';
import { Async, Button, Empty, PageHead, cx } from '../components/ui.tsx';
import { post, useApi } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';

export default function Notifications() {
  const { t } = useI18n();
  const f = useFormat();
  const text = useNoteText();
  const { refreshUnread } = useSession();
  const q = useApi<{ items: Note[]; unread: number }>('/notifications');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title={t('Notifications')} action={q.data && q.data.unread > 0 ? <Button variant="secondary" size="sm" onClick={() => post('/notifications/read').then(() => { q.reload(); refreshUnread(); })}>{t('Mark all read')}</Button> : undefined} />
      <div className="panel overflow-hidden">
        <Async q={q}>
          {(d) => d.items.length ? (
            <ul>{d.items.map((n) => (
              <li key={n.id} className="border-t border-line first:border-0">
                <Link to={n.ref ? `/complaints/${n.ref}` : '#'} onClick={() => post('/notifications/read', { id: n.id }).then(refreshUnread)} className={cx('flex gap-4 px-5 py-4 hover:bg-canvas/70', !n.readAt && 'bg-mint/40')}>
                  <span className={cx('mt-2 size-2 shrink-0 rounded-full', n.readAt ? 'bg-line-strong' : 'bg-emerald')} aria-label={n.readAt ? undefined : t('Unread')} />
                  <span><span className={cx('block', !n.readAt && 'font-semibold')}>{text(n)}</span><span className="text-sm text-muted">{f.ago(n.createdAt)}</span></span>
                </Link>
              </li>
            ))}</ul>
          ) : <Empty icon={Bell} title={t('Nothing yet')}>{t('Updates about your reports will appear here.')}</Empty>}
        </Async>
      </div>
    </div>
  );
}
