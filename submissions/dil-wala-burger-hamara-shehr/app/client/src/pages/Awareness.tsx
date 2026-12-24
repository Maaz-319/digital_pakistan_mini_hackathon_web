import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { Bento, LinkButton, PageHead, Tile, cx, type Tone } from '../components/ui.tsx';
import { ARTICLES } from '../content/awareness.ts';
import { useI18n, type Lang } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';
import NotFound from './NotFound.tsx';

/** Staff use the English interface but can still read the Urdu articles, so this page has its own switch. */
function LangSwitch() {
  const { lang, setLang, forced } = useI18n();
  if (forced) return null;
  return (
    <div role="group" aria-label="Language / زبان" className="inline-flex gap-1 rounded-[14px] bg-raised p-1 neu-in-sm">
      {([['en', 'English'], ['ur', 'اردو']] as [Lang, string][]).map(([k, l]) => (
        <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)} className={cx('min-h-9 min-w-20 rounded-[10px] px-3 text-[0.8125rem] leading-none font-semibold transition-colors', lang === k ? 'bg-mark text-on-mark neu-sm' : 'text-muted hover:text-fg')}>{l}</button>
      ))}
    </div>
  );
}

const SHAPE: [string, Tone][] = [['12 12 6', 'pine'], ['12 6 3', 'plain'], ['12 6 3', 'plain'], ['12 6 3', 'plain'], ['12 6 3', 'corn'], ['12 6 6', 'deep'], ['12 6 6', 'plain'], ['12', 'plain']];

export default function Awareness() {
  const { slug } = useParams();
  const { t, lang } = useI18n();
  const { user } = useSession();
  if (!slug)
    return (
      <div className={user ? '' : 'container-page'}>
        <PageHead title={t('Awareness Centre')} action={<LangSwitch />}>{t('Short, practical guides for a cleaner and safer neighbourhood, in English and Urdu.')}</PageHead>
        <Bento>
          {ARTICLES.map((a, i) => {
            const [at, tone] = SHAPE[i % SHAPE.length];
            const big = i === 0;
            return (
              <Tile key={a.slug} at={at} tone={tone} to={`/awareness/${a.slug}`} rows={big ? 2 : undefined} className={cx('group justify-between gap-6', big ? 'pin-corner min-h-56 sm:p-6!' : 'min-h-36')}>
                <span className="flex items-start justify-between"><CategoryIcon k={a.icon} size={big ? 34 : 24} /><ArrowUpRight size={17} className={cx('transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100', 'shrink-0')} aria-hidden /></span>
                <span><span className={cx('block', big ? 'headline' : 'feature')}>{a[lang].title}</span><span className={cx('mt-1.5 block max-w-md text-[0.8125rem] text-muted', big && 'text-sm!')}>{a[lang].summary}</span></span>
              </Tile>
            );
          })}
        </Bento>
      </div>
    );

  const i = ARTICLES.findIndex((a) => a.slug === slug);
  if (i < 0) return <NotFound />;
  const a = ARTICLES[i][lang];
  return (
    <article className={user ? '' : 'container-page'}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <Link to="/awareness" className="link inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t('All guides')}</Link>
        <LangSwitch />
      </div>
      <div className="tile on-pine pin-corner bg-pine! gap-5 p-5 sm:p-7">
        <CategoryIcon k={ARTICLES[i].icon} size={32} />
        <div><h1 className="headline max-w-3xl">{a.title}</h1><p className="mt-2 max-w-2xl text-base text-muted">{a.summary}</p></div>
      </div>
      <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="tile divide-y divide-line px-4 sm:px-7">
          {a.sections.map((s, n) => (
            <section key={s.h} className="grid gap-x-4 gap-y-3 py-6 sm:grid-cols-[2.5rem_1fr]">
              <span className="tabular grid size-8 place-items-center rounded-[14px] bg-pine text-sm font-bold text-cornsilk max-sm:hidden" aria-hidden>{n + 1}</span>
              <div className="max-w-[62ch]"><h2 className="feature mb-4">{s.h}</h2>
              {s.p && <p className="text-fg/90">{s.p}</p>}
              {s.list && <ul className="border-b border-line">{s.list.map((x) => <li key={x} className="border-t border-line py-2 text-fg/90">{x}</li>)}</ul>}</div>
            </section>
          ))}
        </div>
        <aside className="grid gap-5 lg:sticky lg:top-20">
          {user?.role !== 'OFFICER' && user?.role !== 'ADMIN' && <div className="tile gap-4 p-4 sm:p-5"><p className="feature">{t('Seen a problem?')}</p><LinkButton to="/report">{t('Report an Issue')}</LinkButton></div>}
          <nav aria-label={t('More guides')} className="tile overflow-hidden">
            <h2 className="px-4 py-3 text-[0.9375rem] sm:px-5">{t('More guides')}</h2>
            {[1, 2, 3].map((n) => ARTICLES[(i + n) % ARTICLES.length]).map((x) => <Link key={x.slug} to={`/awareness/${x.slug}`} className="flex items-center gap-3 border-t border-line px-4 py-3 text-sm leading-snug font-medium transition-colors hover:bg-hover sm:px-5"><CategoryIcon k={x.icon} size={18} className="shrink-0" />{x[lang].title}</Link>)}
          </nav>
        </aside>
      </div>
    </article>
  );
}
