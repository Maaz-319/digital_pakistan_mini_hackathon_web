import type { Category } from './types'
// Demo reference rates in PKR, not official government rates.
export const rateCard: Record<Category, [number, number]> = {
  streetlight: [3500, 8000], sewage: [12000, 28000], garbage: [5000, 15000],
  road: [15000, 45000], water_power: [6000, 18000],
}
export const inRange = (c: Category, n: number) => n >= rateCard[c][0] && n <= rateCard[c][1]
