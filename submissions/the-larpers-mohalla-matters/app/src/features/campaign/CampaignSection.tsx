import { timeLeft } from '../../domain/format'
import { useStore } from '../../store/store'
import { Leaderboard } from './Leaderboard'
import { LogAction } from './LogAction'
import { currentPhase } from './scoring'
import { S } from './strings'

export function CampaignSection() {
  const { state, now } = useStore()
  const s = S[state.lang]

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-green-950">{s.title}</h2>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
          {s.compressedNote}
        </span>
      </div>

      {state.campaigns.map(c => {
        const phaseNo = currentPhase(c, now)
        const firstStart = Math.min(...c.phases.map(p => p.startsAt))
        const isUpcoming = now < firstStart
        const activePhase = phaseNo ? c.phases.find(p => p.no === phaseNo) : undefined
        const left = activePhase
          ? timeLeft(activePhase.endsAt, now)
          : isUpcoming
            ? timeLeft(firstStart, now)
            : null

        return (
          <article key={c.id} className="card space-y-3 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-base font-bold text-green-950">{c.title[state.lang]}</h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  phaseNo
                    ? 'bg-green-100 text-green-900'
                    : isUpcoming
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {phaseNo ? `${s.currentPhase}: ${phaseNo}` : isUpcoming ? s.upcoming : s.ended}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {c.phases.map(p => (
                <div
                  key={p.no}
                  className={`rounded-lg border p-2 ${
                    p.no === phaseNo ? 'border-green-600 bg-green-50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <p className="font-bold text-slate-900">
                    {p.no === 1 ? s.phase1 : s.phase2}
                  </p>
                  <p className="text-slate-600"><bdi>{p.points} {s.points}</bdi></p>
                </div>
              ))}
            </div>

            {left && (
              <p className="text-xs text-slate-700">
                {phaseNo ? s.timeLeft : s.startsIn}: <bdi className="font-semibold">{left.hours}h</bdi>
              </p>
            )}

            {!isUpcoming && (
              <>
                <Leaderboard campaignId={c.id} />
                <LogAction campaign={c} />
              </>
            )}
          </article>
        )
      })}
    </section>
  )
}
