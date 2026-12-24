// Karachi calendar dates. A test clock can be set for repeatable demonstrations.
import type { Lang } from './money.ts'

const ZONE = 'Asia/Karachi'
let fixed: number | null = null

export function setClock(iso: string | null): void {
  fixed = iso ? new Date(iso).getTime() : null
}
export const now = (): number => fixed ?? Date.now()
export const clockIsFixed = (): boolean => fixed !== null

const parts = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

/** YYYY-MM-DD in Karachi. */
export const dayKey = (ms: number = now()): string => parts.format(ms)
/** YYYY-MM in Karachi. */
export const monthKey = (ms: number = now()): string => dayKey(ms).slice(0, 7)

const utc = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}
export const daysBetween = (from: string, to: string): number => Math.round((utc(to) - utc(from)) / 86_400_000)

export function isRealDate(y: number, m: number, d: number): boolean {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

const MONTHS_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function dayText(day: string, lang: Lang): string {
  const [y, m, d] = day.split('-').map(Number)
  return lang === 'ur' ? `⁨${d}⁩ ${MONTHS_UR[m! - 1]} ⁨${y}⁩` : `${d} ${MONTHS_EN[m! - 1]} ${y}`
}
export function monthText(month: string, lang: Lang): string {
  const [y, m] = month.split('-').map(Number)
  return lang === 'ur' ? `${MONTHS_UR[m! - 1]} ⁨${y}⁩` : `${MONTHS_EN[m! - 1]} ${y}`
}
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hour12: false })
export const timeText = (ms: number): string => clock.format(ms)
export const stampText = (ms: number, lang: Lang): string => `${dayText(dayKey(ms), lang)}, ⁨${timeText(ms)}⁩`

/** "today", "2 days ago". */
export function ageText(day: string, lang: Lang, today = dayKey()): string {
  const n = daysBetween(day, today)
  if (n === 0) return lang === 'ur' ? 'آج' : 'today'
  if (n === 1) return lang === 'ur' ? 'کل' : 'yesterday'
  if (n < 0) return dayText(day, lang)
  return lang === 'ur' ? `⁨${n}⁩ دن پہلے` : `${n} days ago`
}
