// The respectful bilingual slip. It never shows the budget, the shop's name, a location or complaint controls.
import { useState } from 'react'
import { compareLine } from '../core/compare.ts'
import { dayText } from '../core/dates.ts'
import { editablePaisa, parsePaisa, perText, quantityText, rs } from '../core/money.ts'
import { DICT } from '../i18n/dict.ts'
import { useT, type Key } from '../i18n/index.ts'
import { changeLine, getState, setDraft, useApp } from '../store/app.ts'
import { closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Field, Icon, toast } from '../ui/parts.tsx'
import { speak } from '../voice/speech.ts'
import { readDraft } from './model.ts'

export function ShowLayer({ id }: { id?: string }) {
  const { t, lang } = useT()
  const line = useApp((s) => (id ? s.trip.lines.find((l) => l.id === id) : undefined))
  const draft = useApp((s) => s.trip.draft)
  const l = line ?? (draft ? readDraft(draft).line : null)
  const [agree, setAgree] = useState(false)
  const [text, setText] = useState('')
  if (!l || !l.quote) {
    return (
      <Layer title={t('show.title')} shape="narrow">
        <p>{t('show.empty')}</p>
      </Layer>
    )
  }
  const c = compareLine(l)
  const ref = l.reference
  const p = parsePaisa(text)
  const save = () => {
    if (!p.ok) return
    if (line) {
      const rate = line.quote!.basis === 'rate' ? line.quote!.rate : null
      changeLine({ kind: 'quote', lineId: line.id, quote: rate ? { basis: 'rate', rate: { ...rate, paisa: p.value } } : { basis: 'whole', paisa: p.value } })
    } else if (draft) setDraft({ ...draft, quoteText: editablePaisa(p.value) })
    toast(t('slip.saved', { total: rs(getState().trip.lines.reduce((s, x) => s + (compareLine(x).shop ?? 0), 0), lang) }))
    closeLayer()
  }
  const both = (k: Key) => (
    <>
      <span lang="en" dir="ltr">
        {DICT[k][0]}
      </span>
      <span lang="ur" dir="rtl" className="ur">
        {DICT[k][1]}
      </span>
    </>
  )
  const money = (v: number | null) => <bdi className="num">{v === null ? '—' : rs(v, 'en')}</bdi>
  return (
    <Layer title={t('show.title')} shape="full" className="show-layer">
      <div className="show">
        {ref?.status === 'sample' && <p className="note sample">{both('common.sample')}</p>}
        <div className="show-ask">
          <p className="en" lang="en" dir="ltr">
            {DICT['show.ask'][0]}
          </p>
          <p className="nasta" lang="ur" dir="rtl">
            {DICT['show.ask'][1]}
          </p>
        </div>
        <div className="show-item">
          <span lang="en" dir="ltr">
            {l.name[0]}, <bdi>{quantityText(l.qty, 'en')}</bdi>
          </span>
          <span lang="ur" dir="rtl" className="ur">
            {l.name[1]}، <bdi>{quantityText(l.qty, 'ur')}</bdi>
          </span>
        </div>
        <div className="show-rows" dir="ltr">
          <div className="show-row">
            <div className="lab">{both('show.yours')}</div>
            <div className="val">{money(c.shop)}</div>
            <div className="per">{l.quote.basis === 'rate' && `${rs(l.quote.rate.paisa, 'en')} ${perText(l.quote.rate, 'en')}`}</div>
          </div>
          <hr className="brass" />
          <div className="show-row">
            <div className="lab">{both(ref?.status === 'sample' ? 'slip.list.sample' : 'slip.list')}</div>
            <div className="val">{money(c.ref)}</div>
            <div className="per">{ref && `${rs(ref.rate.paisa, 'en')} ${perText(ref.rate, 'en')}`}</div>
          </div>
        </div>
        {ref && ref.status !== 'sample' && (
          <p className="show-src">
            <span lang="en" dir="ltr">
              {ref.title[0]}, Lahore, {dayText(ref.issueDate, 'en')}
            </span>
            <span lang="ur" dir="rtl" className="ur">
              {ref.title[1]}، لاہور، {dayText(ref.issueDate, 'ur')}
            </span>
          </p>
        )}
        {agree ? (
          <form
            className="row show-agree"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <Field label={`${t('show.agreed.label')}${l.quote.basis === 'rate' ? ` (${perText(l.quote.rate, lang)})` : ''}`} error={text && !p.ok ? t(`error.${p.error}`) : null}>
              {(a) => <input {...a} className="input big" inputMode="decimal" autoFocus dir="ltr" value={text} onChange={(e) => setText(e.target.value)} />}
            </Field>
            <button className="btn main" disabled={!p.ok}>
              {t('show.agreed.save')}
            </button>
          </form>
        ) : (
          <div className="row show-acts">
            <button className="btn main" onClick={() => setAgree(true)}>
              {t('show.agreed')}
            </button>
            <button className="btn line" onClick={() => speak(DICT['show.ask'][lang === 'ur' ? 1 : 0])}>
              <Icon name="sound" size={20} /> {t('voice.listen')}
            </button>
            <button className="link" onClick={closeLayer}>
              {t('show.skip')}
            </button>
          </div>
        )}
      </div>
    </Layer>
  )
}
