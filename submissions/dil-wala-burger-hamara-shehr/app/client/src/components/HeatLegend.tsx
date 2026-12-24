import { useI18n } from '../lib/i18n.tsx';
import { PIN, PIN_LABEL } from './CivicMap.tsx';
import { HEAT_LEGEND } from './heat.ts';

export function HeatLegend({ brief, urgent }: { brief?: boolean; urgent?: boolean }) {
  const { t } = useI18n();
  return (
    <div>
      <p className="text-[0.8125rem] font-semibold">{urgent ? t('How much urgent work sits close together') : t('How many reports sit close together')}</p>
      <div dir="ltr" className="mt-2 flex h-3.5 overflow-hidden rounded-[2px]" aria-hidden>{HEAT_LEGEND.map((l) => <span key={l.color} className="flex-1" style={{ background: l.color }} />)}</div>
      <ol dir="ltr" className="mt-1.5 grid grid-cols-5 text-center text-xs leading-tight text-muted">{urgent ? <><li className="col-span-2 text-start">{t('Less urgent')}</li><li className="col-span-3 text-end">{t('More urgent')}</li></> : ['1', '2', '3', '4–5', '6+'].map((n, i) => <li key={n} title={t(HEAT_LEGEND[i].label)}><span className="sr-only">{t(HEAT_LEGEND[i].label)}</span><span aria-hidden className="tnum">{n}</span></li>)}</ol>
      {!brief && <p className="mt-2 text-xs text-muted">{urgent ? t('Each report is weighed by its priority score, so one critical report counts more than two small ones.') : t('The palest tone is a single report. The darkest is six or more in nearly the same place. Contour lines mark each step, and zooming in separates them.')}</p>}
    </div>
  );
}
/** The seven looks of a report on the map. Solid and outlined pins keep the two greens and the two reds apart. */
export function StatusLegend() {
  const { t } = useI18n();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {(Object.keys(PIN) as (keyof typeof PIN)[]).map((k) => <li key={k} className="flex items-center gap-1.5"><span className="size-3 shrink-0 rounded-full border-2" style={{ background: PIN[k].fill, borderColor: PIN[k].ring }} aria-hidden />{t(PIN_LABEL[k])}</li>)}
    </ul>
  );
}
