// Text that arrives one word at a time. Words are never cut into letters, because Urdu letters join.
import { Fragment, memo, useEffect, useRef } from 'react'

/** `step` is the time between words and `wait` the time before the first one, in milliseconds. */
export const Words = memo(function Words({ text, step = 95, wait = 60, from = 0 }: { text: string; step?: number; wait?: number; from?: number }) {
  const box = useRef<HTMLSpanElement>(null)
  // Text further down the page waits until it is scrolled into view. Without scripts it is simply there.
  useEffect(() => {
    const el = box.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || el.getBoundingClientRect().top < innerHeight) return
    el.classList.add('hold')
    const eye = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        el.classList.remove('hold')
        eye.disconnect()
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    eye.observe(el)
    return () => {
      eye.disconnect()
      el.classList.remove('hold')
    }
  }, [text])
  return (
    <span className={text.length > 60 ? 'words long' : 'words'} ref={box} key={text}>
      {text.split(/\s+/).map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="w" style={{ animationDelay: `${wait + (from + i) * step}ms` }}>
            {w}
          </span>
        </Fragment>
      ))}
    </span>
  )
})
