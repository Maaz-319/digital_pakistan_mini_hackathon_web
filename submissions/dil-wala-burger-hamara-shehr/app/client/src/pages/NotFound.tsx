import { MapPinOff } from 'lucide-react';
import { Empty, LinkButton } from '../components/ui.tsx';
import { useI18n } from '../lib/i18n.tsx';

export default function NotFound() {
  const { t } = useI18n();
  return <div className="py-16"><Empty icon={MapPinOff} title={t('This page does not exist')} action={<LinkButton to="/">{t('Go to the home page')}</LinkButton>}>{t('The address may be wrong, or the page may have moved.')}</Empty></div>;
}
