// Everything under the first screen: the weighing scale, a tour of one trip, the reason for it, and the first setup.
import { Words } from '../ui/Words.tsx'
import { useMemo, useState, type ReactNode } from 'react'
import { Jar } from '../art/Jar.tsx'
import { Produce } from '../art/Produce.tsx'
import { Scale, Tag, tiltFor } from '../art/Scale.tsx'
import { compare, rateStatus, snapshot } from '../core/compare.ts'
import { dayText } from '../core/dates.ts'
import { amount, quantityText, rateFor, rs, type Quote } from '../core/money.ts'
import type { Line } from '../core/types.ts'
import { itemName } from '../data/catalog.ts'
import { bookFor } from '../data/rates.ts'
import { SAMPLE_RATES, sampleNotice } from '../data/sample.ts'
import { comma, useT, type Key } from '../i18n/index.ts'
import { budgetNow, startSample, useApp } from '../store/app.ts'
import { go, openLayer } from '../store/nav.ts'
import { Icon, Status } from '../ui/parts.tsx'
import { BudgetForm } from './Budget.tsx'
import { Figures } from './SlipFigures.tsx'

export function OpeningMore() {
  const { t, lang } = useT()
  const budget = useApp(budgetNow)
  const [later, setLater] = useState(false)
  return (
    <>
      <Mission />
      <Tour />
      <section className="principle">
        <div className="principle-in glass" data-lit="">
          <div>
            <h2><Words text={t('mission.problem')} /></h2>
            <button className="btn line" onClick={() => openLayer({ name: 'why' })}>
              {t('mission.why')}
            </button>
          </div>
          <dl>
            <div>
              <dt>{t('why.principle.label')}</dt>
              <dd><Words text={t('why.principle')} step={70} /></dd>
            </div>
            <div>
              <dt>{t('why.challenge.label')}</dt>
              <dd><Words text={t('why.challenge')} step={55} wait={500} /></dd>
            </div>
          </dl>
          <figure className="ourwords">
            <p><Words text={t('mission.voice')} step={38} /></p>
            <figcaption className="small quiet">{t('mission.ours')}</figcaption>
          </figure>
        </div>
      </section>

      <section className="begin">
        <div className="begin-in">
          <div className="glass begin-money">
            <h2><Words text={t('mission.budget')} /></h2>
            {budget !== null && !later ? (
              <p className="row">
                <b className="num begin-sum">{rs(budget, lang)}</b>
                <button className="link" onClick={() => openLayer({ name: 'budget' })}>
                  {t('common.change')}
                </button>
              </p>
            ) : later ? (
              <p className="row">
                <span className="quiet">{t('budget.none')}</span>
                <button className="link" onClick={() => setLater(false)}>
                  {t('budget.add')}
                </button>
              </p>
            ) : (
              <BudgetForm onDone={() => go('prices')} later={() => (setLater(true), go('prices'))} />
            )}
          </div>
          <div className="glass begin-lists">
            <h2><Words text={t('mission.lists')} /></h2>
            <ul className="held">
              {bookFor('real').notices.map((n) => (
                <li key={n.id}>
                  <span>{n.title[lang === 'ur' ? 1 : 0]}</span>
                  <span className="small quiet">{dayText(n.issueDate, lang)}</span>
                  <Status kind={rateStatus(n)} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}

function Mission() {
  const { t, lang } = useT()
  const [grams, setGrams] = useState(750)
  // This example lives only here. It is never written to a trip.
  const reference = useMemo(() => snapshot(SAMPLE_RATES[0]!, sampleNotice()), [])
  const quote: Quote = { basis: 'rate', rate: rateFor(16_000, 'kg') }
  const line: Line = { id: 'example', productId: 'tomato', variantId: 'tomato-1', grade: 'first', name: itemName('tomato', null), qty: { kind: 'mass', base: grams }, unit: 'g', quote, reference, source: 'manual', addedAt: 0 }
  const result = compare({ qty: line.qty, quote, reference })
  const size = 58 + (grams / 2000) * 54
  return (
    <section className="mission">
      <div className="mission-left">
        <h2 tabIndex={-1} className={lang === 'ur' ? 'nasta' : ''}>
          <Words text={t('mission.question')} step={120} />
        </h2>
        <div className="mission-stage">
          <Scale
            tilt={tiltFor(result.shop, result.ref)}
            left={
              <g className="drop">
                <image href="/img/tomato.webp" x={-size * 0.62} y={-size * 0.95} width={size * 1.24} height={size} />
              </g>
            }
            right={<Tag text={amount(result.ref ?? 0)} tone="list" />}
          />
        </div>
        <label className="weigh glass">
          <span className="legend">{t('mission.weight')}</span>
          <output className="num">{quantityText(line.qty, lang)}</output>
          <input type="range" min={100} max={2000} step={50} value={grams} onChange={(e) => setGrams(Number(e.target.value))} aria-valuetext={quantityText(line.qty, lang).replace(/[\u2066-\u2069]/g, '')} data-testid="example-weight" style={{ '--at': `${((grams - 100) / 1900) * 100}%` } as React.CSSProperties} />
        </label>
      </div>
      <div className="mission-slip paper">
        <div className="sheetface ruled">
          <p className="small">
            <Status kind="sample">{t('mission.example')}</Status>
          </p>
          <p className="card-title">
            {line.name[lang === 'ur' ? 1 : 0]}
            {comma(lang)}
            {quantityText(line.qty, lang)}
          </p>
          <Figures line={line} result={result} reference={reference} />
          <div className="row">
            <button className="btn main" onClick={() => go('prices')}>
              {t('mission.start')}
            </button>
            <button className="btn line" onClick={() => void startSample().then(() => go('shops'))}>
              {t('mission.sample')}
            </button>
          </div>
          <p className="small quiet">{t('mission.sample.note')}</p>
        </div>
      </div>
    </section>
  )
}

const FRUIT = ['tomato', 'kinnow', 'brinjal', 'capsicum', 'banana', 'onion', 'grapes', 'carrot', 'apple', 'okra']
/** The real parts of the app, each with its own picture. Every panel opens the thing it shows. */
function Tour() {
  const { t } = useT()
  const pane = (id: string, open: () => void, art: ReactNode, text = true) => (
    <button className={`pane glass ${id}`} data-lit="tilt" onClick={open}>
      <span className="pane-art" aria-hidden="true">
        {art}
      </span>
      <span className="pane-text">
        <b>{t(`tour.${id}` as Key)}</b>
        {text && <span>{t(`tour.${id}.text` as Key)}</span>}
      </span>
    </button>
  )
  return (
    <section className="tour" aria-labelledby="tour-title">
      <h2 id="tour-title"><Words text={t('tour.title')} /></h2>
      <div className="panes">
        {pane(
          'prices',
          () => go('prices'),
          <span className="fruitbowl">
            {FRUIT.map((x, i) => (
              <i key={x} style={{ '--i': i } as React.CSSProperties}>
                <Produce id={x} size={92} />
              </i>
            ))}
          </span>,
        )}
        {pane(
          'scan',
          () => openLayer({ name: 'scan' }),
          <span className="finder">
            <img src="/img/tomato.webp" srcSet="/img/tomato-280.webp 280w, /img/tomato.webp 520w, /img/tomato-860.webp 860w" sizes="340px" width="520" height="404" alt="" loading="lazy" />
            <em />
          </span>,
        )}
        {pane('budget', () => go('basket'), <Jar paid={0.52} basket={0.24} over={false} />)}
        {pane('shops', () => go('shops'), <MiniMap />)}
        {pane(
          'ask',
          () => openLayer({ name: 'ask' }),
          <span className="talk">
            <q>{t('tour.ask.q')}</q>
            <q>{t('tour.ask.a')}</q>
            <span className="talk-orb">
              <Icon name="spark" size={30} />
            </span>
          </span>,
          false,
        )}
        {pane(
          'report',
          () => go('receipts'),
          <span className="papers">
            <i />
            <i />
            <i>
              <b>120</b>
              <b>90</b>
              <b>+30</b>
            </i>
          </span>,
        )}
      </div>
    </section>
  )
}
const MiniMap = () => (
  <svg className="minimap" viewBox="0 0 560 300" preserveAspectRatio="xMidYMid slice">
    <path d="M-10 40C90 70 150 10 280 26s190 34 300 4v-60H-10Z" fill="#2ea7b8" opacity="0.6" />
    <g stroke="#fff" strokeOpacity="0.2" strokeWidth="13" fill="none" strokeLinecap="round">
      <path d="M-10 210C140 220 380 200 570 214M-10 110C120 116 380 100 570 118M150 50C160 140 144 200 168 320M390 40c-6 100 10 180 0 280" />
    </g>
    <path className="route" d="M92 246C150 214 160 160 230 158s88 4 158-22 40-58 74-62" pathLength="1" />
    {[[92, 246, 'me'], [246, 158, ''], [462, 74, 'best']].map(([x, y, k]) => (
      <g key={String(x)} transform={`translate(${x} ${y})`} className={`mini-pin ${k}`}>
        <circle r="26" className="ring" />
        <circle r="13" />
      </g>
    ))}
  </svg>
)
