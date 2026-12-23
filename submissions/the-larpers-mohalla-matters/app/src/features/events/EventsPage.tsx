import { useStore } from '../../store/store'

export function EventsPage() {
  const { state } = useStore()
  return (
    <div className="card p-5 text-center">
      <p className="text-base font-semibold text-green-950">
        {state.lang === 'ur' ? 'تقریبات' : 'Events'}
      </p>
    </div>
  )
}
