// Asked before anything leaves the device. The choice can be taken back in Settings.
import { useState } from 'react'
import { useT } from '../i18n/index.ts'
import { getState, setPrefs } from '../store/app.ts'

export function useConsent() {
  const [next, setNext] = useState<(() => void) | null>(null)
  return {
    asking: !!next,
    ask: (run: () => void) => (getState().prefs.cloud ? run() : setNext(() => run)),
    props: {
      onYes: () => {
        setPrefs({ cloud: true })
        setNext(null)
        next?.()
      },
      onNo: () => setNext(null),
    },
  }
}
export function Consent({ kind, provider, onYes, onNo }: { kind: 'photo' | 'text'; provider: string; onYes: () => void; onNo: () => void }) {
  const { t } = useT()
  return (
    <div className="consent" role="group" aria-label={t('consent.title', { provider })}>
      <b>{t('consent.title', { provider })}</b>
      <p className="small">{t(kind === 'photo' ? 'consent.photo' : 'consent.text', { provider })}</p>
      <div className="row">
        <button className="btn main" onClick={onYes} autoFocus>
          {t('consent.yes')}
        </button>
        <button className="link" onClick={onNo}>
          {t('consent.no')}
        </button>
      </div>
    </div>
  )
}
