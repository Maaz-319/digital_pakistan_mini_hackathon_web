import { useStore } from '../../store/store'
import { S } from './strings'

export function Header() {
  const { state, dispatch } = useStore()
  const s = S[state.lang]

  return (
    <header className="sticky top-0 z-20 border-b border-green-900/15 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="truncate text-lg font-bold text-green-950">{s.appName}</h1>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
            {s.demoData}
          </span>
        </div>
        <button
          type="button"
          className="btn shrink-0 text-sm"
          onClick={() => dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'ur' : 'en' })}
        >
          {s.language}
        </button>
      </div>
    </header>
  )
}
