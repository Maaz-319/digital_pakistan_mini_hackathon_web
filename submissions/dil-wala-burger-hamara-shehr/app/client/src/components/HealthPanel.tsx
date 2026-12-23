import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { MIN_ACTIVE_USERS } from '../../../shared/rules.ts';
import type { AreaHealth } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { BandLabel, bandColor, cx } from './ui.tsx';

export function ScoreDial({ score, color, size = 116 }: { score: number; color: string; size?: number }) {
  const r = 50;
  const len = 2 * Math.PI * r * 0.75;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full rotate-[135deg]" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} opacity=".16" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${len} 999`} />
        {score > 0 && <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(len * score) / 100} 999`} />}
      </svg>
      <span dir="ltr" className="tnum absolute inset-0 grid place-content-center text-center text-[2rem] leading-none font-semibold tracking-tight">{score}<span className="mt-1 text-xs font-medium tracking-normal text-muted">/ 100</span></span>
    </div>
  );
}
/** The Civic Health Score with every penalty shown, or a plain statement that there is not enough data. */
export function HealthPanel({ area, open: startOpen = false }: { area: AreaHealth; open?: boolean }) {
  const { t } = useI18n();
  const f = useFormat();
  const [open, setOpen] = useState(startOpen);
  const h = area.health;
  return (
    <section className="panel p-5" aria-label={t('Civic Health Score')}>
      <div className="flex items-center gap-5">
        {h.state === 'OK' ? <ScoreDial score={h.score} color={bandColor[h.band]} /> : <div className="grid size-[116px] shrink-0 place-items-center rounded-full border-[9px] border-ink/8 text-2xl text-muted" aria-hidden>—</div>}
        <div className="min-w-0">
          <h2 className="text-sm font-medium tracking-normal text-muted">{t('Civic Health Score')}</h2>
          <p className="text-xl font-semibold tracking-tight">{f.name(area)}</p>
          <div className="mt-1.5">
            {h.state === 'OK' ? <BandLabel band={h.band} /> : <><p className="font-semibold">{t('Insufficient Data')}</p><p className="text-sm text-muted">{h.activeUsers < MIN_ACTIVE_USERS ? t('{n} active users. A score needs at least {min}.', { n: h.activeUsers, min: MIN_ACTIVE_USERS }) : t('No resident figure has been recorded for this area.')}</p></>}
          </div>
        </div>
      </div>
      {h.state === 'OK' && (
        <>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-4 flex w-full items-center justify-between border-t border-line pt-3 text-sm font-semibold text-emerald">
            {t('How this score is made')}<ChevronDown size={17} className={cx('transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
          {open && (
            <div className="anim-fade mt-3">
              <p className="tnum mb-3 text-sm text-muted">{t('100 minus {p} penalty points = {s}', { p: h.penalty, s: h.score })}</p>
              <ul className="grid gap-3">
                {h.factors.map((x) => (
                  <li key={x.key}>
                    <div className="flex justify-between gap-3 text-sm"><span className="font-medium">{t(x.label)}</span><span dir="ltr" className="tnum whitespace-nowrap text-muted">−{x.penalty} / {x.max}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-gold/20"><div className="h-full rounded-full bg-gold" style={{ width: `${(x.penalty / x.max) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted">{t('Resident figure used: {n}.', { n: f.n(area.population ?? 0) })} {t(area.populationSource)}. {t('The affected share uses the size bands chosen by reporters, not a count.')}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
