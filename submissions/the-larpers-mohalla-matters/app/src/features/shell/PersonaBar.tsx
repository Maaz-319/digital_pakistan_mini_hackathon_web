import { useStore } from '../../store/store'
import type { MohallaId, Role } from '../../domain/types'
import { S } from './strings'

const roles: Role[] = ['citizen', 'reporter', 'leader', 'auditor']

export function PersonaBar() {
  const { state, dispatch } = useStore()
  const s = S[state.lang]
  const me = state.session

  const changeRole = (role: Role) => {
    if (role === 'auditor') {
      dispatch({ type: 'SET_SESSION', session: { role, userId: 'auditor', mohallaId: me.mohallaId } })
    } else if (role === 'leader') {
      dispatch({ type: 'SET_SESSION', session: { role, userId: `leader-${me.mohallaId}`, mohallaId: me.mohallaId } })
    } else if (role === 'reporter') {
      dispatch({ type: 'SET_SESSION', session: { role, userId: 'mtk-1', mohallaId: 'mtk' } })
    } else {
      dispatch({ type: 'SET_SESSION', session: { role, userId: 'mtk-2', mohallaId: 'mtk' } })
    }
  }

  const changeResident = (userId: string) => {
    const r = state.residents.find(x => x.id === userId)
    if (!r) return
    dispatch({ type: 'SET_SESSION', session: { role: me.role, userId: r.id, mohallaId: r.mohallaId } })
  }

  const changeMohalla = (mohallaId: MohallaId) => {
    dispatch({ type: 'SET_SESSION', session: { role: 'leader', userId: `leader-${mohallaId}`, mohallaId } })
  }

  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-2 px-3 pt-3 sm:grid-cols-2">
      <label className="flex flex-col gap-0.5 text-xs font-medium text-slate-600">
        {s.role}
        <select
          className="btn w-full"
          value={me.role}
          onChange={e => changeRole(e.target.value as Role)}
        >
          {roles.map(r => (
            <option key={r} value={r}>{s[r]}</option>
          ))}
        </select>
      </label>

      {(me.role === 'citizen' || me.role === 'reporter') && (
        <label className="flex flex-col gap-0.5 text-xs font-medium text-slate-600">
          {s.resident}
          <select
            className="btn w-full"
            value={me.userId}
            onChange={e => changeResident(e.target.value)}
          >
            {state.residents.map(r => (
              <option key={r.id} value={r.id}>
                {r.name[state.lang]} ({r.id})
              </option>
            ))}
          </select>
        </label>
      )}

      {me.role === 'leader' && (
        <label className="flex flex-col gap-0.5 text-xs font-medium text-slate-600">
          {s.mohalla}
          <select
            className="btn w-full"
            value={me.mohallaId}
            onChange={e => changeMohalla(e.target.value as MohallaId)}
          >
            {state.mohallas.map(m => (
              <option key={m.id} value={m.id}>{m.name[state.lang]}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
