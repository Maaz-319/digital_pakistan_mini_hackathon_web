import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUp, ImagePlus, Info, Loader2, Siren, X } from 'lucide-react';
import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type ComponentType, type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { BAND_LABEL, MAX_FILES, PRIORITY_LABEL, STATUS_LABEL, type HealthBand, type Priority, type Status } from '../../../shared/rules.ts';
import type { ApiError } from '../lib/api.ts';
import { STATUS_ICON, bandCond, blockOf, markOf, priorityCond, statusCond, textOf, type Cond } from '../lib/conditions.ts';
import { useI18n } from '../lib/i18n.tsx';
import { kb, preparePhoto } from '../lib/photos.ts';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export type Icon = ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean }>;

/* ---------- Buttons ---------- */

const variants = {
  /* The fill comes from the surface: Pine Teal on dark and light tiles, Cornsilk on teal ones. */
  primary: 'bg-fill text-on-fill neu-glow hover:bg-fill-hover active:shadow-[inset_3px_3px_7px_rgb(0_0_0/0.4)]',
  secondary: 'bg-surface text-fg neu-sm hover:text-accent hover:bg-hover active:neu-in-sm',
  ghost: 'text-fg hover:neu-sm active:neu-in-sm',
  danger: 'bg-crit text-inkblack neu-sm hover:brightness-110 active:shadow-[inset_3px_3px_7px_rgb(0_0_0/0.4)]',
  /* The one Cornsilk button of a dark page. */
  light: 'bg-mark text-on-mark neu-sm hover:bg-mark-hover active:shadow-[inset_3px_3px_7px_rgb(0_0_0/0.4)]',
};
const sizes = { sm: 'min-h-9 px-3.5 text-[0.8125rem] gap-1.5', md: 'min-h-11 px-5 text-sm gap-2', lg: 'min-h-12 px-6 text-[0.9375rem] gap-2' };
export const btn = (v: keyof typeof variants = 'primary', s: keyof typeof sizes = 'md', extra = '') =>
  cx('inline-flex items-center justify-center rounded-[var(--radius-control)] font-semibold text-center leading-tight transition-[background-color,box-shadow,color,transform] duration-150 active:scale-[0.985] disabled:opacity-55 disabled:active:scale-100', variants[v], sizes[s], extra);

export function Button({ variant, size, busy, icon: I, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: keyof typeof sizes; busy?: boolean; icon?: Icon }) {
  return (
    <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={btn(variant, size, className)}>
      {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : I && <I size={16} className="shrink-0" aria-hidden />}
      {children}
    </button>
  );
}
export function LinkButton({ to, variant, size, icon: I, className, children }: { to: string; variant?: keyof typeof variants; size?: keyof typeof sizes; icon?: Icon; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={btn(variant, size, className)}>
      {I && <I size={16} className="shrink-0" aria-hidden />}
      {children}
    </Link>
  );
}

/* ---------- Form fields ---------- */

export function Field({ label, error, hint, optional, children }: { label: string; error?: string; hint?: ReactNode; optional?: boolean; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string; className: string }) => ReactNode }) {
  const id = useId();
  const { t } = useI18n();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted">({t('optional')})</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-d` : undefined, className: 'field' })}
      {(error || hint) && (
        <p id={`${id}-d`} className={cx('mt-1.5 text-sm', error ? 'text-crit-ink' : 'text-muted')}>
          {error ? t(error) : hint}
        </p>
      )}
    </div>
  );
}

export function PhotoPicker({ files, onChange, error, label, optional, max = MAX_FILES }: { files: File[]; onChange: (f: File[]) => void; error?: string; label: string; optional?: boolean; max?: number }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const add = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    setProblem('');
    const next = [...files];
    for (const f of Array.from(list).slice(0, max - files.length)) {
      try {
        next.push(await preparePhoto(f));
      } catch (e) {
        setProblem((e as Error).message);
      }
    }
    onChange(next);
    setBusy(false);
  };
  const message = problem || error;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted">({t('optional')})</span>}
      </legend>
      <div className="flex flex-wrap gap-3">
        {files.map((f, i) => (
          <figure key={urls[i]} className="anim-pop relative">
            <img src={urls[i]} alt={t('Selected photo {n}', { n: i + 1 })} className="size-24 rounded-[14px] object-cover" />
            <figcaption dir="ltr" className="mt-1 text-center text-[0.6875rem] text-muted">{kb(f.size)}</figcaption>
            <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} aria-label={t('Remove photo {n}', { n: i + 1 })} className="absolute -end-2 -top-2 grid size-7 place-items-center rounded-full bg-mark text-on-mark hover:bg-crit">
              <X size={14} />
            </button>
          </figure>
        ))}
        {files.length < max && (
          <label className={cx('grid size-24 place-items-center rounded-[14px] border border-dashed bg-raised neu-in-sm text-center text-sm text-muted transition-colors focus-within:outline-2 focus-within:outline-accent hover:border-accent hover:text-accent', message ? 'border-crit' : 'border-transparent')}>
            <input type="file" accept="image/*" multiple={max > 1} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
            <span className="grid justify-items-center gap-1 px-2">
              {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <ImagePlus size={20} aria-hidden />}
              {t('Add photo')}
            </span>
          </label>
        )}
      </div>
      <p className={cx('mt-1.5 text-sm', message ? 'text-crit-ink' : 'text-muted')}>{message ? t(message) : t('Photos are made smaller on your device to save data.')}</p>
    </fieldset>
  );
}

/* ---------- Status ---------- */

/** The six public stages of every complaint, in order. */
export const STAGES = ['Reported', 'Verified', 'Assigned', 'In progress', 'Resolution submitted', 'Citizen confirmed'] as const;
export const stageOf = (s: Status) => ({ PENDING: 1, VERIFIED: 2, ACCEPTED: 3, ASSIGNED: 3, REOPENED: 3, IN_PROGRESS: 4, AWAITING_CONFIRMATION: 5, DISPUTED: 5, RESOLVED: 6, RESOLVED_UNCONFIRMED: 6, REJECTED: 0 })[s];
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** A condition in words: its symbol on a solid block of the colour, then the label on a tint of it. */
export function CondBlock({ cond, icon: I, children, note }: { cond: Cond; icon: Icon; children: ReactNode; note?: ReactNode }) {
  return (
    <span className={cx('inline-flex max-w-full items-stretch overflow-hidden rounded-[14px] text-start align-middle text-[0.8125rem] leading-tight font-semibold neu-sm', blockOf[cond])}>
      <span className={cx('grid w-7 shrink-0 place-items-center text-inkblack', markOf[cond])} aria-hidden><I size={15} /></span>
      <span className="grid min-h-7 content-center px-2.5 py-1 text-fg">{children}{note && <span className="text-xs font-normal opacity-80">{note}</span>}</span>
    </span>
  );
}
export function StatusBadge({ status, note }: { status: Status; note?: ReactNode }) {
  const { t } = useI18n();
  return <CondBlock cond={statusCond[status]} icon={STATUS_ICON[status]} note={note}>{t(STATUS_LABEL[status])}</CondBlock>;
}
/** Six connected segments: finished ones are green, the current one has the colour of the status, later ones are open. */
export function StageTrack({ status, className }: { status: Status; className?: string }) {
  const n = stageOf(status);
  return <span className={cx('flex h-2 gap-[3px] rounded-full bg-raised p-[1.5px] neu-in-sm', className)} aria-hidden>{STAGES.map((s, i) => <span key={s} className={cx('flex-1 rounded-full', status === 'REJECTED' ? (i ? 'bg-fg/14' : 'bg-crit') : i + 1 === n ? markOf[statusCond[status]] : i + 1 < n ? 'bg-good/55' : 'bg-fg/14')} />)}</span>;
}
/** The status column of tables and lists: symbol and words, the position, and the track beneath. */
export function StatusCell({ status }: { status: Status }) {
  const { t } = useI18n();
  const n = stageOf(status);
  const I = STATUS_ICON[status];
  return (
    <span className="grid w-44 max-w-full gap-1.5">
      <span className="flex items-start justify-between gap-2 text-[0.8125rem] leading-tight font-semibold"><span className={cx('flex min-w-0 items-start gap-1.5', textOf[statusCond[status]])}><I size={15} className="mt-px shrink-0" aria-hidden />{t(STATUS_LABEL[status])}</span>{n > 0 && <span className="tabular font-medium text-muted" aria-hidden>{n}/6</span>}</span>
      <StageTrack status={status} />
    </span>
  );
}
const PRIORITY_ICON = { CRITICAL: Siren, HIGH: ChevronsUp, NORMAL: ChevronUp, LOW: ChevronDown };
const prioBars: Record<Priority, number> = { CRITICAL: 4, HIGH: 3, NORMAL: 2, LOW: 1 };
/** The level in words and its score, over a four-step gauge. Critical is a solid red block and cannot be missed. */
export function PriorityBadge({ level, score }: { level: Priority; score?: number }) {
  const { t } = useI18n();
  const c = priorityCond[level];
  const I = PRIORITY_ICON[level];
  return (
    <span className="inline-grid w-26 gap-1.5 align-middle">
      <span className={cx('flex items-center justify-between gap-2 text-[0.8125rem] leading-tight font-semibold whitespace-nowrap', level === 'CRITICAL' ? 'rounded-[10px] bg-crit px-1.5 py-1 text-inkblack' : textOf[c])}><span className="flex items-center gap-1"><I size={15} strokeWidth={2.4} aria-hidden />{t(PRIORITY_LABEL[level])}</span>{score !== undefined && <span className={cx('tabular', level !== 'CRITICAL' && 'text-fg')}>{score}</span>}</span>
      {level !== 'CRITICAL' && <span className="grid h-2 grid-cols-4 gap-[3px] rounded-full bg-raised p-[1.5px] neu-in-sm" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={cx('rounded-full', i < prioBars[level] ? markOf[c] : 'bg-fg/14')} />)}</span>}
    </span>
  );
}
const bandSteps: Record<HealthBand, number> = { HEALTHY: 4, MINOR: 3, MODERATE: 2, CRITICAL: 1 };
export function BandLabel({ band }: { band: HealthBand }) {
  const { t } = useI18n();
  const c = bandCond[band];
  return (
    <span className={cx('inline-flex items-center gap-2 text-[0.8125rem] leading-tight font-semibold', textOf[c])}>
      <span className="flex shrink-0 items-end gap-[2px]" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={cx('w-1 rounded-full', i < bandSteps[band] ? markOf[c] : 'bg-fg/16')} style={{ height: 5 + i * 3 }} />)}</span>
      {t(BAND_LABEL[band])}
    </span>
  );
}
export function DemoTag({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return <span className="inline-block rounded-[10px] border border-dashed border-line-strong px-1.5 py-px text-[0.6875rem] leading-relaxed font-medium whitespace-nowrap text-muted">{children ?? t('Demo record')}</span>;
}

export function Notice({ tone = 'info', title, children, action }: { tone?: 'info' | 'warn' | 'danger' | 'success'; title?: string; children?: ReactNode; action?: ReactNode }) {
  const s = { info: 'bg-active/12', warn: 'bg-wait/14', danger: 'bg-crit/14', success: 'bg-good/12' }[tone];
  const ink = { info: 'text-active-ink', warn: 'text-wait-ink', danger: 'text-crit-ink', success: 'text-good-ink' }[tone];
  const I = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div className={cx('flex gap-3 rounded-[14px] p-4 neu-sm', s)} role={tone === 'danger' ? 'alert' : undefined}>
      <I size={18} className={cx('mt-0.5 shrink-0', ink)} aria-hidden />
      <div className="min-w-0 flex-1 text-fg">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-sm text-fg/85">{children}</div>}
        {action && <div className="mt-2.5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

/* ---------- Loading, empty, error ---------- */

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('skeleton', className)} aria-hidden />;
export function LoadingRows({ rows = 4 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" className="grid gap-3 p-4">
      <span className="sr-only">{t('Loading')}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-12 shrink-0" />
          <div className="grid flex-1 gap-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>
        </div>
      ))}
    </div>
  );
}
export function Empty({ icon: I, title, children, action }: { icon: Icon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1 px-5 py-9 text-center">
      <span className="mb-3 grid size-16 place-items-center rounded-full text-muted neu" aria-hidden><I size={24} /></span>
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function ErrorState({ error, retry }: { error: ApiError; retry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="p-4">
      <Notice tone="danger" title={t(error.message)} action={<Button variant="secondary" size="sm" onClick={retry}>{t('Try again')}</Button>} />
    </div>
  );
}
/** Standard loading / error / empty handling around a list or detail view. */
export function Async<T>({ q, children, loading }: { q: { data: T | null; error: ApiError | null; reload: () => void }; children: (d: T) => ReactNode; loading?: ReactNode }) {
  if (q.data) return <>{children(q.data)}</>;
  if (q.error) return <ErrorState error={q.error} retry={q.reload} />;
  return <>{loading ?? <LoadingRows />}</>;
}

/* ---------- Tabs and pagination ---------- */

export function Tabs<K extends string>({ value, onChange, items, label }: { value: K; onChange: (k: K) => void; items: { key: K; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 overflow-x-auto p-2.5 [scrollbar-width:none]">
      {items.map((i) => (
        <button key={i.key} type="button" aria-pressed={value === i.key} onClick={() => onChange(i.key)} className={cx('inline-flex min-h-10 items-center gap-1.5 rounded-[14px] px-3.5 text-sm font-semibold whitespace-nowrap transition-[box-shadow,color]', value === i.key ? 'bg-raised text-accent neu-in-sm' : 'text-muted hover:text-fg hover:neu-sm')}>
          {i.label}
          {i.count !== undefined && <span className={cx('tabular min-w-5 rounded-[10px] px-1 text-center text-xs leading-5', value === i.key ? 'bg-mark text-on-mark' : 'bg-fg/10 text-fg')}>{i.count}</span>}
        </button>
      ))}
    </div>
  );
}
export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const { t } = useI18n();
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <nav aria-label={t('Pages')} className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <span className="tnum text-muted">{t('{a}–{b} of {total}', { a: (page - 1) * pageSize + 1, b: Math.min(total, page * pageSize), total })}</span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('Previous page')}><ChevronLeft size={16} className="rtl:rotate-180" /></Button>
        <Button variant="secondary" size="sm" disabled={page >= last} onClick={() => onPage(page + 1)} aria-label={t('Next page')}><ChevronRight size={16} className="rtl:rotate-180" /></Button>
      </div>
    </nav>
  );
}

/* ---------- Dialog ---------- */

/** Leaves a fading, inert copy behind for a moment, so an element React removes at once still closes smoothly. */
function leaveGhost(el: HTMLElement) {
  if (!el.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el.getBoundingClientRect();
  if (!box.width) return;
  const ghost = document.createElement('div');
  ghost.className = 'ghost';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, zIndex: '90', overflow: 'hidden', borderRadius: getComputedStyle(el).borderRadius, background: getComputedStyle(el).backgroundColor });
  ghost.innerHTML = el.innerHTML;
  // Copies must not repeat ids or be found by labels.
  ghost.querySelectorAll('[id],[name]').forEach((n) => { n.removeAttribute('id'); n.removeAttribute('name'); });
  document.body.append(ghost);
  setTimeout(() => ghost.remove(), 220);
}
/** Layout effects are cleaned up while the element is still in the page, which the copy needs. */
export function useLeaveGhost(ref: { current: HTMLElement | null }) {
  useLayoutEffect(() => {
    const el = ref.current;
    return () => { if (el) leaveGhost(el); };
  }, [ref]);
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const id = useId();
  useLeaveGhost(ref);
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === ref.current && onClose()} className={cx('max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-[26px] bg-surface text-fg shadow-float open:flex open:flex-col', wide ? 'max-w-2xl' : 'max-w-lg')}>
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-3.5">
        <h2 id={id} className="feature min-w-0 pt-0.5">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('Close')} className="-me-2 -mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] neu-sm active:neu-in-sm"><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line bg-canvas px-5 py-3">{footer}</div>}
    </dialog>
  );
}

/* ---------- Toasts ---------- */

type Toast = { id: number; tone: 'success' | 'danger'; text: string };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, tone, text }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), tone === 'danger' ? 7000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] grid justify-items-center gap-2 md:bottom-6">
        {items.map((i) => (
          <div key={i.id} className="anim-pop pointer-events-auto flex max-w-md items-start gap-2.5 rounded-[20px] bg-canvas px-4 py-3 text-sm text-fg shadow-float">
            {i.tone === 'success' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good-ink" aria-hidden /> : <AlertCircle size={18} className="mt-0.5 shrink-0 text-crit-ink" aria-hidden />}
            <span>{i.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Motion helpers ---------- */

function useInView<T extends Element>(margin = '0px 0px -60px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setSeen(true), { rootMargin: margin });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return <div ref={ref} className={cx('reveal', seen && 'in', className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</div>;
}
/** Renders its children only when they are close to the screen. Used for the map and charts. */
export function WhenVisible({ children, fallback, className }: { children: ReactNode; fallback: ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>('300px');
  return <div ref={ref} className={className}>{seen ? children : fallback}</div>;
}
export function Counter({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [ref, seen] = useInView<HTMLSpanElement>('0px');
  const [shown, setShown] = useState(0);
  // Later changes count from the last figure, so a new filter does not restart from zero.
  const from = useRef(0);
  useEffect(() => {
    if (!seen) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(value);
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 700);
      setShown(value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  return (
    <span ref={ref} className="tnum leading-[inherit]">
      <span aria-hidden className="leading-[inherit]">{shown.toFixed(decimals)}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

export function useMedia(query: string) {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

/* ---------- Bento layout ---------- */

/** `at` lists the columns out of twelve for a narrow, medium and wide container, such as "12 6 4". */
const spans = (at: string, rows?: number) => {
  const [s, m = s, l = m] = at.split(' ');
  return { '--s': s, '--m': m, '--l': l, ...(rows ? { '--r': rows } : {}) } as CSSProperties;
};
export function Bento({ children, className }: { children: ReactNode; className?: string }) {
  return <div className="bento-box"><div className={cx('bento', className)}>{children}</div></div>;
}
const tones = {
  plain: '',
  /* Pine Teal, for the tile that leads. */
  pine: 'on-pine bg-pine!',
  /* A step between Ink Black and Pine Teal. */
  deep: 'bg-deep!',
  /* Cornsilk, the light contrast. At most one or two on a page. */
  corn: 'on-corn bg-cornsilk!',
  /* Pressed into the page instead of raised from it. */
  line: 'bg-transparent! neu-in!',
  bare: 'bg-transparent! shadow-none!',
};
export type Tone = keyof typeof tones;
export function Tile({ at = '12 6 4', rows, tone = 'plain', to, pad = true, className, children, label, as: As = 'section' }: { at?: string; rows?: number; tone?: Tone; to?: string; pad?: boolean; className?: string; children: ReactNode; label?: string; as?: 'section' | 'div' | 'li' }) {
  const cls = cx('tile', tones[tone], pad && 'p-4 sm:p-5', to && 'tile-link', className);
  if (to) return <Link to={to} style={spans(at, rows)} aria-label={label} className={cls}>{children}</Link>;
  return <As style={spans(at, rows)} aria-label={label} className={cls}>{children}</As>;
}
export function TileHead({ title, sub, action, level = 2 }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
      <div className="min-w-0"><H className="feature">{title}</H>{sub && <p className="mt-0.5 text-[0.8125rem] text-muted">{sub}</p>}</div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
/** One headline number. `to` makes the whole tile a link. */
export function StatTile({ label, value, note, to, at = '6 4 2', tone, cond, icon: I, decimals = 0, className }: { label: string; value: number | string | null; note?: ReactNode; to?: string; at?: string; tone?: Tone; cond?: Cond; icon?: Icon; decimals?: number; className?: string }) {
  return (
    <Tile at={at} to={to} tone={tone} className={cx('justify-between gap-4', className)} as="div">
      <p className="flex items-start justify-between gap-2 text-[0.8125rem] leading-snug font-semibold text-muted"><span className="min-w-0">{label}</span>{I ? <I size={16} className={cx('shrink-0', cond && textOf[cond])} aria-hidden /> : to && <ArrowUpRight size={15} className="shrink-0 opacity-70 rtl:-scale-x-100" aria-hidden />}</p>
      <div>
        <p className={cx('figure', cond && textOf[cond])}>{value === null ? '—' : typeof value === 'number' ? <Counter value={value} decimals={decimals} /> : value}</p>
        {note && <p className="mt-1.5 text-xs text-muted">{note}</p>}
      </div>
    </Tile>
  );
}
/** A small set of exclusive choices, such as Day, Week and Month. */
export function Segmented<K extends string>({ value, onChange, items, label, className }: { value: K; onChange: (k: K) => void; items: { key: K; label: string; icon?: Icon }[]; label: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex gap-1 rounded-[14px] bg-raised p-1 neu-in-sm', className)}>
      {items.map((i) => (
        <button key={i.key} type="button" aria-pressed={value === i.key} onClick={() => onChange(i.key)} className={cx('inline-flex min-h-8.5 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[0.8125rem] font-semibold whitespace-nowrap transition-[background-color,box-shadow,color] duration-200', value === i.key ? 'bg-mark text-on-mark neu-sm' : 'text-muted hover:text-fg')}>
          {i.icon && <i.icon size={15} aria-hidden />}{i.label}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3.5">
      <div className="min-w-0 max-w-3xl">
        <h1 className="headline">{title}</h1>
        {children && <p className="mt-1.5 max-w-2xl text-sm text-muted">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}
/** Placeholder tiles in the shape of a dashboard, so nothing jumps when the figures arrive. */
export const BentoLoading = () => (
  <Bento>{['6 3 2', '6 3 2', '6 3 2', '6 3 2', '6 6 2', '6 6 2'].map((at, i) => <Tile key={i} at={at} as="div"><Skeleton className="h-4 w-2/3" /><Skeleton className="mt-5 h-7 w-1/2" /></Tile>)}{['12 12 8', '12 12 4', '12 6 6', '12 6 6'].map((at) => <Tile key={at} at={at} as="div"><Skeleton className="h-5 w-1/3" /><Skeleton className="mt-4 h-48" /></Tile>)}</Bento>
);
/** Says plainly when figures include fictional records. */
export function DemoNote({ demo, total }: { demo: number; total: number }) {
  const { t } = useI18n();
  if (!demo) return null;
  return <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted"><DemoTag>{t('Demonstration data')}</DemoTag>{demo === total ? t('All of these reports are fictional examples. The figures are calculated live from the database.') : t('{n} of these {total} reports are fictional examples. The figures are calculated live from the database.', { n: demo, total })}</p>;
}
