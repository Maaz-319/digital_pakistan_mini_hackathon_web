import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { LinkButton, cx } from '../components/ui.tsx';
import { ARTICLES } from '../content/awareness.ts';
import { useI18n, type Lang } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';
import NotFound from './NotFound.tsx';

/** Staff use the English interface but can still read the Urdu articles, so this page has its own switch. */
function LangSwitch() {
  const { lang, setLang, forced } = useI18n();
  if (forced) return null;
  return (
    <div role="group" aria-label="Language / زبان" className="inline-flex rounded-xl border border-line-strong bg-surface p-1">
      {([['en', 'English'], ['ur', 'اردو']] as [Lang, string][]).map(([k, l]) => (
        <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)} className={cx('min-h-9 min-w-20 rounded-lg px-3 text-sm leading-none font-semibold', lang === k ? 'bg-emerald text-white' : 'text-muted hover:text-ink')}>{l}</button>
      ))}
    </div>
  );
}

export default function Awareness() {
  const { slug } = useParams();
  const { t, lang } = useI18n();
  const { user } = useSession();
  if (!slug)
    return (
      <div className="container-page">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl">{t('Awareness Centre')}</h1>
            <p className="mt-3 text-lg text-muted">{t('Short, practical guides for a cleaner and safer neighbourhood, in English and Urdu.')}</p>
          </div>
          <LangSwitch />
        </header>
        <ul className="mt-10 border-t border-line-strong">
          {ARTICLES.map((a) => (
            <li key={a.slug} className="border-b border-line-strong">
              <Link to={`/awareness/${a.slug}`} className="group flex items-center gap-5 py-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mint text-emerald"><CategoryIcon k={a.icon} size={22} /></span>
                <span className="flex-1"><span className="block text-lg font-semibold group-hover:text-emerald">{a[lang].title}</span><span className="text-muted">{a[lang].summary}</span></span>
                <ArrowRight size={20} className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-emerald rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );

  const i = ARTICLES.findIndex((a) => a.slug === slug);
  if (i < 0) return <NotFound />;
  const a = ARTICLES[i][lang];
  const next = ARTICLES[(i + 1) % ARTICLES.length];
  return (
    <article className="container-page max-w-3xl!">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link to="/awareness" className="link inline-flex items-center gap-2"><ArrowLeft size={17} className="rtl:rotate-180" aria-hidden />{t('All guides')}</Link>
        <LangSwitch />
      </div>
      <h1 className="text-3xl sm:text-[2.6rem]">{a.title}</h1>
      <p className="mt-4 text-xl text-muted">{a.summary}</p>
      <div className="mt-10 grid gap-9 text-[1.0625rem]">
        {a.sections.map((s) => (
          <section key={s.h}>
            <h2 className="mb-2.5 text-xl">{s.h}</h2>
            {s.p && <p className="text-ink/85">{s.p}</p>}
            {s.list && <ul className="grid gap-2.5">{s.list.map((x) => <li key={x} className="flex gap-3 text-ink/85"><span className="mt-[0.68em] size-1.5 shrink-0 rounded-full bg-gold" aria-hidden />{x}</li>)}</ul>}
          </section>
        ))}
      </div>
      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-6">
        <Link to={`/awareness/${next.slug}`} className="link">{t('Next guide')}: {next[lang].title}</Link>
        {user?.role !== 'OFFICER' && user?.role !== 'ADMIN' && <LinkButton to="/report">{t('Report an Issue')}</LinkButton>}
      </div>
    </article>
  );
}
