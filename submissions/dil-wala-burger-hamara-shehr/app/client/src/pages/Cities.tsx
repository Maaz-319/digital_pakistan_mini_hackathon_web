import { CITIES } from '../../../shared/cities.ts';
import { CityPhoto } from '../components/CityPhoto.tsx';
import { BandLabel, Bento, PageHead, Skeleton, Tile, cx } from '../components/ui.tsx';
import { STORIES } from '../content/photos.ts';
import { useApi, type CityHealth } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';

// Two wide cards first, then a rhythm of narrow and wide ones, so no row repeats the one above it.
const SPAN = ['12 6 7', '12 6 5', '12 6 4', '12 6 4', '12 6 4', '12 6 3', '12 6 3', '12 6 6', '12 6 5', '12 6 7', '12 6 6', '12 6 6'];

export default function Cities() {
  const { t } = useI18n();
  const f = useFormat();
  const { user } = useSession();
  const q = useApi<{ items: CityHealth[] }>('/cities');
  return (
    <div className={user ? '' : 'container-page'}>
      <PageHead title={t('Cities')}>{t('Open reports, repairs and the Civic Health Score for each city on the map.')}</PageHead>
      <Bento>
        {CITIES.map((c, i) => {
          const x = q.data?.items.find((y) => y.key === c.key);
          const photo = STORIES[c.key].photos[0];
          return (
            <Tile key={c.key} at={SPAN[i]} pad={false} to={`/cities/${c.key}`} label={f.name(c)} className="group overflow-hidden">
              <CityPhoto id={photo} eager={i < 2} sizes="(min-width: 640px) 50vw, 100vw" className={cx('w-full [&_img]:group-hover:scale-[1.02]', i < 2 ? 'h-44 sm:h-60' : 'h-40 sm:h-44')} />
              <span className="flex flex-1 items-start justify-between gap-4 p-4">
                <span className="min-w-0"><span className="feature block">{f.name(c)}</span>{x ? <span className="mt-0.5 block text-[0.8125rem] text-muted">{t('{n} open of {total}', { n: x.unresolved, total: x.total })}</span> : <Skeleton className="mt-2 h-4 w-24" />}</span>
                {x && (x.health.state === 'OK' ? <span className="grid shrink-0 justify-items-end gap-1"><span className="figure-sm">{x.health.score}</span><BandLabel band={x.health.band} /></span> : <span className="pt-0.5 text-end text-xs text-idle-ink">{t('Insufficient Data')}</span>)}
              </span>
            </Tile>
          );
        })}
      </Bento>
      <p className="mt-4 text-[0.8125rem] text-muted">{t('The number is the Civic Health Score out of 100.')}</p>
    </div>
  );
}
