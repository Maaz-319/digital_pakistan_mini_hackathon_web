import { ArrowDown, ArrowUp, ChevronDown, Minus } from 'lucide-react';
import { useState } from 'react';
import { BAND_LABEL, MIN_ACTIVE_USERS, bandOf, type HealthBand, type HealthResult } from '../../../shared/rules.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { HEX, bandCond } from '../lib/conditions.ts';
import { BandLabel, Counter, Tile, cx, type Tone } from './ui.tsx';

const BANDS: [HealthBand, number, number][] = [['CRITICAL', 0, 40], ['MODERATE', 40, 60], ['MINOR', 60, 80], ['HEALTHY', 80, 100]];

const R = 84;
/** A point on the half circle, where 0 is the left end and 100 the right one. */
const on = (v: number, r = R) => { const a = Math.PI * (1 - v / 100); return [100 + r * Math.cos(a), 98 - r * Math.sin(a)] as const; };
const arc = (a: number, b: number) => { const [x, y] = on(a); const [u, w] = on(b); return `M${x} ${y}A${R} ${R} 0 0 1 ${u} ${w}`; };

/** The 0 to 100 scale bent into a half circle. The four bands are marked, and the score fills it from the left. */
export function ScoreArc({ score, label }: { score: number | null; label?: string }) {
  const { t } = useI18n();
  const band = score === null ? null : bandOf(score);
  return (
    <div dir="ltr" className="relative mx-auto w-full max-w-[17rem]">
      <svg viewBox="0 0 200 112" className="block w-full" role="img" aria-label={score === null ? t('Insufficient Data') : `${score} / 100, ${t(BAND_LABEL[band!])}`}>
        {BANDS.map(([b, a, z]) => <path key={b} d={arc(a + (a ? 0.7 : 0), z - (z < 100 ? 0.7 : 0))} fill="none" stroke={HEX[bandCond[b]]} strokeOpacity={b === band ? 0.42 : 0.24} strokeWidth="14" />)}
        {score !== null && score > 0 && <path d={arc(0, Math.min(score, 99.9))} fill="none" stroke={HEX[bandCond[band!]]} strokeWidth="14" pathLength={1} strokeDasharray="1 1" className="arc-fill" />}
        {score !== null && (() => { const [x, y] = on(score, 71); const [u, w] = on(score, 97); return <line x1={x} y1={y} x2={u} y2={w} stroke="var(--color-fg)" strokeWidth="2.6" />; })()}
        {[0, 40, 60, 80, 100].map((v) => { const [x, y] = on(v, v === 0 || v === 100 ? R : 63); return <text key={v} x={x} y={v === 0 || v === 100 ? 110 : y + 2} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--color-muted)">{v}</text>; })}
      </svg>
      <div className="absolute inset-x-0 bottom-[7%] text-center">
        {score === null ? <p className="px-6 text-sm leading-tight font-semibold">{label ?? '—'}</p> : <p className="text-[2.5rem] leading-none font-semibold tracking-[-0.04em]"><Counter value={score} /></p>}
      </div>
    </div>
  );
}
export function Change({ now, before }: { now: number; before: number | null }) {
  const { t } = useI18n();
  if (before === null) return <span className="text-sm text-muted">{t('Not enough history to compare')}</span>;
  const d = now - before;
  const I = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Minus;
  return <span className={cx('inline-flex items-start gap-1.5 text-[0.8125rem] leading-snug font-semibold', d > 0 ? 'text-good-ink' : d < 0 ? 'text-crit-ink' : 'text-muted')}><I size={15} strokeWidth={2.6} className="mt-px shrink-0" aria-hidden />{d === 0 ? t('Same as 30 days ago') : d > 0 ? t('{n} points better than 30 days ago', { n: d }) : t('{n} points worse than 30 days ago', { n: -d })}</span>;
}

/** The Civic Health Score with every penalty shown, or a plain statement that there is not enough data. */
export function HealthPanel({ place, open: startOpen = false, at, rows, tone = 'plain' }: { place: { name: string; health: HealthResult; previous: number | null; population: number | null; populationSource?: string }; open?: boolean; at?: string; rows?: number; tone?: Tone }) {
  const { t } = useI18n();
  const f = useFormat();
  const [open, setOpen] = useState(startOpen);
  const h = place.health;
  const worst = h.state === 'OK' ? [...h.factors].sort((a, b) => b.penalty - a.penalty)[0] : null;
  return (
    <Tile at={at} rows={rows} tone={tone} label={t('Civic Health Score')} className="justify-between">
      <div className="flex items-start justify-between gap-4"><h2 className="feature">{t('Civic Health Score')}</h2><p className="pt-0.5 text-end text-[0.8125rem] text-muted">{place.name}</p></div>
      <div className="my-4"><ScoreArc score={h.state === 'OK' ? h.score : null} label={t('Insufficient Data')} /></div>
      {h.state === 'OK' ? (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5"><BandLabel band={h.band} /></div>
          <p className="mt-2"><Change now={h.score} before={place.previous} /></p>
          {!open && worst && worst.penalty > 0 && <p className="mt-2 text-[0.8125rem] text-muted">{t('Loses the most points for: {what}', { what: t(worst.label) })}</p>}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-4 flex w-full items-center justify-between border-t border-line-strong pt-3 text-[0.8125rem] font-semibold">
            {t('How this score is made')}<ChevronDown size={18} className={cx('transition-transform duration-200', open && 'rotate-180')} aria-hidden />
          </button>
          {open && (
            <div className="anim-fade mt-3">
              <p className="tnum mb-3 text-[0.8125rem] text-muted">{t('100 minus {p} penalty points = {s}', { p: h.penalty, s: h.score })}</p>
              <ul className="grid gap-3">
                {h.factors.map((x) => (
                  <li key={x.key}>
                    <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]"><span className="font-medium">{t(x.label)}</span><span dir="ltr" className="tabular font-semibold whitespace-nowrap">−{x.penalty}<span className="font-normal text-muted"> / {x.max}</span></span></div>
                    <div className="mt-1.5 h-1.5 rounded-[1px] bg-fg/12"><div className="anim-grow h-full rounded-[1px] bg-fg" style={{ width: `${(x.penalty / x.max) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">{t('Resident figure used: {n}.', { n: f.n(place.population ?? 0) })} {place.populationSource ? `${t(place.populationSource)}. ` : ''}{t('The affected share uses the size bands chosen by reporters, not a count.')}</p>
            </div>
          )}
        </div>
      ) : <p className="text-sm text-muted">{h.activeUsers < MIN_ACTIVE_USERS ? t('{n} active users. A score needs at least {min}.', { n: h.activeUsers, min: MIN_ACTIVE_USERS }) : t('No resident figure has been recorded for this area.')}</p>}
    </Tile>
  );
}
