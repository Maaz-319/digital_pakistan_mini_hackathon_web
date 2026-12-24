// The real liquid-glass-react lens. Loaded after the first screen, in the exact space its solid twin already holds.
import LiquidGlass from 'liquid-glass-react'
import { useEffect, useRef, type ReactNode } from 'react'

const media = (q: string) => matchMedia(q).matches

/** `onSlow` is left out when the shopper has switched the lens on themselves. */
export function Lens({ tone, className, children, onSlow }: { tone: 'dark' | 'light'; className: string; children: ReactNode; onSlow?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const still = media('(prefers-reduced-motion: reduce)') || !media('(pointer: fine)')

  useEffect(() => {
    // The package measures itself on window resize only, so tell it when fonts, language or rotation change its box.
    let frame = 0
    const again = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => dispatchEvent(new Event('resize')))
    }
    const seen = new ResizeObserver(again)
    seen.observe(box.current!)
    void document.fonts?.ready.then(again)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [])

  const slow = useRef(onSlow)
  slow.current = onSlow
  const watching = !!onSlow
  useEffect(() => {
    if (!watching) return
    // Measures real scrolling. If the lens makes frames crawl, it is swapped for the solid control.
    let last = 0
    const gaps: number[] = []
    let frame = 0
    let until = 0
    const step = (t: number) => {
      if (last && t - last < 1000) gaps.push(t - last)
      last = t
      if (gaps.length >= 45) {
        const mid = [...gaps].sort((a, b) => a - b)[22]!
        gaps.length = 0
        if (mid > 55) return slow.current?.()
      }
      if (t < until) frame = requestAnimationFrame(step)
      else frame = last = 0
    }
    const scroll = () => {
      until = performance.now() + 250
      if (!frame) frame = requestAnimationFrame(step)
    }
    addEventListener('scroll', scroll, { passive: true })
    return () => {
      removeEventListener('scroll', scroll)
      cancelAnimationFrame(frame)
    }
  }, [watching])

  return (
    <div ref={box} className={`lens ${tone} ${className}`} data-glass="refracting">
      <LiquidGlass
        mode="standard"
        displacementScale={44}
        // The package adds 4 px of blur of its own. A small negative value brings it to about 1 px, so ruled lines stay visible as they bend.
        blurAmount={-0.095}
        saturation={120}
        aberrationIntensity={0.8}
        elasticity={still ? 0 : 0.12}
        cornerRadius={999}
        padding="var(--rim)"
        style={{ position: 'absolute', top: '50%', left: '50%' }}
      >
        <div className="lens-in">{children}</div>
      </LiquidGlass>
    </div>
  )
}
