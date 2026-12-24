import { AnimatePresence, LazyMotion, m, MotionConfig } from 'motion/react'
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { checkNotices } from './ai/client.ts'
import { dayText } from './core/dates.ts'
import { rs } from './core/money.ts'
import { replayEarly } from './early.ts'
import { useT } from './i18n/index.ts'
import { answerArrival, chooseStore, clearUndo, getState, leaveSample, money, setPrefs, startSample, useApp } from './store/app.ts'
import { closeAll, go, openLayer, pathOf, useNav, type Layer as L, type Workspace } from './store/nav.ts'
import { Scene, type SceneName } from './art/Scene.tsx'
import { Glass } from './ui/Glass.tsx'
import { useMedia, usePointerLight } from './ui/hooks.ts'
import { enter, features } from './ui/motion.ts'
import { clearToast, Icon, Live, Mark, tell, useToast, toast } from './ui/parts.tsx'
import { dismissMissing, repeat, speak, stop, useVoice } from './voice/speech.ts'
import { Opening } from './features/Opening.tsx'
import { SlipLayer } from './features/Slip.tsx'

const pages = { prices: () => import('./features/Prices.tsx'), shops: () => import('./features/Shops.tsx'), basket: () => import('./features/Basket.tsx'), receipts: () => import('./features/Receipts.tsx') }
const Prices = lazy(() => pages.prices().then((x) => ({ default: x.Prices })))
const Shops = lazy(() => pages.shops().then((x) => ({ default: x.Shops })))
const Basket = lazy(() => pages.basket().then((x) => ({ default: x.Basket })))
const Receipts = lazy(() => pages.receipts().then((x) => ({ default: x.Receipts })))
const ScanLayer = lazy(() => import('./features/Scan.tsx').then((x) => ({ default: x.ScanLayer })))
const AskLayer = lazy(() => import('./features/Ask.tsx').then((x) => ({ default: x.AskLayer })))
const ReportLayer = lazy(() => import('./features/Report.tsx').then((x) => ({ default: x.ReportLayer })))
const ShowLayer = lazy(() => import('./features/Show.tsx').then((x) => ({ default: x.ShowLayer })))
const SourceLayer = lazy(() => import('./features/Source.tsx').then((x) => ({ default: x.SourceLayer })))
const ObserveLayer = lazy(() => import('./features/Observe.tsx').then((x) => ({ default: x.ObserveLayer })))
const PayLayer = lazy(() => import('./features/Pay.tsx').then((x) => ({ default: x.PayLayer })))
const SettingsLayer = lazy(() => import('./features/Settings.tsx').then((x) => ({ default: x.SettingsLayer })))
const WhyLayer = lazy(() => import('./features/Why.tsx').then((x) => ({ default: x.WhyLayer })))
const BudgetLayer = lazy(() => import('./features/Budget.tsx').then((x) => ({ default: x.BudgetLayer })))

const view = (l: L): ReactNode => {
  switch (l.name) {
    case 'slip':
      return <SlipLayer />
    case 'show':
      return <ShowLayer id={l.id} />
    case 'source':
      return <SourceLayer id={l.id} />
    case 'scan':
      return <ScanLayer mode={l.mode} />
    case 'ask':
      return <AskLayer />
    case 'report':
      return <ReportLayer id={l.id} />
    case 'observe':
      return <ObserveLayer />
    case 'pay':
      return <PayLayer />
    case 'settings':
      return <SettingsLayer />
    case 'why':
      return <WhyLayer />
    case 'budget':
      return <BudgetLayer />
    default:
      return null
  }
}

/** Holds a failure inside its own part of the page. The part is drawn afresh twice before the fallback is shown. */
class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean; tries: number }> {
  override state = { failed: false, tries: 0 }
  timer = 0
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override componentDidCatch() {
    if (this.state.tries < 2) this.timer = window.setTimeout(() => this.setState((s) => ({ failed: false, tries: s.tries + 1 })), 30)
  }
  override componentWillUnmount() {
    clearTimeout(this.timer)
  }
  override render() {
    if (!this.state.failed) return this.props.children
    return this.state.tries < 2 ? null : this.props.fallback
  }
}
/** A view that keeps failing is closed properly, so the page under it stays usable. */
const LayerFailed = () => {
  const { t } = useT()
  useEffect(() => {
    closeAll()
    toast(t('common.crashed'))
    // eslint-disable-next-line
  }, [])
  return null
}
const Crashed = () => {
  const { t } = useT()
  return (
    <div className="empty">
      <p>{t('common.crashed')}</p>
      <button className="btn main" onClick={() => location.reload()}>
        {t('common.retry')}
      </button>
    </div>
  )
}

/** After a reconnect, looks once for a newer official list. It only says so: no price changes by itself. */
function NewerList({ online }: { online: boolean }) {
  const { t, lang } = useT()
  const book = useApp((s) => s.book)
  const was = useRef(online)
  const [date, setDate] = useState<string | null>(null)
  useEffect(() => {
    const back = online && !was.current
    was.current = online
    if (!back || getState().mode === 'sample') return
    const stopIt = new AbortController()
    void checkNotices(stopIt.signal).then((r) => {
      const ours = book.notices.filter((n) => n.cadence === 'daily').map((n) => n.issueDate).sort().at(-1)
      const theirs = r?.pages.map((x) => x.newest?.date ?? '').sort().at(-1)
      if (ours && theirs && theirs > ours) setDate(theirs)
    })
    return () => stopIt.abort()
    // eslint-disable-next-line
  }, [online])
  if (!date) return null
  return (
    <p className="note newer" role="status">
      {t('source.newer', { date: dayText(date, lang) })}{' '}
      <button className="link" onClick={() => (setDate(null), openLayer({ name: 'source' }))}>
        {t('open.source')}
      </button>
    </p>
  )
}

export const App = () => (
  <Guard fallback={<Crashed />}>
    <Shell />
  </Guard>
)
function Shell() {
  const { t, lang } = useT()
  const nav = useNav()
  const online = useApp((s) => s.online)
  const mode = useApp((s) => s.mode)
  const persistent = useApp((s) => s.persistent)
  const saveFailed = useApp((s) => s.saveFailed)
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
    document.title = nav.at === 'home' ? `${t('app.name')}: ${t('app.tag')}` : `${t(`nav.${nav.at}`)} | ${t('app.name')}`
  }, [lang, nav.at, t])
  useEffect(() => stop(), [nav.at])
  const home = nav.at === 'home'
  const glass = useApp((s) => s.prefs.glass)
  const [shelf, setShelf] = useState<SceneName>('vegetable')
  usePointerLight()
  useEffect(() => {
    const flat = glass === 'off' || (glass === 'auto' && matchMedia('(prefers-reduced-transparency: reduce)').matches)
    document.documentElement.dataset.glass = flat ? 'off' : 'on'
  }, [glass])
  const scene: SceneName = nav.at === 'prices' ? shelf : nav.at
  useLayoutEffect(() => void (document.documentElement.dataset.scene = scene), [scene])
  // The other pages are fetched while nothing else is happening, so moving to one never shows a blank.
  useEffect(() => {
    const id = setTimeout(() => Object.values(pages).forEach((f) => void f().catch(() => {})), 2500)
    return () => clearTimeout(id)
  }, [])
  // The opening does this for itself. Every other page starts empty, so it is ready as soon as it is drawn.
  useEffect(() => {
    if (!home) replayEarly()
    // eslint-disable-next-line
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={features} strict>
        <a className="skip" href="#main">
          {t('nav.skip')}
        </a>
        <Scene name={scene} />
        <Head at={nav.at} />
        {mode === 'sample' && <SampleBar />}
        {!online && <p className="note offline">{t('offline.banner')}</p>}
        <NewerList online={online} />
        {!persistent && <p className="note alert">{t('storage.session')}</p>}
        {saveFailed && (
          <p className="note alert" role="alert">
            {t('storage.failed')}
          </p>
        )}
        <main id="main" className={home ? 'home' : 'pagemain'} tabIndex={-1}>
          <Guard key={nav.at} fallback={<Crashed />}>
            <Suspense fallback={<p className="quiet">{t('common.loading')}</p>}>
              {home && <Opening />}
              {nav.at === 'prices' && <Prices onShelf={setShelf} />}
              {nav.at === 'shops' && <Shops />}
              {nav.at === 'basket' && <Basket />}
              {nav.at === 'receipts' && <Receipts />}
            </Suspense>
          </Guard>
        </main>
        {!home && <Dock />}
        <Suspense fallback={null}>
          <AnimatePresence>
            {nav.layers.map((l, i) => (
              <Guard key={`${i}${l.name}${l.id ?? ''}`} fallback={<LayerFailed />}>
                {view(l)}
              </Guard>
            ))}
          </AnimatePresence>
        </Suspense>
        <Arrival />
        <Toaster />
        <Speaking />
        <Live />
      </LazyMotion>
    </MotionConfig>
  )
}

const TAB_ICON = { home: 'home', prices: 'tag', shops: 'pin', basket: 'basket', receipts: 'list' } as const
function Head({ at }: { at: Workspace }) {
  const { t, lang } = useT()
  const voice = useApp((s) => s.prefs.voice)
  const count = useApp((s) => s.trip.lines.length)
  const home = at === 'home'
  const link = (w: Workspace) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    go(w)
  }
  return (
    <header className={`head ${home ? 'over' : ''}`}>
      <div className="head-in">
        <a className="brand" href="/" onClick={link('home')}>
          <Mark light />
          <span className="en" lang="en">
            Sahi Daam
          </span>
          <span className="urd" lang="ur">
            صحیح دام
          </span>
          <span className="sr">{t('nav.home')}</span>
        </a>
        <nav className="tabs" aria-label={t('nav.main')}>
          {(['home', 'prices', 'shops', 'basket', 'receipts'] as const).map((w) => (
            <a key={w} className={`tab ${w === 'home' ? 'to-home' : ''}`} href={pathOf(w)} onClick={link(w)} aria-current={at === w ? 'page' : undefined}>
              <Icon name={TAB_ICON[w]} size={21} />
              {t(w === 'home' ? 'nav.start' : `nav.${w}`)}
              {w === 'basket' && count > 0 && (
                <>
                  <span className="bub" aria-hidden="true">
                    {count}
                  </span>
                  <span className="sr"> ({count})</span>
                </>
              )}
              {at === w && <m.span layoutId="tab" className="mark" transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.9 }} />}
            </a>
          ))}
        </nav>
        <div className="head-tools">
          <div className="langsw" role="group" aria-label={t('settings.language')}>
            <button lang="en" aria-pressed={lang === 'en'} onClick={() => setPrefs({ lang: 'en', langChosen: true })}>
              EN<span className="sr">, English</span>
            </button>
            <button lang="ur" className="ur" aria-pressed={lang === 'ur'} onClick={() => setPrefs({ lang: 'ur', langChosen: true })}>
              اردو
            </button>
          </div>
          <button
            className="icon-btn"
            aria-pressed={voice}
            aria-label={t('voice.assist')}
            onClick={() => {
              setPrefs({ voice: !voice })
              if (voice) stop()
              else speak(t('voice.enabled'))
              tell(t(voice ? 'voice.off' : 'voice.on'))
            }}
          >
            <Icon name={voice ? 'sound' : 'mute'} />
          </button>
          <button className="icon-btn" onClick={() => openLayer({ name: 'settings' })} aria-label={t('nav.settings')}>
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  )
}

function Dock() {
  const { t, lang } = useT()
  const total = useApp((s) => money(s).totals)
  // Without every shop price there is no true total yet, so the number of items is shown instead.
  const sum = total.missing ? `${t('nav.basket')} ${total.count}` : rs(total.subtotal, lang)
  const phone = useMedia('(max-width: 820px)')
  // On a phone the basket is in the bottom bar already, so only Scan and Ask float.
  if (phone) {
    return (
      <nav className="dock" aria-label={t('nav.tools')}>
        <Glass tone="dark">
          <button onClick={() => openLayer({ name: 'scan' })} aria-label={t('open.scan')}>
            <Icon name="scan" size={30} />
          </button>
        </Glass>
        <button className="askorb" onClick={() => openLayer({ name: 'ask' })} aria-label={t('open.ask')}>
          <Icon name="spark" size={28} />
        </button>
      </nav>
    )
  }
  return (
    <nav className="dock" aria-label={t('nav.tools')}>
      <Glass tone="dark">
        <button onClick={() => openLayer({ name: 'scan' })}>
          <Icon name="scan" size={22} /> {t('open.scan')}
        </button>
        <button onClick={() => openLayer({ name: 'ask' })}>
          <Icon name="spark" size={22} /> {t('open.ask')}
        </button>
        <button onClick={() => go('basket')} aria-label={total.missing ? sum : `${t('nav.basket')}, ${sum}`}>
          <Icon name="basket" size={22} /> {total.count ? <span className="sum">{sum}</span> : t('nav.basket')}
        </button>
      </Glass>
    </nav>
  )
}

function SampleBar() {
  const { t } = useT()
  return (
    <div className="note sample">
      <span>{t('sample.banner')}</span>
      <span className="row">
        <button onClick={() => void startSample().then(() => closeAll('shops'))}>{t('sample.reset')}</button>
        <button onClick={() => void startSample(true).then(() => closeAll('basket'))}>{t('sample.ready')}</button>
        <button onClick={() => void leaveSample().then(() => closeAll('prices'))}>{t('sample.leave')}</button>
      </span>
    </div>
  )
}

/** Asked once after the shopper comes back. Switching tabs is never taken as arriving. */
function Arrival() {
  const { t, p } = useT()
  const trip = useApp((s) => s.trip)
  const layers = useNav().layers.length
  const ready = useApp((s) => s.ready)
  const [back, setBack] = useState(false)
  // A page opened with a trip still waiting means the shopper has come back to it.
  useEffect(() => {
    if (ready && getState().trip.pendingArrival) setBack(true)
  }, [ready])
  useEffect(() => {
    let left = false
    const show = () => {
      if (document.visibilityState === 'hidden') left = true
      else if (left && getState().trip.pendingArrival) setBack(true)
    }
    const page = () => getState().trip.pendingArrival && setBack(true)
    document.addEventListener('visibilitychange', show)
    addEventListener('pageshow', page)
    return () => {
      document.removeEventListener('visibilitychange', show)
      removeEventListener('pageshow', page)
    }
  }, [])
  const open = back && trip.pendingArrival && trip.store && !layers
  const done = (f: () => void) => {
    f()
    setBack(false)
  }
  return (
    <AnimatePresence>
      {open && (
        <m.section className="arrival" role="alertdialog" aria-labelledby="arrive" aria-describedby="arrive-at" initial={enter({ y: 30, opacity: 0 })} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.85 }}>
          <div>
            <h2 id="arrive">{t('arrive.title')}</h2>
            <p id="arrive-at">{p(trip.store!.name)}</p>
          </div>
          <div className="row">
            <button className="btn main" autoFocus onClick={() => done(() => (answerArrival(true), go('basket')))}>
              {t('common.yes')}
            </button>
            <button className="btn line" onClick={() => done(() => answerArrival(false))}>
              {t('arrive.not')}
            </button>
            <button className="link" onClick={() => done(() => (answerArrival(false), chooseStore(null), go('shops')))}>
              {t('arrive.change')}
            </button>
          </div>
        </m.section>
      )}
    </AnimatePresence>
  )
}

function Toaster() {
  const x = useToast()
  return (
    <div className="toast">
      <AnimatePresence mode="popLayout">
        {x && (
          <m.div key={x.id} initial={enter({ y: 16, opacity: 0 })} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
            <span>{x.text}</span>
            {x.action && (
              <button
                onClick={() => {
                  x.action!.run()
                  clearUndo()
                  clearToast()
                }}
              >
                {x.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Speaking() {
  const { t } = useT()
  const v = useVoice()
  if (v.missing) {
    return (
      <div className="speaking">
        <span>{t('voice.missing', { lang: t(v.missing === 'ur' ? 'voice.urdu' : 'voice.english') })}</span>
        <button onClick={dismissMissing}>{t('common.close')}</button>
      </div>
    )
  }
  if (!v.speaking) return null
  return (
    <div className="speaking">
      <span>{t('voice.speaking')}</span>
      <button onClick={() => stop()}>{t('voice.stop')}</button>
      <button onClick={() => repeat()}>{t('voice.repeat')}</button>
    </div>
  )
}
