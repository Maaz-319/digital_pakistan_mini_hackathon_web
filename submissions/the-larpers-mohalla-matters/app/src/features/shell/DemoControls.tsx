import { useState } from 'react'
import { HOUR } from '../../domain/machine'
import { useStore } from '../../store/store'
import { S } from './strings'

export function DemoControls() {
  const { state, dispatch, now } = useStore()
  const s = S[state.lang]
  const [confirming, setConfirming] = useState(false)

  const demoDate = new Date(now).toLocaleString(state.lang === 'ur' ? 'ur-PK' : 'en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="mx-auto max-w-2xl px-3 pt-2">
      <details className="card overflow-hidden">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <span>{s.demoControls}</span>
          <bdi className="text-[11px] font-normal text-slate-500">{demoDate}</bdi>
        </summary>
        <div className="space-y-2 border-t border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-xs text-slate-600">
            {s.demoDate}: <bdi className="font-medium">{demoDate}</bdi>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn text-sm"
              onClick={() => dispatch({ type: 'ADVANCE_CLOCK', ms: 24 * HOUR })}
            >
              <bdi>{s.plus24h}</bdi>
            </button>
            <button
              type="button"
              className="btn text-sm"
              onClick={() => dispatch({ type: 'ADVANCE_CLOCK', ms: 5 * 24 * HOUR })}
            >
              <bdi>{s.plus5d}</bdi>
            </button>
            {!confirming ? (
              <button
                type="button"
                className="btn border-red-700 text-sm text-red-800"
                onClick={() => setConfirming(true)}
              >
                {s.reset}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn border-red-700 bg-red-700 text-sm text-white"
                  onClick={() => {
                    dispatch({ type: 'RESET' })
                    setConfirming(false)
                  }}
                >
                  {s.confirmReset}
                </button>
                <button
                  type="button"
                  className="btn text-sm"
                  onClick={() => setConfirming(false)}
                >
                  {s.cancel}
                </button>
              </>
            )}
          </div>
        </div>
      </details>
    </div>
  )
}
