import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ur } from './ur.ts';

export type Lang = 'en' | 'ur';
type Vars = Record<string, string | number>;
interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Staff workspaces are English only, so they switch the effective language off. */
  forceEnglish: (on: boolean) => void;
  forced: boolean;
  t: (en: string, vars?: Vars) => string;
}
const C = createContext<Ctx>(null!);
export const useI18n = () => useContext(C);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Lang>(() => (localStorage.getItem('hs-lang') === 'ur' ? 'ur' : 'en'));
  const [forced, forceEnglish] = useState(false);
  const lang: Lang = forced ? 'en' : stored;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem('hs-lang', l);
    setStored(l);
  }, []);
  const t = useCallback(
    (en: string, vars?: Vars) => {
      const s = lang === 'ur' ? (ur[en] ?? en) : en;
      return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang, forceEnglish, forced, t }), [lang, setLang, forced, t]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useFormat() {
  const { lang } = useI18n();
  return useMemo(() => {
    const loc = lang === 'ur' ? 'ur-PK' : 'en-GB';
    const tz = { timeZone: 'Asia/Karachi' };
    const rel = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
    return {
      n: (v: number) => v.toLocaleString('en-US'),
      date: (t: number) => new Date(t).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric', ...tz }),
      dateTime: (t: number) => new Date(t).toLocaleString(loc, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, ...tz }),
      month: (t: number) => new Date(t).toLocaleDateString(loc, { month: 'short', ...tz }),
      day: (t: number) => new Date(t).toLocaleDateString(loc, { day: 'numeric', month: 'short', ...tz }),
      ago: (t: number) => {
        const s = (t - Date.now()) / 1000;
        const a = Math.abs(s);
        if (a < 60) return rel.format(0, 'second');
        if (a < 3600) return rel.format(Math.trunc(s / 60), 'minute');
        if (a < 86400) return rel.format(Math.trunc(s / 3600), 'hour');
        return rel.format(Math.trunc(s / 86400), 'day');
      },
      /** Picks the Urdu name of a category or area when there is one. */
      name: (x: { label?: string; labelUr?: string; name?: string; nameUr?: string } | null | undefined) =>
        (lang === 'ur' && (x?.labelUr || x?.nameUr)) || x?.label || x?.name || '',
    };
  }, [lang]);
}
