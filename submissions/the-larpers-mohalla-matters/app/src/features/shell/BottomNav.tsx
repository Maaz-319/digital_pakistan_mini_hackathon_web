import { useStore } from '../../store/store'
import { S } from './strings'

export type Tab = 'map' | 'report' | 'issues' | 'budget' | 'events'

const items: { id: Tab; key: 'tabMap' | 'tabReport' | 'tabIssues' | 'tabBudget' | 'tabEvents' }[] = [
  { id: 'map', key: 'tabMap' },
  { id: 'report', key: 'tabReport' },
  { id: 'issues', key: 'tabIssues' },
  { id: 'budget', key: 'tabBudget' },
  { id: 'events', key: 'tabEvents' },
]

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const { state } = useStore()
  const s = S[state.lang]

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-green-900/20 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5">
        {items.map(item => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange(item.id)}
              className={`min-h-[48px] px-1 py-2 text-center text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? 'border-t-2 border-green-900 bg-green-50 text-green-950'
                  : 'border-t-2 border-transparent text-slate-600 hover:text-green-900'
              }`}
            >
              {s[item.key]}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
