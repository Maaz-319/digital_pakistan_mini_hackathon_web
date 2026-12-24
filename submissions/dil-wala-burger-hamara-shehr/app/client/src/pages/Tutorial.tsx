import { ArrowLeft, ArrowRight, Building2, Camera, Check, Copy, Flag, Hammer, HardHat, Hourglass, Languages, Link2, MapPin, MapPinned, Scale, ScanEye, ScrollText, SunMoon, ThumbsDown, ThumbsUp, UserRound, Users } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HEAT_LEGEND } from '../components/heat.ts';
import { Button, CondBlock, PriorityBadge, StatusBadge, cx, type Icon } from '../components/ui.tsx';
import { TUTORIAL, type Preview } from '../content/tutorial.ts';
import type { Cond } from '../lib/conditions.ts';
import { useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { tutorialSeen } from '../lib/tour.ts';

const Row = ({ icon: I, children }: { icon: Icon; children: ReactNode }) => (
  <li className="flex items-center gap-3 rounded-[14px] bg-inkblack/30 px-3.5 py-3 text-sm font-semibold"><I size={18} className="shrink-0" aria-hidden />{children}</li>
);
const Pair = () => (
  <div className="grid grid-cols-2 gap-2">
    {(['before', 'after'] as const).map((k) => <figure key={k} className="overflow-hidden rounded-[14px] bg-inkblack/30"><img src={k === 'before' ? '/demo/waste-street.webp' : '/demo/waste-fixed.webp'} alt="" className="aspect-[4/3] w-full object-cover" /><Caption k={k} /></figure>)}
  </div>
);
function Caption({ k }: { k: 'before' | 'after' }) {
  const { t } = useI18n();
  return <figcaption className="px-3 py-2 text-[0.8125rem] font-semibold">{t(k === 'before' ? 'Before' : 'After')}</figcaption>;
}

/** Small pictures of the real screens, drawn with the same badges, colours and symbols. */
function Shown({ what }: { what: Preview }) {
  const { t } = useI18n();
  const list = (rows: [Icon, string][]) => <ul className="grid gap-2">{rows.map(([I, l]) => <Row key={l} icon={I}>{t(l)}</Row>)}</ul>;
  const blocks = (rows: [Cond, Icon, string][]) => <ul className="grid gap-2">{rows.map(([c, I, l]) => <li key={l}><CondBlock cond={c} icon={I}>{t(l)}</CondBlock></li>)}</ul>;
  switch (what) {
    case 'report': return list([[Camera, 'Photos'], [MapPin, 'Location'], [Check, 'Check and send']]);
    case 'confirm': return <ol className="grid grid-cols-3 gap-2">{[1, 2, 3].map((n) => <li key={n} className="grid justify-items-center gap-1.5 rounded-[14px] bg-good py-5 text-inkblack"><UserRound size={22} aria-hidden /><span className="tabular text-sm font-bold">{n}/3</span></li>)}</ol>;
    case 'status': return <ul className="flex flex-wrap gap-2">{(['PENDING', 'VERIFIED', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'RESOLVED', 'REOPENED'] as const).map((s) => <li key={s}><StatusBadge status={s} /></li>)}</ul>;
    case 'decide': return <div className="grid gap-3"><Pair />{list([[ThumbsUp, 'Yes, it is fixed'], [ThumbsDown, 'No, it is not fixed']])}</div>;
    case 'proof': return <Pair />;
    case 'heat': return <div><div dir="ltr" className="flex h-16 overflow-hidden rounded-[14px]" aria-hidden>{HEAT_LEGEND.map((l) => <span key={l.color} className="flex-1" style={{ background: l.color }} />)}</div><p className="mt-2 flex justify-between text-[0.8125rem] font-semibold"><span>{t('1 report')}</span><span>{t('6 or more')}</span></p></div>;
    case 'tools': return list([[MapPinned, 'Home area'], [Languages, 'Language'], [SunMoon, 'Appearance']]);
    case 'priority': return <ul className="grid justify-items-start gap-3">{([['CRITICAL', 91], ['HIGH', 66], ['NORMAL', 43], ['LOW', 18]] as const).map(([l, n]) => <li key={l}><PriorityBadge level={l} score={n} /></li>)}</ul>;
    case 'flow': return blocks([['wait', Hourglass, 'Waiting for review'], ['active', Hammer, 'Being worked on'], ['wait', ScanEye, 'Citizens checking'], ['good', Check, 'Closed']]);
    case 'review': return list([[Scale, 'Disputed repairs'], [Flag, 'False-report flags'], [Copy, 'Possible duplicates']]);
    case 'people': return list([[Users, 'Users'], [HardHat, 'Officers'], [Building2, 'Departments'], [MapPinned, 'Areas']]);
    case 'record': return list([[ScrollText, 'Audit log'], [Link2, 'Linked, unbroken entries']]);
  }
}

/** Opens by itself after the first sign-in, and from the menu whenever someone wants it again. */
export default function Tutorial() {
  const { t } = useI18n();
  const { user } = useSession();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const steps = TUTORIAL[user!.role];
  const [at, setAt] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const s = steps[at];
  const last = at === steps.length - 1;
  const go = (n: number) => { moved.current = true; setAt(n); };
  // The new step is read out, and keyboard users stay in place.
  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }); }, [at]);
  const leave = (to = from ?? homeFor(user!.role)) => { tutorialSeen(user!); nav(to, { replace: true }); };
  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0 max-w-2xl"><h1 className="headline">{t('Welcome to Hamara Shehr')}</h1><p className="mt-1.5 text-sm text-muted">{t('A short tour of what you can do here. You can leave it at any time.')}</p></div>
        <Button variant="secondary" onClick={() => leave()}>{t('Skip the tutorial')}</Button>
      </header>
      <div className="grid gap-5 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <nav aria-label={t('Steps')} className="tile overflow-hidden">
          <ol className="grid grid-flow-col auto-cols-fr lg:grid-flow-row lg:auto-cols-auto">
            {steps.map((x, i) => (
              <li key={x.title} className="border-line not-first:border-s lg:not-first:border-s-0 lg:not-first:border-t">
                <button type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${i + 1}. ${t(x.title)}`} onClick={() => go(i)} className={cx('flex min-h-12 w-full items-center gap-3 px-3 py-2.5 text-start text-sm font-medium transition-colors max-lg:justify-center', i === at ? 'bg-raised font-semibold text-accent neu-in-sm' : 'hover:bg-hover')}>
                  <span className={cx('tabular grid size-6.5 shrink-0 place-items-center rounded-full text-xs font-bold', i === at ? 'bg-mark text-on-mark' : i < at ? 'bg-good text-inkblack' : 'bg-raised neu-in-sm')}>{i < at ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}</span>
                  <span className="min-w-0 leading-snug max-lg:sr-only">{t(x.title)}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <section key={at} aria-labelledby="step-h" className="tile anim-fade overflow-hidden md:grid! md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col p-4 sm:p-6">
            <p className="text-[0.8125rem] font-semibold text-muted">{t('Step {n} of {total}', { n: at + 1, total: steps.length })}</p>
            <h2 id="step-h" ref={head} tabIndex={-1} className="headline mt-1 outline-none">{t(s.title)}</h2>
            <p className="mt-2 max-w-[52ch]">{t(s.text)}</p>
            <ul className="mt-5 grid gap-3">{s.points.map((p) => <li key={p} className="flex gap-3 text-sm"><Check size={17} className="mt-0.5 shrink-0 text-good-ink" aria-hidden /><span className="min-w-0 max-w-[56ch]">{t(p)}</span></li>)}</ul>
            <p className="mt-6"><Button variant="secondary" size="sm" onClick={() => leave(s.to)}>{t(s.button)}</Button></p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-8">
              <Button variant="ghost" disabled={at === 0} onClick={() => go(at - 1)}><ArrowLeft size={17} className="rtl:rotate-180" aria-hidden />{t('Back')}</Button>
              {last ? <Button onClick={() => leave()}>{t('Finish and start')}</Button> : <Button onClick={() => go(at + 1)}>{t('Next')}<ArrowRight size={17} className="rtl:rotate-180" aria-hidden /></Button>}
            </div>
          </div>
          <div className="on-pine flex min-w-0 flex-col justify-center bg-pine p-5 sm:p-7" aria-hidden><div className="w-full"><Shown what={s.preview} /></div></div>
        </section>
      </div>
    </div>
  );
}
