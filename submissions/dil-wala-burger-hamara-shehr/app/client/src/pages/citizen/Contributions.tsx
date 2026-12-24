import { Award } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { POINTS } from '../../../../shared/rules.ts';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import { Async, Bento, BentoLoading, Empty, LinkButton, PageHead, Pager, StatTile, Tile } from '../../components/ui.tsx';
import { useApi } from '../../lib/api.ts';
import { useFormat, useI18n } from '../../lib/i18n.tsx';

interface Data { total: number; reports: number; confirmations: number; items: { id: number; reason: keyof typeof POINTS; points: number; createdAt: number; ref: string; title: string }[] }
const SIZE = 10;

export default function Contributions() {
  const { t } = useI18n();
  const f = useFormat();
  const q = useApi<Data>('/contributions');
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [page, setPage] = useState(1);
  return (
    <>
      <PageHead title={t('Contributions')}>{t('Your report earns {a} points and a helpful confirmation earns {b}, but only after the report is verified by neighbours or accepted by the department.', { a: POINTS.REPORT_VERIFIED, b: POINTS.HELPED_VERIFY })}</PageHead>
      <Async q={q} loading={<BentoLoading />}>
        {(d) => {
          const rows = d.items.filter((p) => (!reason || p.reason === reason) && `${p.ref} ${p.title}`.toLowerCase().includes(text.toLowerCase()));
          return (
            <Bento>
              <StatTile at="12 6 6" tone="pine" className="pin-corner" icon={Award} note={t('Earned when neighbours or the department agree with you.')} label={t('Contribution points')} value={d.total} />
              <StatTile at="6 3 3" label={t('Reports submitted')} value={d.reports} />
              <StatTile at="6 3 3" label={t('Reports confirmed')} value={d.confirmations} />
              <Tile at="12" pad={false} className="overflow-hidden">
                <h2 className="feature px-4 pt-4 pb-3 sm:px-5">{t('History')}</h2>
                {!d.items.length ? <Empty icon={Award} title={t('No points yet')} action={<LinkButton to="/explore">{t('Find reports to confirm')}</LinkButton>}>{t('Report a problem or confirm one near you to begin.')}</Empty> : (
                  <>
                    <div className="flex flex-wrap gap-2.5 px-4 pb-4 sm:px-5"><SearchBox value={text} onChange={(v) => { setText(v); setPage(1); }} label={t('Search by title or ID')} /><Pick label={t('Type')} all={t('All contributions')} value={reason} onChange={(v) => { setReason(v); setPage(1); }} options={[['REPORT_VERIFIED', t('Your reports')], ['HELPED_VERIFY', t('Your confirmations')]]} /></div>
                    {rows.length ? (
                      <table className="grid-table">
                        <thead className="max-sm:sr-only"><tr><th scope="col">{t('Points')}</th><th scope="col">{t('For')}</th><th scope="col">{t('Report')}</th><th scope="col">{t('Date')}</th></tr></thead>
                        <tbody>{rows.slice((page - 1) * SIZE, page * SIZE).map((p) => (
                          <tr key={p.id} className="max-sm:grid max-sm:grid-cols-[3.25rem_1fr] max-sm:px-4 max-sm:py-3 max-sm:[&>td]:p-0!">
                            <td className="tnum text-base font-semibold text-good-ink max-sm:row-span-3" dir="ltr">+{p.points}</td>
                            <td className="font-medium">{p.reason === 'REPORT_VERIFIED' ? t('Your report was verified') : t('You helped verify a report')}</td>
                            <td className="min-w-0"><Link to={`/complaints/${p.ref}`} className="link" dir="ltr">{p.ref}</Link> <bdi className="text-fg/80">{p.title}</bdi></td>
                            <td className="whitespace-nowrap text-muted">{f.date(p.createdAt)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    ) : <Empty icon={Award} title={t('Nothing matches')}>{t('Try fewer filters.')}</Empty>}
                    <Pager page={page} pageSize={SIZE} total={rows.length} onPage={setPage} />
                  </>
                )}
              </Tile>
            </Bento>
          );
        }}
      </Async>
    </>
  );
}
