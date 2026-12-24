'use strict';

/**
 * Minimal hash router. Each navigation increments a generation token so an
 * async view can check ctx.isStale() before touching the DOM.
 */
export function createRouter({ routes, fallback = '/dashboard', onChange }) {
  let generation = 0;

  function parse() {
    const raw = window.location.hash.replace(/^#/, '') || fallback;
    const [path, queryString] = raw.split('?');
    const normalized = routes[path] ? path : fallback;
    return { path: normalized, query: new URLSearchParams(queryString || '') };
  }

  function handle() {
    generation += 1;
    const token = generation;
    const current = parse();
    onChange({
      ...current,
      route: routes[current.path],
      token,
      isStale: () => token !== generation,
    });
  }

  function navigate(path) {
    if (window.location.hash === `#${path}`) handle();
    else window.location.hash = path;
  }

  return {
    start() {
      window.addEventListener('hashchange', handle);
      handle();
    },
    navigate,
    refresh: handle,
    currentPath: () => parse().path,
  };
}
