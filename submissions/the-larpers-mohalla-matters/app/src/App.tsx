import { useState } from 'react'
import { Header } from './features/shell/Header'
import { PersonaBar } from './features/shell/PersonaBar'
import { DemoControls } from './features/shell/DemoControls'
import { BottomNav, type Tab } from './features/shell/BottomNav'
import { MapPage } from './features/map/MapPage'
import { ReportPage } from './features/report/ReportPage'
import { IssuesPage } from './features/ticket/IssuesPage'
import { TicketDetail } from './features/ticket/TicketDetail'
import { LedgerPage } from './features/ledger/LedgerPage'
import { EventsPage } from './features/events/EventsPage'
import { AuditQueue } from './features/audit/AuditQueue'

export default function App() {
  const [tab, setTab] = useState<Tab>('map')
  const [openId, setOpenId] = useState<string | null>(null)

  const openTicket = (id: string) => setOpenId(id)
  const changeTab = (next: Tab) => {
    setOpenId(null)
    setTab(next)
  }

  return (
    <div className="min-h-screen overflow-x-hidden pb-20">
      <Header />
      <PersonaBar />
      <DemoControls />

      <main className="mx-auto max-w-2xl px-3 pt-3">
        {openId ? (
          <TicketDetail id={openId} onBack={() => setOpenId(null)} />
        ) : (
          <>
            {tab === 'map' && <MapPage onOpen={openTicket} />}
            {tab === 'report' && <ReportPage onDone={openTicket} />}
            {tab === 'issues' && (
              <>
                <AuditQueue onOpen={openTicket} />
                <IssuesPage onOpen={openTicket} />
              </>
            )}
            {tab === 'budget' && <LedgerPage onOpen={openTicket} />}
            {tab === 'events' && <EventsPage />}
          </>
        )}
      </main>

      <BottomNav tab={tab} onChange={changeTab} />
    </div>
  )
}
