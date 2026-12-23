import type { StatusGroup } from '../../../../shared/rules.ts';
import { Async, PageHead } from '../../components/ui.tsx';
import { useApi } from '../../lib/api.ts';
import { useI18n } from '../../lib/i18n.tsx';
import { ReportList } from './Dashboard.tsx';

export default function MyReports() {
  const { t } = useI18n();
  const q = useApi<{ counts: Record<StatusGroup | 'all', number> }>('/dashboard/citizen');
  return (
    <>
      <PageHead title={t('My reports')} />
      <Async q={q}>{(d) => <ReportList counts={d.counts} pageSize={12} />}</Async>
    </>
  );
}
