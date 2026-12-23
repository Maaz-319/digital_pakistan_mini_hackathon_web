import { useStore } from '../../store/store'
import { CampaignSection } from '../campaign/CampaignSection'
import { EventForm } from './EventForm'
import { EventList } from './EventList'
import { S } from './strings'

export function EventsPage() {
  const { state } = useStore()
  const s = S[state.lang]

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-green-950">{s.title}</h2>
        <EventList />
        <EventForm />
      </section>

      <CampaignSection />
    </div>
  )
}
