import { useI18n } from '../lib/i18n.tsx';

export function LogoMark({ size = 34 }: { size?: number }) {
  return <img src="/icon.svg" width={size} height={size} alt="" className="shrink-0" />;
}
export function Logo({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className={compact ? 'sr-only' : 'text-[1.08rem] font-bold tracking-tight whitespace-nowrap'}>{t('Hamara Shehr')}</span>
    </span>
  );
}
