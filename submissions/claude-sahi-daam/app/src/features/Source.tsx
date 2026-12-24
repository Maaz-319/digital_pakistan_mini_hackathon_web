import { useState } from 'react'
import { checkNotices } from '../ai/client.ts'
import { rateStatus } from '../core/compare.ts'
import { dayText } from '../core/dates.ts'
import { perText, rs } from '../core/money.ts'
import { readRates } from '../core/rates-import.ts'
import type { Notice } from '../core/types.ts'
import { useT } from '../i18n/index.ts'
import { applyImported, useApp } from '../store/app.ts'
import { Layer } from '../ui/Layer.tsx'
import { External, Status, tell } from '../ui/parts.tsx'

const PAGE_KEY: Record<string, 'vegetables' | 'fruit' | 'commodities'> = { 'vegetables-rate-list': 'vegetables', 'fruits-rate-list': 'fruit', 'commodities-rate-list': 'commodities' }

export function SourceLayer({ id }: { id?: string }) {
  const { t, lang } = useT()
  const book = useApp((s) => s.book)
  const imported = useApp((s) => s.imported)
  const row = book.rates.find((r) => r.id === id)
  const notice = row && book.notices.find((n) => n.id === row.noticeId)
  const [message, setMessage] = useState('')
  const choose = async (f: File | undefined) => {
    if (!f) return
    const r = f.size > 2_000_000 ? ({ ok: false, errors: ['The file is larger than 2 MB.'] } as const) : readRates(await f.text(), { reviewed: false })
    const done = r.ok ? await applyImported(r.lists.map((l) => ({ id: l.notice.id, ...l }))) : false
    const text = r.ok && done ? t('source.import.ok', { count: r.count }) : t('source.import.bad', { reason: r.ok ? t('storage.failed') : r.errors.join(' ') })
    setMessage(text)
    tell(text)
  }
  return (
    <Layer title={t('source.title')} shape="narrow">
      <div className="stack source">
        {row && notice ? (
          <>
            <p className="source-rate num">
              {rs(row.rate.paisa, lang)} <span>{perText(row.rate, lang)}</span>
            </p>
            <dl className="facts">
              <dt>{t('source.printed')}</dt>
              <dd lang="ur" dir="rtl" className="ur">
                {row.printed}
              </dd>
              {row.grade && (
                <>
                  <dt>{t('source.grade')}</dt>
                  <dd>{t(`grade.${row.grade}`)}</dd>
                </>
              )}
            </dl>
            <NoticeCard n={notice} open />
          </>
        ) : (
          book.notices.map((n) => <NoticeCard key={n.id} n={n} />)
        )}
        {(!notice || notice.origin !== 'sample') && (
          <details>
            <summary className="link">{t('source.import')}</summary>
            <div className="stack">
              <p className="small quiet">{t('source.import.note')}</p>
              <input type="file" accept=".csv,.json,text/csv,application/json" aria-label={t('source.import')} onChange={(e) => void choose(e.target.files?.[0])} />
              {message && <p>{message}</p>}
              {imported.length > 0 && (
                <button className="link warn" onClick={() => void applyImported([])}>
                  {t('source.import.remove')}
                </button>
              )}
            </div>
          </details>
        )}
      </div>
    </Layer>
  )
}

export function NoticeCard({ n, open = false }: { n: Notice; open?: boolean }) {
  const { t, p, lang } = useT()
  const [state, setState] = useState<{ kind: 'idle' | 'busy' } | { kind: 'done'; text: string; url?: string }>({ kind: 'idle' })
  const date = dayText(n.issueDate, lang)
  const look = async () => {
    setState({ kind: 'busy' })
    const r = await checkNotices()
    const key = PAGE_KEY[n.pageUrl.split('/').at(-1) ?? '']
    const newest = r?.pages.find((x) => x.key === key)?.newest
    const text = !newest ? t('source.unreachable', { date }) : newest.date > n.issueDate ? t('source.newer', { date: dayText(newest.date, lang) }) : t('source.latest', { date })
    setState({ kind: 'done', text, url: newest && newest.date > n.issueDate ? newest.url : undefined })
    tell(text)
  }
  return (
    <section className="notice stack">
      <div>
        <h3>{p(n.title)}</h3>
        <Status kind={rateStatus(n)} />
      </div>
      {n.origin === 'sample' ? (
        <p>{t('source.fictional')}</p>
      ) : (
        <>
          <dl className="facts">
            <dt>{t('source.issued')}</dt>
            <dd>{date}</dd>
            <dt>{t('source.authority')}</dt>
            <dd>{p(n.authority)}</dd>
            <dt>{t('source.fetched')}</dt>
            <dd>{dayText(n.retrievedAt, lang)}</dd>
          </dl>
          <p className="small quiet">
            {n.verification === 'row-checked' && `${t('source.checked')} `}
            {t(n.cadence === 'daily' ? 'source.daily' : 'source.standing')}
          </p>
          <div className="row">
            <External href={n.sourceUrl}>{t('source.original')}</External>
            <External href={n.pageUrl}>{t('source.page')}</External>
          </div>
          {n.origin === 'official' && (
            <div className="stack tight">
              <button className="btn line" onClick={() => void look()} disabled={state.kind === 'busy'}>
                {t(state.kind === 'busy' ? 'source.checking' : 'source.refresh')}
              </button>
              {state.kind === 'done' && <p>{state.text}</p>}
              {state.kind === 'done' && state.url && <External href={state.url}>{t('source.original')}</External>}
            </div>
          )}
          {n.copy && (
            <details open={open}>
              <summary className="link">{t('source.copy')}</summary>
              <img src={n.copy} alt={p(n.title)} loading="lazy" className="notice-copy" width="904" height="1600" />
            </details>
          )}
        </>
      )}
    </section>
  )
}
