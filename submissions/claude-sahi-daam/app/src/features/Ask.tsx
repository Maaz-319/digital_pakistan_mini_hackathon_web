import { Words } from '../ui/Words.tsx'
import { useEffect, useRef, useState } from 'react'
import { aiHealth, callAi } from '../ai/client.ts'
import type { Health, Turn } from '../ai/contracts.ts'
import { answer, chipsFor, onlyKnownNumbers, type Memory } from '../core/assist.ts'
import { preview, type Change } from '../core/change.ts'
import { dateState } from '../core/label.ts'
import { perText, quantityText, rs, type Bi, type Lang } from '../core/money.ts'
import { runTool, type Card, type Outcome, type Screen } from '../core/tools.ts'
import { dayText } from '../core/dates.ts'
import { comma, useT } from '../i18n/index.ts'
import { getState, setPrefs, useApp } from '../store/app.ts'
import { closeAll, go, openLayer, type LayerName } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Amount, Icon, Status, tell } from '../ui/parts.tsx'
import { announce, canListen, listen, speak, stop, type HearError } from '../voice/speech.ts'
import { PreviewBox, suggestionText } from './Basket.tsx'
import { Consent, useConsent } from './Consent.tsx'
import { contextFor, openSlip } from './model.ts'
import { Figures } from './SlipFigures.tsx'
import { distanceText, reasonText } from './Shops.tsx'

type Message =
  | { id: number; who: 'you'; text: string }
  | { id: number; who: 'helper'; text: Bi; cards: Card[]; changes: Outcome['changes']; opens: Outcome['opens']; chips: Bi[]; by: 'device' | string; note?: string; done?: string }

// The conversation lasts as long as the page, so closing the panel or changing language never loses it.
let thread: Message[] = []
let memory: Memory = { focus: null, pending: null }
let turns: Turn[] = []
let useLive = false
let count = 0
export const clearChat = () => {
  thread = []
  turns = []
  memory = { focus: null, pending: null }
}

export function AskLayer() {
  const { t, p, lang } = useT()
  const [log, setLog] = useState(thread)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [hearing, setHearing] = useState<(() => void) | null>(null)
  const [mic, setMic] = useState<HearError | 'note' | 'check' | null>(null)
  const [ai, setAi] = useState<Health['ai'] | null>(null)
  const [live, setLive] = useState(useLive)
  const consent = useConsent()
  const abort = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const open = useApp((s) => contextFor(s).open !== null)

  useEffect(() => {
    void aiHealth().then(setAi)
    return () => {
      abort.current?.abort()
      stop()
    }
  }, [])
  useEffect(() => () => hearing?.(), [hearing])
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [log, busy])

  const put = (m: Message) => {
    thread = [...thread, m]
    setLog(thread)
  }
  const send = async (raw: string) => {
    const q = raw.trim().slice(0, 600)
    if (!q || busy) return
    hearing?.()
    setText('')
    setMic(null)
    put({ id: ++count, who: 'you', text: q })
    const c = contextFor(getState())
    const local = answer(q, c, memory)
    let reply: Message & { who: 'helper' } = { id: ++count, who: 'helper', text: local.text, cards: local.cards, changes: local.changes, opens: local.opens, chips: local.chips, by: 'device' }
    memory = local.memory
    if (live && ai?.configured) {
      setBusy(true)
      abort.current = new AbortController()
      const r = await askLive(q, lang, abort.current.signal)
      setBusy(false)
      if (r.ok) reply = { ...reply, text: lang === 'ur' ? [local.text[0], r.text] : [r.text, local.text[1]], cards: r.cards.length ? r.cards : local.cards, changes: r.changes, opens: r.opens, by: r.provider }
      else if (r.error === 'cancelled') return
      else reply.note = t('ask.live.failed', { reason: t(`ai.error.${r.error}`) })
    }
    put(reply)
    tell(p(reply.text))
    announce(p(reply.text))
  }
  const talk = () => {
    if (!canListen) return
    setMic('note')
    const halt = listen(lang, {
      text: (s) => setText(s),
      end: (e) => {
        setHearing(null)
        setMic(e ?? 'check')
        input.current?.focus()
      },
    })
    setHearing(() => halt)
  }
  const last = log.at(-1)
  const chips = last?.who === 'helper' ? last.chips : chipsFor(contextFor(getState()))

  return (
    <Layer
      title={t(open ? 'ask.title' : 'ask.title.any')}
      shape="side"
      className="ask-layer"
      tools={
        log.length > 0 && (
          <button className="link small" onClick={() => (clearChat(), setLog([]))}>
            {t('ask.clear')}
          </button>
        )
      }
    >
      <div className="ask">
        <div className="ask-log" role="log" aria-label={t('ask.log')} tabIndex={0}>
          {log.length === 0 && <p className="quiet">{t('ask.hello')}</p>}
          {log.map((x) =>
            x.who === 'you' ? (
              <div key={x.id} className="you" dir="auto">
                <span className="sr">{t('ask.you')}: </span>
                {x.text}
              </div>
            ) : (
              <Reply key={x.id} x={x} onDone={(total) => (thread = thread.map((y) => (y.id === x.id ? { ...y, done: t('ask.applied', { total }), changes: [] } : y)), setLog(thread))} />
            ),
          )}
          {busy && (
            <p className="quiet">
              {t('ask.thinking')}{' '}
              <button className="link" onClick={() => abort.current?.abort()}>
                {t('common.cancel')}
              </button>
            </p>
          )}
          <div ref={end} />
        </div>
        <div className="ask-in">
          <div className="chips">
            {chips.map((c) => (
              <button key={c[0]} className="chip" onClick={() => void send(p(c))} disabled={busy}>
                {p(c)}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send(text)
            }}
          >
            <input ref={input} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('ask.placeholder')} aria-label={t('ask.placeholder')} dir="auto" maxLength={600} enterKeyHint="send" />
            <button type="button" className={`icon-btn ${hearing ? 'hot' : ''}`} onClick={hearing ? hearing : talk} aria-label={t(hearing ? 'ask.talk.stop' : 'ask.talk')} disabled={!canListen} title={canListen ? undefined : t('ask.mic.none')}>
              <Icon name="mic" />
            </button>
            <button className="btn main" disabled={!text.trim() || busy}>
              {t('ask.send')}
            </button>
          </form>
          <p className="small quiet" aria-live="polite">
            {hearing ? `${t('ask.listening')}. ${t('ask.mic.note')}` : mic === 'check' ? t('ask.heard') : mic === 'denied' ? t('ask.mic.denied') : mic === 'nothing' || mic === 'failed' ? t('ask.mic.nothing') : canListen ? '' : t('ask.mic.none')}
          </p>
          {ai?.configured &&
            (consent.asking ? (
              <Consent kind="text" provider={ai.provider!} {...consent.props} />
            ) : (
              <label className="check small">
                <input
                  type="checkbox"
                  checked={live}
                  onChange={(e) => {
                    const on = e.target.checked
                    if (!on) return void (setLive(false), (useLive = false))
                    consent.ask(() => (setLive(true), (useLive = true)))
                  }}
                />
                {t('ask.live.on')} ({ai.provider})
              </label>
            ))}
        </div>
      </div>
    </Layer>
  )
}

type Live = { ok: true; text: string; provider: string; cards: Card[]; changes: Outcome['changes']; opens: Outcome['opens'] } | { ok: false; error: 'cancelled' | 'bad-output' | 'not-configured' | 'timeout' | 'busy' | 'refused' | 'bad-input' | 'offline' | 'provider' }
/** The model chooses what to look up. The app looks it up, does the sums, and refuses any figure it did not supply. */
async function askLive(q: string, lang: Lang, signal: AbortSignal): Promise<Live> {
  const start = getState().trip.revision
  const c = contextFor(getState())
  const names = c.trip.lines.map((l) => `${l.name[0]} (${l.productId ?? 'not in catalogue'})`).join(', ')
  const situation = `${c.mode === 'sample' ? 'This is a sample trip with made-up shops and prices. ' : ''}Basket: ${names || 'empty'}. ${c.open ? `Open slip: ${c.open.name[0]} (${c.open.productId ?? 'not in catalogue'}).` : ''} Shop: ${c.trip.store?.name[0] ?? 'none chosen'}.`
  const mine: Turn[] = [...turns.slice(-16), { role: 'user', text: q }]
  while (mine[0] && mine[0].role !== 'user') mine.shift()
  const facts: string[] = [q, situation, ...mine.flatMap((x) => (x.role === 'user' ? [x.text] : x.role === 'tool' ? x.results.map((r) => r.output) : []))]
  const got: { cards: Card[]; changes: Outcome['changes']; opens: Outcome['opens'] } = { cards: [], changes: [], opens: [] }
  for (let i = 0; i < 4; i++) {
    const r = await callAi('ask', { lang, situation, turns: mine }, { tripRevision: start, signal })
    if (!r.ok) return { ok: false, error: r.error }
    if (getState().trip.revision !== start) return { ok: false, error: 'bad-output' }
    mine.push({ role: 'assistant', raw: r.result.raw })
    if (!r.result.calls.length) {
      const text = r.result.text
      if (!text || !onlyKnownNumbers(text, facts)) return { ok: false, error: 'bad-output' }
      turns = mine
      return { ok: true, text, provider: r.provider, ...got }
    }
    const results = r.result.calls.slice(0, 6).map((k) => {
      const o = runTool(c, k.name, k.args)
      got.cards.push(...o.cards)
      got.changes.push(...o.changes)
      got.opens.push(...o.opens)
      const output = JSON.stringify(o.facts)
      facts.push(output)
      return { id: k.id, name: k.name, output }
    })
    mine.push({ role: 'tool', results })
  }
  return { ok: false, error: 'bad-output' }
}

const LABEL: Record<Screen, Parameters<ReturnType<typeof useT>['t']>[0]> = { slip: 'open.slip', 'show-shopkeeper': 'open.shopkeeper', scan: 'open.scanner', shops: 'open.shops', basket: 'open.basket', report: 'open.report', source: 'open.source', receipts: 'open.receipts' }
function follow(o: Outcome['opens'][number]) {
  const page = { shops: 'shops', basket: 'basket', receipts: 'receipts' } as const
  if (o.screen in page) return closeAll(page[o.screen as keyof typeof page]), go(page[o.screen as keyof typeof page])
  if (o.screen === 'slip' && o.draft) return openSlip(o.draft.productId, o.draft)
  const layer: Partial<Record<Screen, LayerName>> = { slip: 'slip', 'show-shopkeeper': 'show', scan: 'scan', report: 'report', source: 'source' }
  openLayer({ name: layer[o.screen]!, ...(o.lineId && o.lineId !== 'open-slip' ? { id: o.lineId } : {}) })
}

function Reply({ x, onDone }: { x: Message & { who: 'helper' }; onDone: (total: string) => void }) {
  const { t, p } = useT()
  const opens = x.opens.filter((o, i, all) => all.findIndex((y) => y.screen === o.screen) === i).slice(0, 3)
  const change = x.changes[0]
  return (
    <div className="helper">
      <span className="sr">{t('ask.helper')}: </span>
      <p><Words text={p(x.text)} step={42} /></p>
      {x.cards.slice(-2).map((c, i) => (
        <CardView key={i} c={c} />
      ))}
      {x.done ? <p className="down">{x.done}</p> : change && <Offer change={change.change} label={p(change.label)} onDone={onDone} />}
      <div className="row">
        {opens.map((o) => (
          <button key={o.screen} className="link" onClick={() => follow(o)}>
            {t(LABEL[o.screen])}
          </button>
        ))}
        <button className="link" onClick={() => speak(p(x.text))}>
          <Icon name="sound" size={18} /> {t('voice.listen')}
        </button>
      </div>
      {x.note && <p className="small quiet">{x.note}</p>}
      <p className="small quiet">{x.by === 'device' ? t('ask.by.device') : t('ask.by.live', { provider: x.by })}</p>
    </div>
  )
}
function Offer({ change, label, onDone }: { change: Change; label: string; onDone: (total: string) => void }) {
  const [p] = useState(() => preview(getState().trip, change))
  return <PreviewBox p={p} label={label} onDone={onDone} />
}

function CardView({ c }: { c: Card }) {
  const { t, p, lang } = useT()
  switch (c.type) {
    case 'compare':
      return (
        <div className="card">
          <p className="card-title">
            {p(c.line.name)}
            {comma(lang)}
            {quantityText(c.line.qty, lang)} {c.preview && <span className="previewtag">{t('slip.preview')}</span>}
          </p>
          <Figures line={c.line} result={c.result} reference={c.line.reference} />
          {c.line.reference && <Status kind={c.line.reference.status} />}
        </div>
      )
    case 'rate':
      return (
        <div className="card">
          <p className="card-title">{p(c.name)}</p>
          {c.snap ? (
            <>
              <p className="card-big num">
                {rs(c.snap.rate.paisa, lang)} <span className="small">{perText(c.snap.rate, lang)}</span>
              </p>
              {c.second && (
                <p className="small num">
                  {t('grade.second')}: {rs(c.second.rate.paisa, lang)}
                </p>
              )}
              <Status kind={c.snap.status} />
              {c.snap.status !== 'sample' && (
                <p className="small quiet">
                  {p(c.snap.title)}
                  {comma(lang)}
                  {dayText(c.snap.issueDate, lang)}
                </p>
              )}
            </>
          ) : (
            <Status kind="none">{t(c.blank ? 'prices.blank' : 'prices.norate')}</Status>
          )}
        </div>
      )
    case 'fit':
      return (
        <div className="card">
          <dl className="figs">
            <div className="fig">
              <dt>
                {t('suggest.now')}
                <span className="under">{quantityText(c.line.qty, lang)}</span>
              </dt>
              <dd>
                <Amount paisa={c.total} />
              </dd>
            </div>
            <div className="fig ruled">
              <dt>
            <span className="brass" />
                {t('suggest.then')}
                <span className="under">{quantityText({ kind: c.line.qty.kind, base: Math.min(c.fit.grams, c.line.qty.base) }, lang)}</span>
              </dt>
              <dd>
                <Amount paisa={Math.min(c.fit.total, c.total)} />
              </dd>
            </div>
          </dl>
        </div>
      )
    case 'budget':
      return c.view.set ? (
        <dl className="card pairs num">
          <dt>{t('budget.left')}</dt>
          <dd>{rs(c.view.remaining, lang)}</dd>
          <dt>{t('budget.basket')}</dt>
          <dd>{rs(c.view.basket, lang)}</dd>
          <dt>{t('budget.after')}</dt>
          <dd className={c.view.over ? 'up' : ''}>{rs(c.view.projectedRemaining, lang)}</dd>
        </dl>
      ) : null
    case 'stores':
      return (
        <ol className="card cards-stores">
          {c.rows.map(({ r, why }) => (
            <li key={r.store.id}>
              <b>{p(r.store.name)}</b>
              <span className="num">{r.complete ? rs(r.total, lang) : t('shops.partial', { priced: r.priced, of: r.offers.length })}</span>
              <span className="small quiet">
                {reasonText(why, t, (v) => rs(v, lang))}
                {r.distance !== null && ` (${distanceText(r.distance, t)}, ${t('shops.straight')})`}
              </span>
            </li>
          ))}
        </ol>
      )
    case 'dates': {
      const d = c.line.dates
      return d ? (
        <dl className="card pairs">
          <dt>{t('label.mfg')}</dt>
          <dd>{d.mfg && d.mfg.length > 7 ? dayText(d.mfg, lang) : (d.mfg ?? '—')}</dd>
          <dt>{t(`kind.${d.endKind ?? 'unknown'}`)}</dt>
          <dd>{d.end && d.end.length > 7 ? dayText(d.end, lang) : (d.end ?? '—')}</dd>
          <dt className="sr">{t('label.end')}</dt>
          <dd>{t(`date.${dateState(d.end)}`)}</dd>
        </dl>
      ) : null
    }
    case 'suggestions':
      return (
        <ul className="card cards-stores">
          {c.list.map((s) => {
            const x = suggestionText(s, t, p, lang)
            return (
              <li key={s.id}>
                <b>{x.title}</b>
                <span className="num">{rs(s.after, lang)}</span>
                <span className="small quiet">{x.why}</span>
              </li>
            )
          })}
        </ul>
      )
  }
}
export const forgetConsent = () => (setPrefs({ cloud: null }), (useLive = false))
