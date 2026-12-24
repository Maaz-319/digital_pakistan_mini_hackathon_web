import { useState } from 'react';
import { PHOTOS, src } from '../content/photos.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { cx } from './ui.tsx';

/**
 * A city photograph with a fixed space and a plain fallback. Nothing is ever laid over the picture.
 * The licences ask for a credit, and every photographer is named in PHOTO-CREDITS.md.
 */
export function CityPhoto({ id, className, eager, small, sizes = '(min-width: 1024px) 60vw, 100vw' }: { id: string; className?: string; eager?: boolean; small?: boolean; sizes?: string }) {
  const { lang } = useI18n();
  const f = useFormat();
  const [state, setState] = useState<'wait' | 'ok' | 'bad'>('wait');
  const p = PHOTOS[id];
  if (!p) return <div className={cx('bg-raised', className)} />;
  return (
    <div className={cx('relative overflow-hidden bg-raised', className)}>
      {state === 'bad' ? <div className="grid size-full place-content-center p-6 text-center font-semibold text-muted">{f.name(p)}</div> : (
        <img src={src(id, small)} srcSet={small ? undefined : `${src(id, true)} 720w, ${src(id)} 1600w`} sizes={small ? undefined : sizes} alt={lang === 'ur' ? p.nameUr : p.alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async"
          ref={(el) => { if (el?.complete && el.naturalWidth && state === 'wait') setState('ok'); }} onLoad={() => setState('ok')} onError={() => setState('bad')}
          className={cx('size-full object-cover transition-transform duration-[1200ms] ease-[var(--ease-calm)]', state === 'ok' ? 'anim-unveil' : 'opacity-0')} />
      )}
    </div>
  );
}
