import type { MouseEvent } from 'react'
import { bucket } from '../../domain/machine'
import { tx } from '../../domain/format'
import { useStore } from '../../store/store'
import type { MohallaId, Point, Ticket } from '../../domain/types'
import { mohallaAt } from './geometry'
import { S } from './strings'

const pinStyle = {
  open: { fill: '#b91c1c', symbol: '!' },
  inProgress: { fill: '#b45309', symbol: '…' },
  resolved: { fill: '#15803d', symbol: '✓' },
  disputed: { fill: '#7e22ce', symbol: '×' },
} as const

const shortLabels: Record<MohallaId, { en: string; ur: string }> = {
  mtk: { en: 'Model Town K', ur: 'ماڈل ٹاؤن کے' },
  tsb: { en: 'Township B1', ur: 'ٹاؤن شپ بی1' },
  gbc: { en: 'Gulberg III C', ur: 'گلبرگ 3 سی' },
  shd: { en: 'Shadman I', ur: 'شادمان 1' },
}

const areaFill: Record<MohallaId, string> = {
  mtk: '#ecfdf5',
  tsb: '#eff6ff',
  gbc: '#fefce8',
  shd: '#fdf2f8',
}

export interface MohallaMapProps {
  tickets: Ticket[]
  selected?: MohallaId
  onSelectMohalla?: (m: MohallaId) => void
  onOpenTicket?: (id: string) => void
  onPick?: (p: Point) => void
  picked?: Point
}

export function MohallaMap({
  tickets,
  selected,
  onSelectMohalla,
  onOpenTicket,
  onPick,
  picked,
}: MohallaMapProps) {
  const { state } = useStore()
  const s = S[state.lang]
  const isUr = state.lang === 'ur'

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const local = pt.matrixTransform(ctm.inverse())
    const x = Math.max(8, Math.min(352, Math.round(local.x)))
    const y = Math.max(8, Math.min(352, Math.round(local.y)))
    if (onPick) {
      onPick([x, y])
    } else if (onSelectMohalla) {
      onSelectMohalla(mohallaAt([x, y]))
    }
  }

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-green-900/30 bg-white shadow-sm" dir="ltr">
        <svg
          viewBox="0 0 360 360"
          width="100%"
          className="block h-auto touch-manipulation select-none"
          style={{ direction: 'ltr' }}
          role="img"
          aria-label={s.title}
          onClick={handleSvgClick}
        >
          {state.mohallas.map(m => {
            const pts = m.polygon.map(([x, y]) => `${x},${y}`).join(' ')
            const active = selected === m.id
            const [cx, cy] = m.center
            return (
              <g key={m.id}>
                <polygon
                  points={pts}
                  fill={areaFill[m.id]}
                  stroke={active ? '#14532d' : '#64748b'}
                  strokeWidth={active ? 3.5 : 1.5}
                  className="cursor-pointer transition-colors"
                />
                <text
                  x={cx}
                  y={cy < 180 ? 24 : 204}
                  textAnchor="middle"
                  fontSize={isUr ? '12' : '12'}
                  fontWeight="700"
                  fill="#0f172a"
                  direction={isUr ? 'rtl' : 'ltr'}
                  pointerEvents="none"
                >
                  {shortLabels[m.id][state.lang]}
                </text>
              </g>
            )
          })}

          {/* Cluster shared edge between mtk and tsb */}
          <line
            x1="180"
            y1="0"
            x2="180"
            y2="180"
            stroke="#0f766e"
            strokeWidth="5"
            strokeDasharray="8 6"
            pointerEvents="none"
          />

          {/* Ticket pins */}
          {tickets.map(t => {
            const b = bucket(t.status)
            const style = pinStyle[b]
            const [x, y] = t.pin
            const isCluster = t.shares.length > 1
            return (
              <g
                key={t.id}
                className={onOpenTicket ? 'cursor-pointer' : undefined}
                onClick={e => {
                  if (!onOpenTicket) return
                  e.stopPropagation()
                  onOpenTicket(t.id)
                }}
              >
                <title>{`${t.id}: ${tx(t.title, state.lang)}`}</title>
                <circle cx={x} cy={y} r="18" fill="transparent" />
                <circle cx={x} cy={y} r="9" fill={style.fill} stroke="#ffffff" strokeWidth="2" />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#ffffff"
                  pointerEvents="none"
                >
                  {style.symbol}
                </text>
                {isCluster && (
                  <g pointerEvents="none">
                    <circle cx={x + 9} cy={y - 9} r="6.5" fill="#0f766e" stroke="#ffffff" strokeWidth="1.5" />
                    <text
                      x={x + 9}
                      y={y - 5.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      2
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {/* Picked pin for ReportPage */}
          {picked && (
            <g pointerEvents="none">
              <circle cx={picked[0]} cy={picked[1]} r="11" fill="none" stroke="#14532d" strokeWidth="2.5" strokeDasharray="3 2" />
              <circle cx={picked[0]} cy={picked[1]} r="5" fill="#14532d" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}
        </svg>
      </div>

      <p className="text-center text-xs text-slate-600">{s.disclaimer}</p>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-700">
        {(['open', 'inProgress', 'resolved', 'disputed'] as const).map(k => (
          <span key={k} className="inline-flex items-center gap-1">
            <span
              className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: pinStyle[k].fill }}
              aria-hidden="true"
            >
              {pinStyle[k].symbol}
            </span>
            {s[k]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-teal-700 text-[10px] font-bold text-white" aria-hidden="true">
            2
          </span>
          {s.cluster}
        </span>
        {picked && (
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-green-900 bg-green-900/40" aria-hidden="true" />
            {s.selectedPin}
          </span>
        )}
      </div>
    </div>
  )
}
