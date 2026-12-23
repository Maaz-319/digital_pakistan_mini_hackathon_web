import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, ImagePlus, Info, Loader2, X } from 'lucide-react';
import {
  createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type ComponentType, type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { BAND_LABEL, MAX_FILES, PRIORITY_LABEL, STATUS_LABEL, groupOf, type HealthBand, type Priority, type Status } from '../../../shared/rules.ts';
import type { ApiError } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { kb, preparePhoto } from '../lib/photos.ts';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
type Icon = ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean }>;

/* ---------- Buttons ---------- */

const variants = {
  primary: 'bg-emerald text-white hover:bg-emerald-deep shadow-[0_1px_2px_rgb(23_28_25/0.12)]',
  secondary: 'bg-surface text-ink border border-line-strong hover:border-[#b4bfb6] hover:bg-[#fafbfa]',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-danger text-white hover:bg-[#8d2f23]',
  gold: 'bg-gold text-ink hover:bg-[#b8924a]',
};
const sizes = { sm: 'min-h-9 px-3 text-sm gap-1.5', md: 'min-h-11 px-4 gap-2', lg: 'min-h-12 px-5 text-base gap-2' };
export const btn = (v: keyof typeof variants = 'primary', s: keyof typeof sizes = 'md', extra = '') =>
  cx('inline-flex items-center justify-center rounded-[var(--radius-control)] font-semibold whitespace-nowrap transition-[background-color,border-color,transform] duration-150 active:translate-y-px disabled:opacity-55 disabled:active:translate-y-0', variants[v], sizes[s], extra);

export function Button({ variant, size, busy, icon: I, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: keyof typeof sizes; busy?: boolean; icon?: Icon }) {
  return (
    <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={btn(variant, size, className)}>
      {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : I && <I size={17} aria-hidden />}
      {children}
    </button>
  );
}
export function LinkButton({ to, variant, size, icon: I, className, children }: { to: string; variant?: keyof typeof variants; size?: keyof typeof sizes; icon?: Icon; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={btn(variant, size, className)}>
      {I && <I size={17} aria-hidden />}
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
        <p id={`${id}-d`} className={cx('mt-1.5 text-sm', error ? 'text-danger' : 'text-muted')}>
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
            <img src={urls[i]} alt={t('Selected photo {n}', { n: i + 1 })} className="size-28 rounded-xl border border-line object-cover" />
            <figcaption dir="ltr" className="absolute bottom-1.5 start-1.5 rounded-md bg-ink/75 px-1.5 text-xs text-white">{kb(f.size)}</figcaption>
            <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} aria-label={t('Remove photo {n}', { n: i + 1 })} className="absolute -end-2 -top-2 grid size-7 place-items-center rounded-full border border-line-strong bg-surface shadow-sm hover:bg-canvas">
              <X size={14} />
            </button>
          </figure>
        ))}
        {files.length < max && (
          <label className={cx('grid size-28 place-items-center rounded-xl border border-dashed bg-surface text-center text-sm text-muted transition-colors focus-within:outline-2 focus-within:outline-emerald hover:border-emerald hover:text-emerald', message ? 'border-danger' : 'border-line-strong')}>
            <input type="file" accept="image/*" multiple={max > 1} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
            <span className="grid justify-items-center gap-1 px-2">
              {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <ImagePlus size={20} aria-hidden />}
              {t('Add photo')}
            </span>
          </label>
        )}
      </div>
      <p className={cx('mt-1.5 text-sm', message ? 'text-danger' : 'text-muted')}>{message ? t(message) : t('Photos are made smaller on your device to save data.')}</p>
    </fieldset>
  );
}

/* ---------- Status ---------- */

const groupTone = { pending: 'bg-ink/6 text-ink', verified: 'bg-info-soft text-info', progress: 'bg-cream text-gold-ink', resolved: 'bg-mint text-emerald', rejected: 'bg-ink/6 text-muted' };
const groupDot = { pending: 'border-2 border-ink/60 bg-transparent', verified: 'bg-info', progress: 'bg-gold', resolved: 'bg-emerald', rejected: 'bg-[#9aa39d]' };
const pill = 'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap';

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useI18n();
  const hot = status === 'DISPUTED' || status === 'REOPENED';
  const g = groupOf(status);
  return (
    <span className={cx(pill, hot ? 'bg-danger-soft text-danger' : groupTone[g])}>
      <span className={cx('size-2 rounded-full', hot ? 'bg-danger' : groupDot[g])} aria-hidden />
      {t(STATUS_LABEL[status])}
    </span>
  );
}
const prioTone: Record<Priority, string> = { CRITICAL: 'text-danger', HIGH: 'text-warn', NORMAL: 'text-ink', LOW: 'text-muted' };
const prioBars: Record<Priority, number> = { CRITICAL: 4, HIGH: 3, NORMAL: 2, LOW: 1 };
export function PriorityBadge({ level, score }: { level: Priority; score?: number }) {
  const { t } = useI18n();
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold whitespace-nowrap', prioTone[level])}>
      <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden className="rtl:-scale-x-100">
        {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 3.6} y={9 - i * 3} width="2.6" height={3 + i * 3} rx="1" fill="currentColor" opacity={i < prioBars[level] ? 1 : 0.22} />)}
      </svg>
      {t(PRIORITY_LABEL[level])}
      {score !== undefined && <span className="tnum font-medium text-muted">{score}</span>}
    </span>
  );
}
export const bandColor: Record<HealthBand, string> = { HEALTHY: '#176B4A', MINOR: '#C5A059', MODERATE: '#C27A2C', CRITICAL: '#A93A2C' };
export function BandLabel({ band }: { band: HealthBand }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
      <span className="size-2.5 rounded-full" style={{ background: bandColor[band] }} aria-hidden />
      {t(BAND_LABEL[band])}
    </span>
  );
}
export function DemoTag({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return <span className={cx(pill, 'border border-gold/50 bg-cream font-medium text-gold-ink')}>{children ?? t('Demo record')}</span>;
}

export function Notice({ tone = 'info', title, children, action }: { tone?: 'info' | 'warn' | 'danger' | 'success'; title?: string; children?: ReactNode; action?: ReactNode }) {
  const s = { info: 'bg-info-soft text-info', warn: 'bg-warn-soft text-warn', danger: 'bg-danger-soft text-danger', success: 'bg-mint text-emerald' }[tone];
  const I = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div className={cx('flex gap-3 rounded-xl p-3.5', s)} role={tone === 'danger' ? 'alert' : undefined}>
      <I size={19} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-ink">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-[0.9rem] text-ink/80">{children}</div>}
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
    <div className="grid justify-items-center gap-1 px-6 py-12 text-center">
      <I size={26} className="mb-2 text-emerald" aria-hidden />
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-sm text-muted">{children}</p>}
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
    <div role="group" aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {items.map((i) => (
        <button key={i.key} type="button" aria-pressed={value === i.key} onClick={() => onChange(i.key)} className={cx('inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors', value === i.key ? 'bg-ink text-white' : 'text-muted hover:bg-ink/5 hover:text-ink')}>
          {i.label}
          {i.count !== undefined && <span className={cx('tnum font-medium', value === i.key ? 'text-white/75' : 'text-muted')}>{i.count}</span>}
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

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === ref.current && onClose()} className={cx('w-[calc(100%-2rem)] rounded-2xl bg-surface shadow-float', wide ? 'max-w-2xl' : 'max-w-lg')}>
      <div className="flex items-start justify-between gap-4 px-5 pt-5">
        <h2 id={id} className="text-lg">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('Close')} className="-me-1.5 -mt-1 grid size-9 place-items-center rounded-lg text-muted hover:bg-ink/5"><X size={18} /></button>
      </div>
      <div className="px-5 pt-3 pb-5">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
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
          <div key={i.id} className="anim-pop pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl bg-ink px-4 py-3 text-white shadow-float">
            {i.tone === 'success' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#7fc6a4]" aria-hidden /> : <AlertCircle size={18} className="mt-0.5 shrink-0 text-[#f0a89d]" aria-hidden />}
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
  useEffect(() => {
    if (!seen) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(value);
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      setShown(value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  return (
    <span ref={ref} className="tnum">
      <span aria-hidden>{shown.toFixed(decimals)}</span>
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

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-[1.75rem]">{title}</h1>
        {children && <p className="mt-1.5 text-muted">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  );
}
/** One bordered strip of figures instead of a row of separate cards. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; tone?: 'danger'; to?: string }[] }) {
  return (
    <dl className={cx('panel grid grid-cols-2 overflow-hidden', items.length === 6 ? 'sm:grid-cols-3 xl:grid-cols-6' : 'sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]')}>
      {items.map((s) => (
        <div key={s.label} className="relative -mb-px -me-px border-e border-b border-line px-5 py-4 has-[a:hover]:bg-canvas/60">
          <dt className="text-sm text-muted">{s.to ? <Link to={s.to} className="after:absolute after:inset-0">{s.label}</Link> : s.label}</dt>
          <dd className={cx('tnum mt-0.5 text-[1.65rem] leading-tight font-semibold tracking-tight', s.tone === 'danger' && 'text-danger')}>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
