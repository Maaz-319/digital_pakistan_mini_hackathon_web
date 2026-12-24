import { Words } from '../ui/Words.tsx'
import { m } from 'motion/react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { glowOf, Produce } from '../art/Produce.tsx'
import { rateStatus } from '../core/compare.ts'
import { dayText } from '../core/dates.ts'
import { perText, rs } from '../core/money.ts'
import type { Category, Line, Product } from '../core/types.ts'
import { PRODUCTS, product, searchProducts } from '../data/catalog.ts'
import { findRow, isBlank, noticeOf } from '../data/rates.ts'
import { useT } from '../i18n/index.ts'
import { addToBasket, defaultGradeFor, removeLine, undoRemove, useApp } from '../store/app.ts'
import { go, openLayer } from '../store/nav.ts'
import { Icon, Status, toast } from '../ui/parts.tsx'
import { editLine, openSlip } from './model.ts'

const CATS: { id: Category; art: { src: string; w: number; h: number; cls: string }[] }[] = [
  { id: 'grocery', art: [{ src: 'flour', w: 520, h: 370, cls: 'a' }, { src: 'milk', w: 299, h: 551, cls: 'b' }] },
  { id: 'vegetable', art: [{ src: 'onion', w: 520, h: 585, cls: 'a' }, { src: 'tomato', w: 520, h: 404, cls: 'b' }] },
  { id: 'fruit', art: [{ src: 'banana', w: 520, h: 336, cls: 'a' }, { src: 'apple', w: 520, h: 512, cls: 'b' }] },
]

const LARGE = new Set(['tomato', 'onion', 'apple', 'banana'])

export function Prices({ onShelf }: { onShelf: (c: Category) => void }) {
  const { t, lang } = useT()
  const [cat, setCat] = useState<Category>('vegetable')
  const [q, setQ] = useState('')
  const query = useDeferredValue(q.trim())
  // The light behind the glass takes the colour of the shelf.
  useEffect(() => onShelf(cat), [cat, onShelf])
  const book = useApp((s) => s.book)
  const lines = useApp((s) => s.trip.lines)
  const list = useMemo(() => (query ? searchProducts(query) : PRODUCTS.filter((x) => x.cat === cat)), [query, cat])
  // Items with a listed rate come first, so an empty row never leads the page.
  const rows = useMemo(() => (query ? list : [...list].sort((a, b) => Number(!!findRow(book, b.id)) - Number(!!findRow(book, a.id)))), [list, book, query])
  const notice = !query && rows.length ? noticeOf(book, findRow(book, rows[0]!.id)?.noticeId ?? '') : undefined

  return (
    <div className="prices">
      <div className="prices-top">
        <h1><Words text={t('prices.title')} /></h1>
        <div className="search">
          <Icon name="search" size={26} />
          <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('prices.hint')} aria-label={t('prices.search')} enterKeyHint="search" />
        </div>
      </div>
      <fieldset className="shelf">
        <legend className="sr">{t('cat.pick')}</legend>
        {CATS.map((c) => (
          <label key={c.id} className={`shelf-cat glass ${c.id}`} data-lit="tilt">
            <input
              type="radio"
              name="category"
              checked={!query && cat === c.id}
              onChange={() => {
                setQ('')
                setCat(c.id)
              }}
            />
            <span className="shelf-art" aria-hidden="true">
              {c.art.map((a) => (
                <img key={a.src} src={`/img/${a.src}.webp`} srcSet={`/img/${a.src}-280.webp 280w, /img/${a.src}.webp ${a.w}w${LARGE.has(a.src) ? `, /img/${a.src}-860.webp 860w` : ''}`} sizes="(max-width: 820px) 110px, 270px" width={a.w} height={a.h} alt="" className={a.cls} />
              ))}
            </span>
            <span className="shelf-name">{t(`cat.${c.id}`)}</span>
            {!query && cat === c.id && <m.span layoutId="shelf" className="shelf-mark" transition={{ type: 'spring', stiffness: 380, damping: 28, mass: 0.9 }} />}
          </label>
        ))}
      </fieldset>

      <div className="rows-wrap">
        <section aria-labelledby="rows-title">
          <div className="rows-head">
            <h2 id="rows-title">{query ? t('prices.results', { count: rows.length, query }) : t('prices.rows', { category: t(`cat.${cat}`) })}</h2>
            {notice && (
              <div className="rows-src">
                <Status kind={rateStatus(notice)}>{notice.origin === 'sample' ? undefined : rateStatus(notice) === 'current' ? undefined : t('status.dated.on', { date: dayText(notice.issueDate, lang) })}</Status>
                <button className="link" onClick={() => openLayer({ name: 'source' })}>
                  {t('open.source')}
                </button>
              </div>
            )}
          </div>
          {rows.length > 0 ? (
            <ul className="rows" key={query ? 'found' : cat}>
              {rows.map((x, i) => (
                <Row key={x.id} x={x} i={i} inBasket={lines.find((l) => l.productId === x.id)?.id} />
              ))}
            </ul>
          ) : (
            <p className="empty">{t('prices.none', { query })}</p>
          )}
          <button className="btn line manual" onClick={() => openSlip(null, { customName: query, kind: 'mass', unit: 'kg', qtyText: '1' })}>
            {query ? t('prices.manual', { query }) : t('prices.manual.any')}
          </button>
        </section>
        <aside className="planlist" aria-labelledby="plan-title">
          <h2 id="plan-title">{t('prices.plan')}</h2>
          {lines.length ? (
            <>
              <ul>
                {lines.map((l) => (
                  <InBasket key={l.id} l={l} />
                ))}
              </ul>
              <button className="btn main wide" onClick={() => go('basket')}>
                {t('prices.plan.open')}
              </button>
              <button className="btn line wide" onClick={() => go('shops')}>
                {t('prices.plan.compare')}
              </button>
            </>
          ) : (
            <p className="quiet">{t('prices.plan.empty')}</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function useTakeOut() {
  const { t } = useT()
  return (id: string, item: string) => {
    removeLine(id)
    toast(t('basket.removed', { item }), { label: t('common.undo'), run: undoRemove })
  }
}

function InBasket({ l }: { l: Line }) {
  const { t, p } = useT()
  const takeOut = useTakeOut()
  const name = p(l.productId ? product(l.productId)!.name : l.name)
  return (
    <li>
      <Produce id={l.productId} size={38} />
      <button className="link" onClick={() => editLine(l)}>
        {name}
      </button>
      <button className="icon-btn" onClick={() => takeOut(l.id, name)} aria-label={t('prices.plan.remove', { item: name })}>
        <Icon name="close" size={20} />
      </button>
    </li>
  )
}

function Row({ x, i, inBasket }: { x: Product; i: number; inBasket?: string }) {
  const planned = !!inBasket
  const takeOut = useTakeOut()
  const { t, p, lang } = useT()
  const book = useApp((s) => s.book)
  const rows = x.variants.map((v) => findRow(book, x.id, v.id)).filter((r) => r !== null)
  const row = findRow(book, x.id, x.variants[0]!.id) ?? rows[0]
  const low = rows.length > 1 ? rows.reduce((a, b) => (b.rate.paisa < a.rate.paisa ? b : a)) : null
  const status = row && rateStatus(noticeOf(book, row.noticeId)!)
  const blank = !row && isBlank(book, x.id)
  const item = () => ({ productId: x.id, variantId: row?.variantId ?? x.variants[0]!.id, grade: defaultGradeFor(x.id, row?.variantId ?? x.variants[0]!.id), qty: { kind: x.kind, base: x.common.includes(750) ? 750 : x.common[0]! }, unit: x.unit })
  return (
    <li className={`prow ${planned ? 'planned' : ''}`} style={{ '--i': Math.min(i, 11), '--glow': glowOf(x.id) } as React.CSSProperties}>
      <button className="prow-open" onClick={() => openSlip(x.id, row ? { variantId: row.variantId } : {})}>
        <span className="prow-art">
          <Produce id={x.id} size={92} />
        </span>
        <span className="prow-name">
          {p(x.name)}
          <span lang={lang === 'ur' ? 'en' : 'ur'} className={lang === 'ur' ? 'alt en' : 'alt ur'}>
            {x.name[lang === 'ur' ? 0 : 1]}
          </span>
        </span>
        <span className="prow-more small quiet">{rows.length > 1 && t('prices.varieties', { count: rows.length })}</span>
        <span className="prow-rate num">
          {row ? (
            <>
              {low && low.rate.paisa < row.rate.paisa && <span className="small quiet from">{t('prices.from')} </span>}
              <b>{rs((low ?? row).rate.paisa, lang)}</b>
              <span className="small quiet"> {perText(row.rate, lang)}</span>
            </>
          ) : (
            <span className="small quiet">{t(blank ? 'prices.blank' : 'prices.norate')}</span>
          )}
          {status === 'sample' && <span className="sr">{t('common.sample')}</span>}
        </span>
      </button>
      <button className="icon-btn mark" aria-pressed={planned} onClick={() => {
          if (inBasket) return takeOut(inBasket, p(x.name))
          addToBasket(item())
          toast(t('prices.plan.added', { item: p(x.name) }), { label: t('prices.plan.open'), run: () => go('basket') })
        }} aria-label={t(planned ? 'prices.plan.remove' : 'prices.plan.add', { item: p(x.name) })}>
        <Icon name={planned ? 'check' : 'plus'} size={22} />
      </button>
    </li>
  )
}
