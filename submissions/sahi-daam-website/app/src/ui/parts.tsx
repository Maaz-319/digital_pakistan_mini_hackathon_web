import { useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { amount, type Lang } from '../core/money.ts'
import type { RateStatus } from '../core/types.ts'
import { useT, type Key } from '../i18n/index.ts'

// ---------- icons: one weight, drawn for this app ----------
const PATHS = {
  play: 'M8 5.500v13l10.500-6.500z',
  pause: 'M9 6v12M15 6v12',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8',
  ask: 'M5 4h10l4 4v12H5zM15 4v4h4M10 11.2a2 2 0 1 1 2.8 1.9c-.6.3-.8.6-.8 1.3M12 17v.01',
  basket: 'M4 10h16l-1.6 9H5.6zM8.5 10 11 4.5M15.5 10 13 4.500M10 13.500v2.500M14 13.500v2.5',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4 4 0 0 1 0 6M18 6.500a7.5 7.5 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM16 9.500l5 5M21 9.500l-5 5',
  menu: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M10 15v4',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.500L19 7',
  trash: 'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.5 10.500v5.500M13.5 10.500v5.5',
  edit: 'M5 19l.8-3.800L16 5l3 3L8.8 18.200zM14 7l3 3',
  camera: 'M4 8h3.500L9 5.500h6L16.5 8H20v11H4zM12 16.500a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400Z',
  upload: 'M12 15V4.500M8 8l4-4 4 4M5 15v4.500h14V15',
  flip: 'M4.5 12a7.5 7.5 0 0 1 13-5.100L20 9.500M20 4.500v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.100L4 14.500M4 19.500v-5h5',
  mic: 'M12 14.500a3 3 0 0 0 3-3v-4a3 3 0 0 0-6 0v4a3 3 0 0 0 3 3ZM6 11.500a6 6 0 0 0 12 0M12 17.500V21',
  pin: 'M12 21s6.5-6.2 6.5-11a6.5 6.5 0 0 0-13 0c0 4.8 6.5 11 6.5 11ZM12 12.300a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.600Z',
  out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9',
  list: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',
  back: 'M15 5l-7 7 7 7',
  home: 'M4 11 12 4.500 20 11M6 9.500V19.500h4.500v-5h3v5H18V9.500',
  tag: 'M12.500 4H20v7.500L11.500 20 4 12.500zM16 8v.01',
  spark: 'M12 4l1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800zM19 4v3M17.500 5.500h3',
} as const
export type IconName = keyof typeof PATHS
export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={name === 'back' ? { transform: 'scaleX(var(--flip, 1))' } : undefined}>
    <path d={PATHS[name]} />
  </svg>
)
/** Two equal price rules on a slip with one cut corner. */
export const Mark = ({ light = false }: { light?: boolean }) => (
  <svg viewBox="0 0 48 52" aria-hidden="true">
    <path d="M7 0H33L47 14V46a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Z" fill={light ? '#FDF8EA' : '#063C30'} />
    <path d="M33 0V8a6 6 0 0 0 6 6H47Z" fill="#FFBE3D" />
    <path d="M10 27H38M10 37H38" stroke={light ? '#0B7A5B' : '#FDF8EA'} strokeWidth="5" strokeLinecap="round" />
  </svg>
)

// ---------- amounts ----------
export function Amount({ paisa, sign = false, className = '' }: { paisa: number; sign?: boolean; className?: string }) {
  const { lang } = useT()
  const mark = paisa < 0 ? '−' : sign && paisa > 0 ? '+' : ''
  return lang === 'ur' ? (
    <span className={`amt ${className}`}>
      <b>
        {mark}
        {amount(paisa)}
      </b>
      <span className="cur"> روپے</span>
    </span>
  ) : (
    <span className={`amt ${className}`}>
      {mark && <span aria-hidden="true">{mark}</span>}
      {paisa < 0 && <span className="sr">minus </span>}
      <span className="cur">Rs </span>
      {amount(paisa)}
    </span>
  )
}
export const Status = ({ kind, children }: { kind: RateStatus | 'none'; children?: ReactNode }) => {
  const { t } = useT()
  return (
    <span className={`status ${kind}`}>
      <i aria-hidden="true" />
      {children ?? t(`status.${kind}` as Key)}
    </span>
  )
}

// ---------- choices ----------
export function Seg<V extends string>({ legend, value, options, onChange, hide, wide }: { legend: string; value: V; options: { value: V; label: ReactNode; lang?: Lang }[]; onChange: (v: V) => void; hide?: boolean; wide?: boolean }) {
  const name = useId()
  return (
    <fieldset>
      <legend className={hide ? 'sr' : 'legend'}>{legend}</legend>
      <div className={`seg ${wide ? 'wide' : ''}`}>
        {options.map((o) => (
          <label key={o.value} lang={o.lang}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Field({ label, error, hint, children }: { label: ReactNode; error?: string | null; hint?: ReactNode; children: (p: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  const about = [error && `${id}-e`, hint && `${id}-h`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': about || undefined })}
      {hint && (
        <span id={`${id}-h`} className="small quiet">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-e`} className="error">
          {error}
        </span>
      )}
    </div>
  )
}

/** Asks in place before something that cannot be taken back. */
export function Confirm({ ask, yes, onYes, children }: { ask: string; yes: string; onYes: () => void; children: (open: () => void) => ReactNode }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  if (!open) return <>{children(() => setOpen(true))}</>
  return (
    <div className="stack" role="group" aria-label={ask}>
      <p>{ask}</p>
      <div className="row">
        <button className="btn solidwarn" autoFocus onClick={() => (setOpen(false), onYes())}>
          {yes}
        </button>
        <button className="btn line" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </button>
      </div>
    </div>
  )
}

export const External = ({ href, children, className = 'link', onClick }: { href: string; children: ReactNode; className?: string; onClick?: () => void }) => {
  const { t } = useT()
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>
      {children}
      <Icon name="out" size={18} />
      <span className="sr"> ({t('common.newtab')})</span>
    </a>
  )
}

// ---------- one polite announcement at a time ----------
let message = ''
const ears = new Set<() => void>()
export function tell(text: string) {
  message = text === message ? `${text} ` : text
  ears.forEach((l) => l())
}
export function Live() {
  const text = useSyncExternalStore((l) => (ears.add(l), () => void ears.delete(l)), () => message, () => message)
  return (
    <div className="sr" role="status" aria-live="polite">
      {text}
    </div>
  )
}

// ---------- short confirmations, with an optional way back ----------
export type Toast = { text: string; action?: { label: string; run: () => void }; id: number }
let current: Toast | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const bread = new Set<() => void>()
export function toast(text: string, action?: Toast['action']) {
  current = { text, action, id: Date.now() }
  tell(text)
  bread.forEach((l) => l())
  clearTimeout(timer)
  timer = setTimeout(clearToast, action ? 9000 : 4500)
}
export function clearToast() {
  current = null
  bread.forEach((l) => l())
}
export const useToast = (): Toast | null => useSyncExternalStore((l) => (bread.add(l), () => void bread.delete(l)), () => current, () => current)
