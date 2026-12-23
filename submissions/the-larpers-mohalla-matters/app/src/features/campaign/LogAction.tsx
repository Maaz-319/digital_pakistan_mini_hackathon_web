import { useRef, useState, type ChangeEvent } from 'react'
import { HOUR } from '../../domain/machine'
import { useStore } from '../../store/store'
import type { Campaign } from '../../domain/types'
import { compress } from '../report/compress'
import { samplePhotos } from '../report/samples'
import { currentPhase } from './scoring'
import { S } from './strings'

export function LogAction({ campaign }: { campaign: Campaign }) {
  const { state, dispatch, now } = useStore()
  const s = S[state.lang]
  const me = state.session
  const isResident = me.role === 'citizen' || me.role === 'reporter'
  const phase = currentPhase(campaign, now)

  const [photo, setPhoto] = useState('')
  const [photoErr, setPhotoErr] = useState('')
  const [err, setErr] = useState('')
  const [parentId, setParentId] = useState('')
  const [dupConfirmed, setDupConfirmed] = useState(false)

  const cameraRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!isResident) {
    return <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">{s.switchPrompt}</p>
  }

  const mine = state.submissions.filter(
    x => x.campaignId === campaign.id && x.residentId === me.userId,
  )
  const phase1Entries = mine.filter(x => x.phase === 1)
  const checkedParentIds = new Set(mine.filter(x => x.phase === 2 && x.parentId).map(x => x.parentId!))
  const eligibleParents = phase1Entries.filter(x => !checkedParentIds.has(x.id))
  const alreadyPhase1 = phase1Entries.length > 0
  const alreadyPhase2 = mine.some(x => x.phase === 2)
  const mohallaRecent = state.submissions.some(
    x => x.campaignId === campaign.id && x.mohallaId === me.mohallaId && x.phase === 1 && now - x.at < 24 * HOUR,
  )
  const locale = state.lang === 'ur' ? 'ur-PK' : 'en-PK'

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoErr('')
    try {
      setPhoto(await compress(file))
    } catch {
      setPhoto('')
      setPhotoErr(s.photoErr)
    }
  }

  const handleSubmit = () => {
    setErr('')
    if (!phase) return
    if (!photo) {
      setErr(s.needPhoto)
      return
    }
    if (phase === 1) {
      if (mohallaRecent && !dupConfirmed) {
        setDupConfirmed(true)
        return
      }
      dispatch({
        type: 'ADD_SUBMISSION',
        submission: {
          id: `sub-${now}-${me.userId}`,
          campaignId: campaign.id,
          phase: 1,
          mohallaId: me.mohallaId,
          residentId: me.userId,
          photo,
          at: now,
        },
      })
      setPhoto('')
      setDupConfirmed(false)
    } else {
      const chosen = parentId || eligibleParents[0]?.id
      if (!chosen) {
        setErr(s.noParent)
        return
      }
      dispatch({
        type: 'ADD_SUBMISSION',
        submission: {
          id: `sub-${now}-${me.userId}`,
          campaignId: campaign.id,
          phase: 2,
          mohallaId: me.mohallaId,
          residentId: me.userId,
          parentId: chosen,
          photo,
          at: now,
        },
      })
      setPhoto('')
      setParentId('')
    }
  }

  const canLog = phase === 1 ? !alreadyPhase1 : phase === 2 ? !alreadyPhase2 && eligibleParents.length > 0 : false

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h4 className="text-sm font-bold text-slate-900">{s.logTitle}</h4>

      {!phase ? (
        <p className="text-xs text-slate-600">{s.phaseClosed}</p>
      ) : phase === 1 && alreadyPhase1 ? (
        <p className="text-xs font-medium text-green-800">{s.alreadyDone1}</p>
      ) : phase === 2 && alreadyPhase2 ? (
        <p className="text-xs font-medium text-green-800">{s.alreadyDone2}</p>
      ) : phase === 2 && eligibleParents.length === 0 ? (
        <p className="text-xs text-slate-700">{s.noParent}</p>
      ) : (
        <div className="space-y-2">
          {phase === 2 && (
            <label className="block space-y-1 text-xs font-medium text-slate-800">
              {s.selectParent}
              <select
                className="btn w-full font-normal"
                value={parentId || eligibleParents[0]?.id || ''}
                onChange={e => setParentId(e.target.value)}
              >
                {eligibleParents.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {new Date(p.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
                  </option>
                ))}
              </select>
            </label>
          )}

          <p className="text-xs font-medium text-slate-700">{s.photo}</p>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn text-xs" onClick={() => cameraRef.current?.click()}>{s.takePhoto}</button>
            <button type="button" className="btn text-xs" onClick={() => fileRef.current?.click()}>{s.choosePhoto}</button>
            <button type="button" className="btn text-xs" onClick={() => { setPhoto(samplePhotos.garbage); setPhotoErr('') }}>{s.useSample}</button>
          </div>
          {photoErr && <p className="text-xs text-red-700">{photoErr}</p>}
          {photo && (
            <div className="space-y-1">
              <img src={photo} alt={s.photo} className="h-28 w-full rounded border border-slate-200 object-cover" />
              <p className="text-xs text-green-800">{s.photoReady}</p>
            </div>
          )}

          {dupConfirmed && (
            <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-2 text-xs font-medium text-amber-950">
              {s.dupWarn}
            </p>
          )}
          {err && <p role="alert" className="text-xs font-medium text-red-700">{err}</p>}

          {canLog && (
            <button
              type="button"
              className="btn btn-primary w-full text-sm font-semibold"
              onClick={handleSubmit}
            >
              {dupConfirmed ? s.confirmDup : phase === 1 ? s.submit1 : s.submit2}
            </button>
          )}
        </div>
      )}

      {mine.length > 0 && (
        <div className="space-y-1 border-t border-slate-200 pt-2">
          <p className="text-xs font-semibold text-slate-700">{s.myEntries}</p>
          <ul className="space-y-1 text-xs text-slate-700">
            {mine.map(x => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {x.phase === 1 ? s.phase1 : s.phase2} (<bdi>+{x.phase === 1 ? 30 : 70} {s.ptsUnit}</bdi>)
                </span>
                <bdi className="text-slate-500">
                  {new Date(x.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
                </bdi>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
