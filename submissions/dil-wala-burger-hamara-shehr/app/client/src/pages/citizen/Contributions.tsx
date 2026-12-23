import { Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import { POINTS } from '../../../../shared/rules.ts';
import { Async, Empty, LinkButton, PageHead, StatStrip } from '../../components/ui.tsx';
import { useApi } from '../../lib/api.ts';
import { useFormat, useI18n } from '../../lib/i18n.tsx';

export default function Contributions() {
  const { t } = useI18n();
  const f = useFormat();
  const q = useApi<{ total: number; reports: number; confirmations: number; items: { id: number; reason: keyof typeof POINTS; points: number; createdAt: number; ref: string; title: string }[] }>('/contributions');
  return (
    <div className="mx-auto max-w-4xl">
      <PageHead title={t('Contributions')}>{t('Your report earns {a} points and a helpful confirmation earns {b}, but only after the report is verified by neighbours or accepted by the department.', { a: POINTS.REPORT_VERIFIED, b: POINTS.HELPED_VERIFY })}</PageHead>
      <Async q={q}>
        {(d) => (
          <div className="grid gap-6">
            <StatStrip items={[{ label: t('Contribution points'), value: d.total }, { label: t('Reports submitted'), value: d.reports }, { label: t('Reports confirmed'), value: d.confirmations }]} />
            <section className="panel overflow-hidden">
              <h2 className="border-b border-line px-5 py-4 text-lg">{t('History')}</h2>
              {d.items.length ? (
                <ul>{d.items.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 border-t border-line px-5 py-3.5 first:border-0">
                    <span className="tnum w-12 text-lg font-semibold text-emerald" dir="ltr">+{p.points}</span>
                    <div className="min-w-0 flex-1"><p className="font-semibold">{p.reason === 'REPORT_VERIFIED' ? t('Your report was verified') : t('You helped verify a report')}</p><Link to={`/complaints/${p.ref}`} className="block truncate text-sm text-muted hover:text-emerald"><span dir="ltr">{p.ref}</span>: <bdi>{p.title}</bdi></Link></div>
                    <span className="text-sm whitespace-nowrap text-muted">{f.date(p.createdAt)}</span>
                  </li>
                ))}</ul>
              ) : <Empty icon={Award} title={t('No points yet')} action={<LinkButton to="/explore">{t('Find reports to confirm')}</LinkButton>}>{t('Report a problem or confirm one near you to begin.')}</Empty>}
            </section>
          </div>
        )}
      </Async>
    </div>
  );
}
