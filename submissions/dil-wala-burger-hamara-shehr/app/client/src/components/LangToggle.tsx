import { useI18n } from '../lib/i18n.tsx';
import { cx } from './ui.tsx';

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang, forced } = useI18n();
  if (forced) return null;
  const next = lang === 'ur' ? 'en' : 'ur';
  return (
    <button type="button" lang={next} onClick={() => setLang(next)} aria-label={next === 'ur' ? 'اردو میں دیکھیں' : 'View in English'} className={cx('grid h-10 min-w-10 place-items-center rounded-[14px] px-3 text-sm font-semibold text-fg transition-shadow neu-sm active:neu-in-sm', className)}>
      <span className={next === 'ur' ? '-translate-y-0.5 text-lg leading-none!' : ''}>{next === 'ur' ? 'اردو' : 'English'}</span>
    </button>
  );
}
