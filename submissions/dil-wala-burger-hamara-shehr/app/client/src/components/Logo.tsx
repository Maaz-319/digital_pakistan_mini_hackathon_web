import { useI18n } from '../lib/i18n.tsx';

export function LogoMark({ size = 32 }: { size?: number }) {
  // Drawn inline, so the brand never appears late on a slow connection. Keep in step with public/icon.svg.
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0" aria-hidden>
      <rect width="40" height="40" rx="11" fill="#004643" />
      <path d="M20 7.5c-6.1 0-10.6 4.5-10.6 10.3 0 6.9 6.4 11.3 10.6 15 4.2-3.7 10.6-8.1 10.6-15C30.6 12 26.1 7.5 20 7.5z" fill="#FAF4D3" />
      <path d="M14.8 18.1l3.7 3.7 6.9-7.2" fill="none" stroke="#004643" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className={compact ? 'sr-only' : 'font-display text-[1.1875rem] leading-none font-bold tracking-tight whitespace-nowrap'}>{t('Hamara Shehr')}</span>
    </span>
  );
}
