import { CityPhoto } from '../components/CityPhoto.tsx';
import { LinkButton, cx } from '../components/ui.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';

export default function NotFound() {
  const { t } = useI18n();
  const { user } = useSession();
  return (
    <div className={cx('grid gap-3 lg:grid-cols-[1.3fr_1fr]', !user && 'container-page')}>
      <div className="tile min-h-72 justify-between gap-8 p-5 sm:p-7">
        <p className="figure-lg" aria-hidden>404</p>
        <div><h1 className="headline">{t('This page does not exist')}</h1><p className="mt-1.5 max-w-md text-sm text-muted">{t('The address may be wrong, or the page may have moved.')}</p><div className="mt-5 flex flex-wrap gap-2.5"><LinkButton to="/">{t('Go to the home page')}</LinkButton><LinkButton to="/explore" variant="secondary">{t('Open the Civic Grid')}</LinkButton></div></div>
      </div>
      <div className="tile pin-corner min-h-56 overflow-hidden"><CityPhoto id="islamabad-margalla" className="absolute! inset-0" /></div>
    </div>
  );
}
