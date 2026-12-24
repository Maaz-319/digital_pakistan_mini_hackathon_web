// A focused view on the browser's own modal dialog: focus stays inside, Escape and Back both close it.
import { m } from 'motion/react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT } from '../i18n/index.ts'
import { closeLayer } from '../store/nav.ts'
import { Icon } from './parts.tsx'
import { enter } from './motion.ts'

const small = () => matchMedia('(max-width: 720px)').matches
export function Layer({ title, shape, children, tools, className = '', reading = false, onClose = closeLayer }: { title: string; shape: 'page' | 'narrow' | 'side' | 'full'; children: ReactNode; tools?: ReactNode; className?: string; /** Text with nothing to press, so the keyboard needs a way to scroll it. */ reading?: boolean; onClose?: () => void }) {
  const { t, lang } = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const gone = useRef(false)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    const from = document.activeElement as HTMLElement | null
    gone.current = false
    if (!d.open) d.showModal()
    return () => {
      gone.current = true
      d.close()
      if (from?.isConnected) from.focus({ preventScroll: true })
    }
  }, [])
  const x = shape === 'side' && !small() ? (lang === 'ur' ? -40 : 40) : 0
  const y = shape === 'side' && !small() ? 0 : shape === 'full' ? 0 : small() ? 40 : 18
  return (
    <dialog
      ref={ref}
      className={`layer ${className}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // The close event arrives late, so a view that was reopened meanwhile must not be closed by it.
      onClose={() => !gone.current && !ref.current?.open && onClose()}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <m.div className={`panel ${shape}`} initial={enter({ opacity: 0, x, y })} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0, x: x / 2, y: y / 2, transition: { duration: 0.14 } }} transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.85, opacity: { duration: 0.16 } }}>
        <div className="panel-head">
          <h2 id={id}>{title}</h2>
          {tools}
          <button className="icon-btn" onClick={onClose} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </div>
        <div className="panel-body" tabIndex={reading ? 0 : undefined}>{children}</div>
      </m.div>
    </dialog>
  )
}
