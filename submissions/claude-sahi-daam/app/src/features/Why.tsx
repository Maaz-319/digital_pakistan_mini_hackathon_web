import { DICT } from '../i18n/dict.ts'
import { useT, type Key } from '../i18n/index.ts'
import { Layer } from '../ui/Layer.tsx'

const ROWS: [Key, Key][] = [
  ['why.principle.label', 'why.principle'],
  ['why.problem.label', 'why.problem'],
  ['why.challenge.label', 'why.challenge'],
  ['why.benefits.label', 'why.benefits'],
]
/** The organizers' wording stays in English exactly as given. Our Urdu translation is labelled as ours. */
export function WhyLayer() {
  const { t, lang } = useT()
  const block = (l: 0 | 1) => (
    <section lang={l ? 'ur' : 'en'} dir={l ? 'rtl' : 'ltr'} className={l ? 'ur why-block' : 'why-block'}>
      <p className="small quiet">{DICT[l ? 'why.translated' : 'why.official'][l]}</p>
      <h3>{DICT['why.title'][l]}</h3>
      <dl>
        {ROWS.map(([a, b]) => (
          <div key={a}>
            <dt>{DICT[a][l]}</dt>
            <dd>{DICT[b][l]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
  return (
    <Layer reading title={t('mission.why')} shape="page">
      <div className="why">
        <p className="why-lead">{t('why.theme')}</p>
        <div className="why-two">
          {block(lang === 'ur' ? 1 : 0)}
          {block(lang === 'ur' ? 0 : 1)}
        </div>
        <hr className="brass" />
        <section>
          <h3>{t('why.changed')}</h3>
          <ul className="bul">
            {(['why.changed.1', 'why.changed.2', 'why.changed.3'] as const).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        </section>
        <p>{t('mission.voice')}</p>
        <p className="small quiet">{t('mission.ours')}</p>
      </div>
    </Layer>
  )
}
