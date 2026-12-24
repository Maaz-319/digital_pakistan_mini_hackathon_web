// The scroll story of the opening. Loaded once the page is idle, because nothing on screen depends on it.
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export function OpeningMotion({ root }: { root: RefObject<HTMLDivElement | null> }) {
  useGSAP(
    () => {
      const media = gsap.matchMedia()
      // The city sinks behind the console and the arch lifts away as the page moves on. Laptops only.
      media.add('(min-width: 821px) and (prefers-reduced-motion: no-preference)', () => {
        const leaving = { trigger: '.tribute', start: 'top top', end: 'bottom top', scrub: 0.5 }
        gsap.to('.portrait', { yPercent: -7, ease: 'none', scrollTrigger: leaving })
        gsap.to('.tribute-text', { yPercent: -16, opacity: 0.25, ease: 'none', scrollTrigger: { ...leaving, start: '22% top' } })
        // The scale swings in, the tomatoes drop into the pan, and the slip prints beside it.
        gsap
          .timeline({ scrollTrigger: { trigger: '.mission', start: 'top 72%', once: true } })
          .from('.mission-stage', { y: 70, scale: 0.86, duration: 0.8, ease: 'power3.out' }, 0)
          .from('.drop', { y: -190, rotation: -26, duration: 0.75, ease: 'bounce.out', transformOrigin: '50% 50%' }, 0.25)
          .from('.mission-slip', { yPercent: -10, clipPath: 'inset(0 -10% 100% -10%)', duration: 0.95, ease: 'power2.out', clearProps: 'all' }, 0.3)
      })
      media.add('(max-width: 820px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from('.drop', { y: -120, duration: 0.6, ease: 'bounce.out', scrollTrigger: { trigger: '.mission-stage', start: 'top 80%', once: true } })
        gsap.from('.mission-slip', { y: 40, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: '.mission-slip', start: 'top 92%', once: true } })
      })
      media.add('(prefers-reduced-motion: no-preference)', () => {
        // Panels arrive as one wave, each from its own side.
        gsap.utils.toArray<HTMLElement>('.pane').forEach((p, i) => {
          gsap.from(p, { y: 70, scale: 0.92, rotation: i % 2 ? 2.2 : -2.2, duration: 0.7, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: p, start: 'top 92%', once: true, onEnter: () => p.classList.add('seen') } })
        })
        gsap.from('.principle-in, .begin-in > *', { y: 60, duration: 0.7, stagger: 0.09, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.principle', start: 'top 82%', once: true } })
      })
    },
    { scope: root },
  )
  return null
}
/** The line under the quotation travels and becomes the rule on the slip. */
export function carryLine(from: DOMRect, to: DOMRect) {
  const line = document.createElement('span')
  line.className = 'flyrule'
  line.style.width = `${to.width}px`
  document.body.append(line)
  gsap.fromTo(line, { x: from.left, y: Math.min(from.top, innerHeight * 0.2), scaleX: from.width / to.width }, { x: to.left, y: to.top, scaleX: 1, duration: 0.6, ease: 'power2.inOut', onComplete: () => line.remove(), onInterrupt: () => line.remove() })
}
