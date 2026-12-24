import { Words } from '../ui/Words.tsx'
import { useEffect, useRef, useState } from 'react'
import { rs } from '../core/money.ts'
import { replayEarly } from '../early.ts'
import { DICT } from '../i18n/dict.ts'
import { useT } from '../i18n/index.ts'
import { money, setPrefs, useApp } from '../store/app.ts'
import { go, openLayer } from '../store/nav.ts'
import { External, Icon } from '../ui/parts.tsx'
import { stop } from '../voice/speech.ts'
import { openSlip } from './model.ts'
import { VoiceNote } from './VoiceNote.tsx'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
type More = typeof import('./OpeningMore.tsx')

export function Opening() {
  const { t, lang } = useT()
  const trip = useApp((s) => s.trip)
  const totals = useApp((s) => money(s).totals)
  const root = useRef<HTMLDivElement>(null)
  const rule = useRef<HTMLHRElement>(null)
  const [price, setPrice] = useState('')
  // While the voice message plays, the picture of the Quaid speaking takes the portrait's place.
  const [live, setLive] = useState(false)

  // Everything below the first screen arrives straight after it. It holds dated rates, so it is never part of the ready-made page.
  const [more, setMore] = useState<More | null>(null)
  const loading = useRef<Promise<More> | null>(null)
  useEffect(() => {
    loading.current = import('./OpeningMore.tsx')
    void loading.current.then(setMore, () => {})
  }, [])
  useEffect(replayEarly, [])
  // The scroll-linked part is fetched once the page is quiet. The first entrance is plain CSS, so it never waits for a script.
  const [Motion, setMotion] = useState<typeof import('./OpeningMotion.tsx') | null>(null)
  useEffect(() => {
    if (still() || !more) return
    const id = setTimeout(() => void import('./OpeningMotion.tsx').then(setMotion, () => {}), 500)
    return () => clearTimeout(id)
  }, [more])
  useEffect(
    () => () => {
      stop()
      setPrefs({ seenTribute: true })
      delete document.documentElement.dataset.drawn
    },
    [],
  )

  /** The brass line under the quotation becomes the rule on the slip. */
  const carryOn = async () => {
    if (!root.current?.querySelector('.mission')) {
      await loading.current?.catch(() => null)
      await new Promise((ok) => requestAnimationFrame(ok))
    }
    const mission = root.current?.querySelector<HTMLElement>('.mission')
    if (!mission) return
    const from = rule.current?.getBoundingClientRect()
    mission.scrollIntoView({ behavior: 'instant', block: 'start' })
    mission.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
    const to = mission.querySelector('.fig .brass')?.getBoundingClientRect()
    if (!still() && from && to) Motion?.carryLine(from, to)
  }
  const check = () => openSlip('tomato', price.trim() ? { quoteText: price.trim() } : {})

  return (
    <div className="opening" ref={root}>
      {Motion && <Motion.OpeningMotion root={root} />}
      <section className="tribute" aria-label={t('nav.home')}>
        <figure className="portrait" data-live={live ? '' : undefined}>
          <span className="halo" aria-hidden="true" />
          {live && (
            <span className="rings" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          <span className="arch">
            <picture>
              <source type="image/avif" srcSet="/img/quaid-400.avif 400w, /img/quaid-650.avif 650w" sizes="(max-width: 820px) 160px, 420px" />
              <img src="/img/quaid-650.webp" srcSet="/img/quaid-400.webp 400w, /img/quaid-650.webp 650w" sizes="(max-width: 820px) 160px, 420px" width="650" height="853" alt={t('open.portrait')} fetchPriority="high" />
            </picture>
            {more && <img className="orator" src="/img/quaid-speech.webp" width="700" height="933" alt={live ? t('open.orator') : ''} aria-hidden={!live} />}
          </span>
          <svg className="arch-line" viewBox="0 0 100 132" preserveAspectRatio="none" aria-hidden="true">
            <path d="M1 131V53C1 40 7 33 17 27 29 20 43 14 50 1 57 14 71 20 83 27 93 33 99 40 99 53V131Z" />
          </svg>
          <figcaption className="small">{t(live ? 'open.orator.note' : 'open.portrait.note')}</figcaption>
        </figure>
        <div className="tribute-text">
          <p className="day">{t('open.day')}</p>
          <blockquote cite="https://www.na.gov.pk/uploads/1470830141_324.pdf#page=6" lang="en" dir="ltr">
            <p className="quote">
              <span className="ql">
                <Words text="“Black-marketing" step={230} wait={150} />
              </span>{' '}
              <span className="ql">
                <Words text="is another curse…”" step={230} wait={150} from={1} />
              </span>
            </p>
          </blockquote>
          <hr className="brass tribute-rule" ref={rule} />
          <div className="cite">
            <p>
              <b><Words text={t('open.by')} step={120} wait={1500} /></b>
              <br />
              <External href="https://www.na.gov.pk/uploads/1470830141_324.pdf#page=6">
                <Words text={t('open.when')} step={60} wait={1700} />
                <span className="sr"> {t('open.record')}</span>
              </External>
            </p>
            <p className="trans" lang="ur" dir="rtl">
              <span className="nasta"><Words text="چور بازاری ایک اور لعنت ہے…" step={170} wait={1050} /></span>
              <span className="ur small">{DICT['open.translation'][1]}</span>
            </p>
          </div>
          <VoiceNote onPlaying={setLive} />
        </div>
      </section>

      <section className="entry">
        <div className="console glass">
          <form
            className="strip"
            onSubmit={(e) => {
              e.preventDefault()
              check()
            }}
          >
            <label className="strip-price">
              <span className="legend">{t('open.asking')}</span>
              <span className="rupee">
                <span aria-hidden="true">{lang === 'ur' ? 'روپے' : 'Rs'}</span>
                <input className="input big" inputMode="decimal" autoComplete="off" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} />
              </span>
            </label>
            <button className="btn main">{t('open.check')}</button>
            <button type="button" className="btn line" onClick={() => openLayer({ name: 'scan' })}>
              <Icon name="scan" size={22} /> {t('open.scan')}
            </button>
            <button type="button" className="btn line" onClick={() => openLayer({ name: 'ask' })}>
              <Icon name="spark" size={22} /> {t('open.ask')}
            </button>
          </form>
          <div className="row strip-more">
            {trip.lines.length > 0 && (
              <button className="link" onClick={() => go('basket')}>
                {t('open.resume')}: {totals.missing ? `${t('nav.basket')} ${totals.count}` : t('open.resume.detail', { count: trip.lines.length, total: rs(totals.subtotal, lang) })}
              </button>
            )}
            <button className="link" onClick={() => void carryOn()}>
              {t('open.continue')}
            </button>
          </div>
        </div>
      </section>

      {more && <more.OpeningMore />}
    </div>
  )
}
