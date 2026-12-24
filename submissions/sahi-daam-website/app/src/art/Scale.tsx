// A tarazu. It tips towards the heavier side by the real difference, so the picture and the sum always agree.
import { m, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect, type ReactNode } from 'react'

const ARM = 118
/** 0 when level. A gap of about half the listed price tips it as far as it goes. */
export const tiltFor = (shop: number | null, ref: number | null): number => (shop === null || !ref ? 0 : Math.max(-13, Math.min(13, ((shop - ref) / ref) * 26)))

export function Scale({ tilt, left, right, className = '' }: { tilt: number; left: ReactNode; right: ReactNode; className?: string }) {
  const still = useReducedMotion()
  const a = useSpring(tilt, { stiffness: 90, damping: 7, mass: 1.1 })
  useEffect(() => (still ? a.jump(tilt) : a.set(tilt)), [tilt, still, a])
  // A lower left pan means the left side is heavier.
  const turn = useTransform(a, (v) => -v)
  const rad = Math.PI / 180
  const ly = useTransform(a, (v) => Math.sin(v * rad) * ARM)
  const ry = useTransform(a, (v) => -Math.sin(v * rad) * ARM)
  const inset = useTransform(a, (v) => ARM - Math.cos(v * rad) * ARM)
  const outset = useTransform(inset, (v) => -v)
  return (
    <svg className={`scale ${className}`} viewBox="0 0 360 300" aria-hidden="true">
      <defs>
        <linearGradient id="brassy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6ae" />
          <stop offset="0.45" stopColor="#d9a441" />
          <stop offset="1" stopColor="#8a5f1c" />
        </linearGradient>
        <linearGradient id="pan" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2cf" />
          <stop offset="0.5" stopColor="#cf9736" />
          <stop offset="1" stopColor="#7a5216" />
        </linearGradient>
      </defs>
      <ellipse cx="180" cy="288" rx="92" ry="8" fill="#000" opacity="0.28" />
      <path d="M172 62h16l6 206h-28zM126 284c0-14 24-20 54-20s54 6 54 20z" fill="url(#brassy)" />
      <m.g style={{ y: ly, x: inset }}>
        <Pan x={180 - ARM}>{left}</Pan>
      </m.g>
      <m.g style={{ y: ry, x: outset }}>
        <Pan x={180 + ARM}>{right}</Pan>
      </m.g>
      <m.g style={{ rotate: turn, transformOrigin: '180px 56px', transformBox: 'view-box' }}>
        <path d={`M${180 - ARM - 6} 52C${180 - 60} 44 ${180 + 60} 44 ${180 + ARM + 6} 52v8C${180 + 60} 54 ${180 - 60} 54 ${180 - ARM - 6} 60Z`} fill="url(#brassy)" />
        <path d="M177 22h6l3 34h-12z" fill="url(#brassy)" />
      </m.g>
      <circle cx="180" cy="56" r="11" fill="url(#brassy)" stroke="#fff3d2" strokeOpacity="0.7" />
    </svg>
  )
}
const Pan = ({ x, children }: { x: number; children: ReactNode }) => (
  <g transform={`translate(${x} 56)`}>
    <path d="M0 0-48 118M0 0 48 118M0 0V118" stroke="#e8c37a" strokeWidth="1.6" fill="none" opacity="0.9" />
    <g transform="translate(0 116)">{children}</g>
    <path d="M-58 116H58C54 142 28 152 0 152s-54-10-58-36Z" fill="url(#pan)" />
    <path d="M-58 116H58" stroke="#fff3d2" strokeWidth="2.4" strokeLinecap="round" />
  </g>
)
/** A price tag standing in a pan. */
export const Tag = ({ text, tone }: { text: string; tone: 'shop' | 'list' }) => (
  <g>
    <path d="M-40-44h70l12 12v32h-82z" fill={tone === 'shop' ? '#ffbe3d' : '#8ff0cb'} />
    <path d="M30-44v12h12z" fill="#000" opacity="0.18" />
    <text x="1" y="-14" textAnchor="middle" fontSize="23" fontWeight="700" fill="#08251d" style={{ fontFamily: 'var(--display)' }}>
      {text}
    </text>
  </g>
)
