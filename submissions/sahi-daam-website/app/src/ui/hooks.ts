import { useEffect, useSyncExternalStore } from 'react'

/** False while the page is being written at build time, then the real answer. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (l) => {
      const m = matchMedia(query)
      m.addEventListener('change', l)
      return () => m.removeEventListener('change', l)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

/** Lets the light on a pane of glass follow the mouse, and tips the pane very slightly towards it. */
export function usePointerLight() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let pane: HTMLElement | null = null
    let frame = 0
    let last: PointerEvent
    const draw = () => {
      frame = 0
      const next = last.target instanceof Element ? last.target.closest<HTMLElement>('[data-lit]') : null
      if (next !== pane) {
        pane?.classList.remove('lit')
        pane?.style.removeProperty('transform')
        next?.classList.add('lit')
        pane = next
      }
      if (!pane) return
      const r = pane.getBoundingClientRect()
      const x = (last.clientX - r.left) / r.width
      const y = (last.clientY - r.top) / r.height
      pane.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
      pane.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
      if (pane.dataset.lit === 'tilt') pane.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 7).toFixed(2)}deg) rotateY(${((x - 0.5) * 7).toFixed(2)}deg)`
    }
    const move = (e: PointerEvent) => {
      last = e
      if (!frame) frame = requestAnimationFrame(draw)
    }
    addEventListener('pointermove', move, { passive: true })
    return () => {
      removeEventListener('pointermove', move)
      cancelAnimationFrame(frame)
    }
  }, [])
}
