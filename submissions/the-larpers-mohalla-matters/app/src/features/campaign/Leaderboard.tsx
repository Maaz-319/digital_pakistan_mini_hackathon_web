import { useState } from 'react'
import { useStore } from '../../store/store'
import { score } from './scoring'
import { S } from './strings'

export function Leaderboard({ campaignId }: { campaignId: string }) {
  const { state } = useStore()
  const s = S[state.lang]
  const [mode, setMode] = useState<'perThousand' | 'raw'>('perThousand')

  const rows = score(state, campaignId).sort((a, b) => b[mode] - a[mode])
  const max = Math.max(1, ...rows.map(r => r[mode]))
  const nameOf = (id: string) => state.mohallas.find(m => m.id === id)?.name[state.lang] ?? id

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-green-950">{s.leaderboard}</h4>
        <div className="flex gap-1">
          {(['perThousand', 'raw'] as const).map(m => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-semibold ${
                mode === m
                  ? 'border-green-900 bg-green-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {m === 'perThousand' ? s.perThousand : s.rawTotal}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-600">
        {mode === 'perThousand' ? s.explainPerCapita : s.explainRaw}
      </p>

      <ul className="space-y-2">
        {rows.map((r, i) => {
          const pct = Math.max(4, Math.round((r[mode] / max) * 100))
          const val = mode === 'perThousand' ? r.perThousand.toFixed(1) : String(r.raw)
          return (
            <li key={r.mohallaId} className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-slate-900">
                  <bdi className="me-1.5 text-slate-500">#{i + 1}</bdi>
                  {nameOf(r.mohallaId)}
                </span>
                <bdi className="font-bold text-green-950">{val}</bdi>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" dir="ltr">
                <div
                  className={`h-full rounded-full ${i === 0 ? 'bg-green-700' : 'bg-teal-600'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
