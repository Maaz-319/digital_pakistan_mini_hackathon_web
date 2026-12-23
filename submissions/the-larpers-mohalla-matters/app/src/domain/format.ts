import type { Lang, Text } from './types'
export const tx = (t: Text, lang: Lang) => (typeof t === 'string' ? t : t[lang])
export const pkr = (n: number) => `PKR ${n.toLocaleString('en-PK')}`
export const timeLeft = (due: number, now: number) => ({ hours: Math.ceil(Math.abs(due - now) / 3600000), overdue: now > due })
