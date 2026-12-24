// A real photograph behind the glass, one for each page. Each settles into place when its page opens.
import { memo, useEffect, useRef, useState } from 'react'

export type SceneName = 'home' | 'grocery' | 'vegetable' | 'fruit' | 'shops' | 'basket' | 'receipts'
const NAMES: SceneName[] = ['home', 'grocery', 'vegetable', 'fruit', 'shops', 'basket', 'receipts']
/** Birds over the mosque at dusk: how high, how large, how long a crossing takes, and when it starts. */
const BIRDS = [
  [16, 1, 34, 0],
  [19, 0.7, 34, 1.4],
  [13, 0.8, 35, 2.3],
  [26, 0.55, 46, 9],
  [29, 0.45, 46, 10.500],
] as const
const MOTES = Array.from({ length: 8 }, (_, i) => ({ x: (i * 41 + 7) % 100, s: 8 + ((i * 5) % 11), t: 15 + ((i * 7) % 12), d: -((i * 13) % 24) }))

export const Scene = memo(function Scene({ name }: { name: SceneName }) {
  // A photo is fetched only when its page is first opened, and then stays ready.
  const [seen, setSeen] = useState<SceneName[]>([name])
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => setSeen((s) => (s.includes(name) ? s : [...s, name])), [name])
  // Bending the page behind the glass is heavy work, and nobody sees it while the page is moving. It rests during a scroll.
  useEffect(() => {
    const { classList } = document.documentElement
    let rest = 0
    const moving = () => {
      if (!rest) classList.add('scrolling')
      clearTimeout(rest)
      rest = window.setTimeout(() => {
        rest = 0
        classList.remove('scrolling')
      }, 180)
    }
    addEventListener('scroll', moving, { passive: true })
    return () => {
      removeEventListener('scroll', moving)
      clearTimeout(rest)
      classList.remove('scrolling')
    }
  }, [])
  // The photo leans a little with the mouse and drifts with the scroll, which gives it depth.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let x = 0
    let y = 0
    const draw = () => {
      frame = 0
      if (box.current) box.current.style.transform = `translate3d(${(-x * 1.300).toFixed(2)}vw, ${(-y * 1.200 - Math.min(scrollY / 160, 5)).toFixed(2)}vh, 0)`
    }
    const ask = () => (frame ||= requestAnimationFrame(draw))
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX / innerWidth - 0.5
      y = e.clientY / innerHeight - 0.5
      ask()
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('scroll', ask, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', move)
      removeEventListener('scroll', ask)
    }
  }, [])
  return (
    <div className="scene" aria-hidden="true" data-scene={name}>
      <div className="photos-deep" ref={box}>
        {NAMES.map((n) => (
          <span key={n} className={`photo ${seen.includes(n) || n === name ? `photo-${n}` : ''}`} data-on={n === name ? '' : undefined} />
        ))}
      </div>
      {name === 'home' ? (
        <div className="birds">
          {BIRDS.map(([top, size, time, wait], i) => (
            <span key={i} style={{ top: `${top}%`, animationDuration: `${time}s`, animationDelay: `${wait}s`, '--size': size } as React.CSSProperties}>
              <svg viewBox="0 0 40 16" width="40" height="16">
                <path d="M1 9C8 2 14 3 20 10 26 3 32 2 39 9 32 6 26 8 20 14 14 8 8 6 1 9Z" />
              </svg>
            </span>
          ))}
        </div>
      ) : (
        <div className={`motes fx-${name}`} key={name}>
          {MOTES.map((m, i) => (
            <i key={i} style={{ left: `${m.x}%`, width: m.s, height: m.s, animationDuration: `${m.t}s`, animationDelay: `${m.d}s` }} />
          ))}
        </div>
      )}
    </div>
  )
})
