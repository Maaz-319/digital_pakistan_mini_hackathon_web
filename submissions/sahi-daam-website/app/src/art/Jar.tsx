// The month's grocery money as a glass jar. Paid money is green, this basket is amber, and the brass ring is the limit.
import { m, useReducedMotion } from 'motion/react'
import { useId, type ReactNode } from 'react'

const TOP = 62
const FLOOR = 306
/** The limit sits below the rim, so going over it is something you can see. */
const at = (share: number) => FLOOR - Math.max(0, Math.min(1.1, share)) * (FLOOR - TOP) * 0.88
const WAVE = 'M-240 0q30-9 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0V340H-240Z'

export function Jar({ paid, basket, over, children }: { paid: number; basket: number; over: boolean; children?: ReactNode }) {
  const id = useId()
  const still = useReducedMotion()
  const move = still ? { duration: 0 } : { type: 'spring' as const, stiffness: 60, damping: 13 }
  return (
    <div className={`jar ${over ? 'over' : ''}`}>
      <svg viewBox="0 0 240 330" aria-hidden="true">
        <defs>
          <clipPath id={`${id}c`}>
            <path d="M58 40h124v16c0 10 26 16 26 44v178c0 20-14 32-34 32H66c-20 0-34-12-34-32V100c0-28 26-34 26-44Z" />
          </clipPath>
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5ff0b9" />
            <stop offset="1" stopColor="#057a58" />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={over ? '#ff9a7c' : '#ffe08a'} />
            <stop offset="1" stopColor={over ? '#e2452a' : '#f59a1b'} />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.16" stopColor="#fff" stopOpacity="0.06" />
            <stop offset="0.8" stopColor="#fff" stopOpacity="0.02" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        <ellipse cx="120" cy="318" rx="86" ry="8" fill="#000" opacity="0.3" />
        <g clipPath={`url(#${id}c)`}>
          <rect width="240" height="330" fill="#fff" opacity="0.06" />
          <m.g initial={{ y: FLOOR }} animate={{ y: at(paid + basket) }} transition={move}>
            <path d={WAVE} fill={`url(#${id}b)`} className="wave slow" />
          </m.g>
          <m.g initial={{ y: FLOOR }} animate={{ y: at(paid) }} transition={move}>
            <path d={WAVE} fill={`url(#${id}p)`} className="wave" />
          </m.g>
          {[70, 118, 158, 186].map((x, i) => (
            <circle key={x} cx={x} cy="300" r={3 + (i % 3)} fill="#fff" opacity="0.4" className="bubble" style={{ '--i': i } as React.CSSProperties} />
          ))}
        </g>
        <path d="M58 40h124v16c0 10 26 16 26 44v178c0 20-14 32-34 32H66c-20 0-34-12-34-32V100c0-28 26-34 26-44Z" fill={`url(#${id}g)`} stroke="#fff" strokeOpacity="0.6" strokeWidth="2" />
        <path d="M46 108v156" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.42" />
        <path d={`M34 ${at(1)}H206`} stroke="#ffd37a" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M50 20h140a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8v-8a8 8 0 0 1 8-8Z" fill="#d9a441" />
        <path d="M50 20h140a8 8 0 0 1 8 8v2H42v-2a8 8 0 0 1 8-8Z" fill="#ffe6ae" />
      </svg>
      {children && <div className="jar-text">{children}</div>}
    </div>
  )
}
