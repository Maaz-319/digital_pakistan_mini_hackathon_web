// Chooses between the real refracting lens and a solid control of the same size.
import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { getState, useApp } from '../store/app.ts'

const OFF = 'sahi-daam:glass'
const QUERIES = ['(prefers-reduced-transparency: reduce)', '(forced-colors: active)']
const media = (q: string) => matchMedia(q).matches
const asked = () => new URLSearchParams(location.search).get('glass')
/** Only Chromium bends the backdrop through an SVG filter. Blur support alone proves nothing. */
export function canRefract(): boolean {
  if (typeof document === 'undefined') return false
  const force = asked()
  if (force) return force === 'on'
  try {
    if (sessionStorage.getItem(OFF) === 'off') return false
  } catch {
    /* fine without it */
  }
  const ua = navigator.userAgent
  const can = /Chrom(e|ium)\//.test(ua) && !/Firefox|iPhone|iPad/.test(ua) && CSS.supports('backdrop-filter', 'blur(1px)') && !media('(forced-colors: active)')
  const wish = getState().prefs.glass
  if (wish !== 'auto') return can && wish === 'on'
  return can && !media('(prefers-reduced-transparency: reduce)') && (navigator.hardwareConcurrency ?? 4) >= 4
}

type LensType = ComponentType<{ tone: 'dark' | 'light'; className: string; children: ReactNode; onSlow?: () => void }>
let loaded: LensType | null = null

export function Glass({ tone, children, className = '' }: { tone: 'dark' | 'light'; children: ReactNode; className?: string }) {
  const [on, setOn] = useState(canRefract)
  const [Lens, setLens] = useState<LensType | null>(() => loaded)
  const wish = useApp((s) => s.prefs.glass)
  useEffect(() => {
    const check = () => setOn(canRefract())
    check()
    const watch = QUERIES.map((q) => matchMedia(q))
    watch.forEach((w) => w.addEventListener('change', check))
    return () => watch.forEach((w) => w.removeEventListener('change', check))
  }, [wish])
  useEffect(() => {
    if (!on || Lens) return
    let gone = false
    // If it cannot be fetched, the solid control simply stays.
    const get = () => void import('./Lens.tsx').then((x) => ((loaded = x.Lens), gone || setLens(() => x.Lens)), () => {})
    const id = 'requestIdleCallback' in window ? requestIdleCallback(get, { timeout: 1500 }) : setTimeout(get, 300)
    return () => {
      gone = true
      if ('cancelIdleCallback' in window) cancelIdleCallback(id as number)
      else clearTimeout(id as number)
    }
  }, [on, Lens])

  if (on && Lens) {
    const slow = () => {
      try {
        sessionStorage.setItem(OFF, 'off')
      } catch {
        /* fine without it */
      }
      setOn(false)
    }
    return (
      <Lens tone={tone} className={className} {...(wish === 'on' || asked() ? {} : { onSlow: slow })}>
        {children}
      </Lens>
    )
  }
  return (
    <div className={`lens solid ${tone} ${className}`} data-glass="solid">
      <div className="lens-in">{children}</div>
    </div>
  )
}
