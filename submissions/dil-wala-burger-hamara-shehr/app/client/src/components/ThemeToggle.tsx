import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { setTheme, useTheme } from '../lib/theme.ts';
import { cx } from './ui.tsx';

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const next = useTheme() === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? t('Use the dark theme') : t('Use the light theme');
  return (
    <button type="button" onClick={() => setTheme(next)} aria-label={label} title={label} className={cx('grid size-10 place-items-center rounded-[14px] text-fg transition-shadow neu-sm active:neu-in-sm', className)}>
      {next === 'dark' ? <Moon size={18} aria-hidden /> : <Sun size={18} aria-hidden />}
    </button>
  );
}
