import { useEffect, useState } from 'react'
import { aiHealth } from '../ai/client.ts'
import type { Health } from '../ai/contracts.ts'
import { rs } from '../core/money.ts'
import { useT } from '../i18n/index.ts'
import { canPrepare, prepareOffline } from '../offline.ts'
import { budgetNow, clearEverything, leaveSample, setPrefs, startSample, useApp } from '../store/app.ts'
import { closeAll, openLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Confirm, External, Seg, tell, toast } from '../ui/parts.tsx'
import { speak, stop, useVoice } from '../voice/speech.ts'
import { clearChat, forgetConsent } from './Ask.tsx'

export function SettingsLayer() {
  const { t, lang } = useT()
  const prefs = useApp((s) => s.prefs)
  const mode = useApp((s) => s.mode)
  const budget = useApp(budgetNow)
  const voice = useVoice()
  const [ai, setAi] = useState<Health['ai'] | null>(null)
  const [off, setOff] = useState<{ done: number; total: number } | 'ready' | 'failed' | null>(null)
  useEffect(() => void aiHealth(true).then(setAi), [])
  const setVoice = (on: boolean) => {
    setPrefs({ voice: on })
    if (on) speak(t('voice.enabled'))
    else stop()
  }
  return (
    <Layer title={t('nav.settings')} shape="narrow" className="settings-layer">
      <div className="settings">
        <section>
          <Seg legend={t('settings.language')} value={prefs.lang} options={[{ value: 'en', label: t('lang.en'), lang: 'en' }, { value: 'ur', label: t('lang.ur'), lang: 'ur' }]} onChange={(l) => setPrefs({ lang: l, langChosen: true })} />
        </section>
        <section>
          <label className="check">
            <input type="checkbox" checked={prefs.voice} onChange={(e) => setVoice(e.target.checked)} />
            {t('voice.assist')}
          </label>
          {voice.loaded && !(lang === 'ur' ? voice.ur : voice.en) && (
            <p className="small quiet">
              {t('voice.missing', { lang: t(lang === 'ur' ? 'voice.urdu' : 'voice.english') })} {lang === 'ur' && t('voice.missing.tip')}
            </p>
          )}
        </section>
        <section>
          <Seg legend={t('settings.glass')} value={prefs.glass} options={(['auto', 'on', 'off'] as const).map((v) => ({ value: v, label: t(`settings.glass.${v}`) }))} onChange={(glass) => setPrefs({ glass })} />
          <p className="small quiet">{t('settings.glass.note')}</p>
        </section>
        <section className="settings-line">
          <span>
            {t('budget.title')}: <b className="num">{budget === null ? t('budget.none') : rs(budget, lang)}</b>
          </span>
          <button className="link" onClick={() => openLayer({ name: 'budget' })}>
            {t(budget === null ? 'budget.add' : 'common.change')}
          </button>
        </section>
        <section>
          <h3>{t('mission.sample')}</h3>
          <p className="small quiet">{t('mission.sample.note')}</p>
          <div className="row">
            <button className="btn line" onClick={() => void startSample().then(() => closeAll('shops'))}>
              {t(mode === 'sample' ? 'sample.reset' : 'mission.sample')}
            </button>
            {mode === 'sample' && (
              <button className="link" onClick={() => void leaveSample().then(() => closeAll('prices'))}>
                {t('sample.leave')}
              </button>
            )}
          </div>
        </section>
        <section>
          <h3>{t('settings.ai')}</h3>
          <p className="small">{ai?.configured ? t('settings.ai.on', { provider: ai.provider! }) : t('settings.ai.off')}</p>
          {prefs.cloud && (
            <button className="link" onClick={forgetConsent}>
              {t('settings.ai.forget')}
            </button>
          )}
        </section>
        <section>
          <h3>{t('settings.offline')}</h3>
          <p className="small">{t(canPrepare() ? 'settings.offline.note' : 'settings.offline.none', { mb: 22 })}</p>
          {canPrepare() && (
            <>
              <button
                className="btn line"
                disabled={!!off && typeof off === 'object'}
                onClick={() => {
                  setOff({ done: 0, total: 1 })
                  void prepareOffline((done, total) => setOff({ done, total })).then((ok) => (setOff(ok ? 'ready' : 'failed'), tell(t(ok ? 'settings.offline.done' : 'settings.offline.failed'))))
                }}
              >
                {t('settings.offline.start')}
              </button>
              {off && <p className="small">{off === 'ready' ? t('settings.offline.done') : off === 'failed' ? t('settings.offline.failed') : t('settings.offline.working', off)}</p>}
            </>
          )}
        </section>
        <section>
          <h3>{t('settings.privacy')}</h3>
          <ul className="bul small">
            {(['settings.privacy.1', 'settings.privacy.2', 'settings.privacy.3', 'settings.privacy.4'] as const).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
          <Confirm
            ask={t('settings.clear.ask')}
            yes={t('settings.clear')}
            onYes={() => {
              clearChat()
              void clearEverything().then(() => toast(t('settings.clear.done')))
            }}
          >
            {(open) => (
              <button className="btn warn" onClick={open}>
                {t('settings.clear')}
              </button>
            )}
          </Confirm>
        </section>
        <section>
          <button className="link" onClick={() => closeAll('home')}>
            {t('open.replay')}
          </button>
        </section>
        <details>
          <summary className="link">{t('settings.credits')}</summary>
          <ul className="bul small">
            {(['credits.portrait', 'credits.places', 'credits.photos', 'credits.model', 'credits.map'] as const).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
          <External href="/credits.txt">{t('credits.all')}</External>
        </details>
      </div>
    </Layer>
  )
}
