import { FileText, Plus } from 'lucide-react';
import { GROUP_LABEL, type StatusGroup } from '../../../../shared/rules.ts';
import { ComplaintTable } from '../../components/ComplaintTable.tsx';
import { MoreFilters, PeriodPick, ResetFilters, SearchBox, StatusPicks, useFilters } from '../../components/ListFilters.tsx';
import { Empty, LinkButton, PageHead, Tabs } from '../../components/ui.tsx';
import { useApi } from '../../lib/api.ts';
import { useI18n } from '../../lib/i18n.tsx';

export default function MyReports() {
  const { t } = useI18n();
  const { get, patch } = useFilters();
  const q = useApi<{ counts: Record<StatusGroup | 'all', number> }>('/dashboard/citizen');
  const n = q.data?.counts;
  const filtered = ['q', 'category', 'priority', 'period', 'group'].some((k) => get(k));
  return (
    <>
      <PageHead title={t('My reports')} action={<LinkButton to="/report" icon={Plus}>{t('Report an Issue')}</LinkButton>} />
      <section className="panel overflow-hidden">
        <div className="border-b border-line"><Tabs label={t('Filter by status')} value={(get('group') || 'all') as StatusGroup | 'all'} onChange={(g) => patch({ group: g === 'all' ? '' : g })} items={[{ key: 'all' as const, label: t('All'), count: n?.all }, ...(Object.keys(GROUP_LABEL) as StatusGroup[]).map((g) => ({ key: g, label: t(GROUP_LABEL[g]), count: n?.[g] }))]} /></div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3"><SearchBox value={get('q')} onChange={(v) => patch({ q: v })} label={t('Search by place, words or ID')} /><MoreFilters on={['category', 'priority', 'period'].filter((k) => get(k)).length}><StatusPicks get={get} patch={patch} skip={['group']} /><PeriodPick get={get} patch={patch} /></MoreFilters>
          <ResetFilters on={filtered} onClick={() => patch({ q: '', category: '', priority: '', period: '', from: '', to: '', group: '' })} /></div>
        <ComplaintTable path="/complaints/mine" get={get} patch={patch} empty={filtered ? undefined : <Empty icon={FileText} title={t('You have not reported anything yet')} action={<LinkButton to="/report" icon={Plus}>{t('Report an Issue')}</LinkButton>} />} />
      </section>
    </>
  );
}
