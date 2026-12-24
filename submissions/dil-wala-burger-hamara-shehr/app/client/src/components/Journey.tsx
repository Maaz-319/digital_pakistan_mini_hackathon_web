import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Status } from '../../../shared/rules.ts';
import { blockOf, markOf, statusCond } from '../lib/conditions.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { STAGES, cx, pad2, stageOf } from './ui.tsx';

export interface Stage { title?: string; when?: ReactNode; text?: ReactNode; skipped?: boolean }

/**
 * The complaint journey as one connected line of six numbered stages. Finished stages are green, the current one
 * has the colour of its condition, and later ones stay in outline. It runs across when there is room and down when
 * there is not. With `onPick` it explains the process instead: any stage can be opened, and Pine Teal marks it.
 */
export function Journey({ at, stages = [], status, onPick }: { at: number; stages?: Stage[]; status?: Status; onPick?: (n: number) => void }) {
  const { t } = useI18n();
  const cond = status ? statusCond[status] : 'active';
  return (
    <div className="@container">
      <ol className="flex flex-col @3xl:flex-row" aria-label={t('Progress')}>
        {STAGES.map((label, i) => {
          const n = i + 1;
          const s = stages[i] ?? {};
          const now = n === at;
          const done = !onPick && n < at;
          const node = now ? (onPick ? 'bg-mark text-on-mark' : `${markOf[cond]} text-inkblack`) : done ? (s.skipped ? 'border border-dashed border-idle text-muted' : 'bg-good text-inkblack') : 'border border-line-strong text-muted';
          const body = (
            <>
              <span className="flex flex-col items-center self-stretch @3xl:flex-row" aria-hidden>
                <span className={cx('tabular grid size-8 shrink-0 place-items-center rounded-[4px] text-[0.8125rem] font-bold transition-colors duration-300', node)}>{done && !s.skipped ? <Check size={16} strokeWidth={3} /> : pad2(n)}</span>
                {n < 6 && <span className={cx('min-h-3 w-0.5 flex-1 @3xl:h-0.5 @3xl:min-h-0 @3xl:w-auto', done ? 'bg-good/70' : 'bg-line-strong')} />}
              </span>
              <span className={cx('mb-3 block min-w-0 rounded-[4px] border px-3 py-2 @3xl:me-2 @3xl:mt-2.5 @3xl:mb-0 @3xl:flex-1', n === 6 && '@3xl:me-0', now ? (onPick ? 'border-transparent on-pine bg-pine' : blockOf[cond]) : 'border-transparent @3xl:px-0')}>
                <span className={cx('block text-sm leading-snug font-semibold', !now && !done && 'text-muted')}>{s.skipped ? t('Not needed') : t(s.title ?? label)}</span>
                {s.when && <span className="mt-0.5 block text-xs text-muted">{s.when}</span>}
                {now && s.text && <span className="anim-fade mt-1 block max-w-[44ch] text-[0.8125rem] leading-snug opacity-90">{s.text}</span>}
              </span>
            </>
          );
          const cls = 'grid h-full w-full min-w-0 grid-cols-[2rem_1fr] gap-x-3 text-start @3xl:flex @3xl:flex-col @3xl:gap-0';
          return (
            <li key={label} aria-current={now ? 'step' : undefined} className={cx('min-w-0 transition-[flex-grow] duration-400 ease-[var(--ease-calm)] @3xl:basis-0', now ? '@3xl:grow-[2]' : '@3xl:grow')}>
              {onPick ? <button type="button" aria-expanded={now} onClick={() => onPick(n)} className={cx(cls, 'group')}>{body}</button> : <div className={cls}>{body}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
export const stageNow = (s: Status) => stageOf(s) || 1;

const NOW: Record<Status, string> = {
  PENDING: 'Waiting for three neighbours to confirm it.', VERIFIED: 'Neighbours confirmed it. The department has to accept it next.', ACCEPTED: 'The department accepted it. A field team is chosen next.', ASSIGNED: 'A field team has the job.',
  REOPENED: 'Citizens said it was not fixed, so a team is being assigned again.', IN_PROGRESS: 'The team is working on it.', AWAITING_CONFIRMATION: 'The repair is waiting for a citizen to check it.', DISPUTED: 'A citizen says it is not fixed. An admin is reviewing it.',
  RESOLVED: 'A citizen checked the repair and confirmed it.', RESOLVED_UNCONFIRMED: 'No citizen answered in time, so it was closed as unconfirmed.', REJECTED: '',
};
/** Titles, dates and one plain sentence for the stages of a real complaint. Dates come from its public record. */
export function useStageCopy() {
  const { t } = useI18n();
  const f = useFormat();
  return (c: { status: Status; createdAt: number; communityVerified: boolean; events?: { type: string; createdAt: number }[] }): Stage[] => {
    const at = stageNow(c.status);
    const when = (...types: string[]) => { const e = [...(c.events ?? [])].sort((a, b) => b.createdAt - a.createdAt).find((x) => types.includes(x.type)); return e && f.date(e.createdAt); };
    const dates = [f.date(c.createdAt), when('COMMUNITY_VERIFIED'), when('ASSIGNED') ?? when('ACCEPTED'), when('WORK_STARTED'), when('RESOLUTION_SUBMITTED'), when('FIX_CONFIRMED', 'WINDOW_EXPIRED')];
    return dates.map((d, i) => ({
      when: i + 1 <= at ? d : undefined, text: i + 1 === at ? t(NOW[c.status]) : undefined, skipped: i === 1 && at > 2 && !c.communityVerified,
      title: i + 1 !== at ? undefined : c.status === 'ACCEPTED' ? 'Accepted' : c.status === 'REOPENED' ? 'Reopened' : c.status === 'DISPUTED' ? 'Disputed' : c.status === 'RESOLVED_UNCONFIRMED' ? 'Unconfirmed' : undefined,
    }));
  };
}
