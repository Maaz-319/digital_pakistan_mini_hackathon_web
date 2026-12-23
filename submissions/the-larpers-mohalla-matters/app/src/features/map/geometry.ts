import type { MohallaId, Point } from '../../domain/types'

export function mohallaAt(p: Point): MohallaId {
  const [x, y] = p
  if (x < 180) return y < 180 ? 'mtk' : 'gbc'
  return y < 180 ? 'tsb' : 'shd'
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
