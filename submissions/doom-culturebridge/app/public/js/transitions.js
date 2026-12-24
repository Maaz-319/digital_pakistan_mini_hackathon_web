(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('page-mounted');
  document.querySelectorAll('.page > section, .page > .dossier-grid, .page > .back-link').forEach((node, index) => {
    node.style.setProperty('--reveal-index', String(Math.min(index, 6)));
  });

  const routeNumbers = {
    auth: '01', landing: '00', 'student-overview': '01', 'student-profile': '02', 'student-courses': '03',
    'student-matches': '04', 'student-applications': '05', 'student-city-guide': '06',
    'focal-queue': '01', 'focal-application': '02', 'focal-home-approvals': '03',
    'focal-noc-confirmations': '04', 'focal-programs': '05', 'focal-university-overview': '06',
  };
  const routePaths = {
    '/': 'landing', '/login': 'auth', '/student': 'student-overview',
    '/student/overview': 'student-overview', '/student/application-profile': 'student-profile',
    '/student/courses': 'student-courses', '/student/matches': 'student-matches',
    '/student/applications': 'student-applications', '/student/city-guide': 'student-city-guide',
    '/focal': 'focal-queue', '/focal/queue': 'focal-queue',
    '/focal/home-approvals': 'focal-home-approvals', '/focal/noc-confirmations': 'focal-noc-confirmations',
    '/focal/programs': 'focal-programs', '/focal/university-overview': 'focal-university-overview',
  };
  const studentPages = [
    '/student/overview', '/student/application-profile', '/student/courses',
    '/student/matches', '/student/applications', '/student/city-guide',
  ];
  const focalPages = (applicationPath) => [
    '/focal/queue', applicationPath || '/focal/queue', '/focal/home-approvals',
    '/focal/noc-confirmations', '/focal/programs', '/focal/university-overview',
  ];
  const pathMatch = location.pathname.match(/^\/focal\/application\/(\d+)$/);
  let storedApplicationPath = null;
  try { storedApplicationPath = sessionStorage.getItem('cb_last_focal_application'); } catch { /* storage may be disabled */ }
  const applicationPath = pathMatch ? location.pathname : storedApplicationPath;
  if (pathMatch) {
    try { sessionStorage.setItem('cb_last_focal_application', location.pathname); } catch { /* storage may be disabled */ }
  }
  const focalDossierNav = document.getElementById('focalDossierNav');
  if (focalDossierNav && applicationPath) focalDossierNav.href = applicationPath;

  const routeName = root.dataset.route || 'auth';
  const currentNumber = routeNumbers[routeName] || '01';
  document.querySelectorAll('[data-route-current]').forEach((el) => { el.textContent = currentNumber; });
  const maxStep = routeName.startsWith('student-') || routeName.startsWith('focal-') ? '06' : '02';
  const routeNextLabel = document.querySelector('.route-progress [data-route-next]');
  if (routeNextLabel) routeNextLabel.textContent = String(Math.min(Number(currentNumber) + 1, Number(maxStep))).padStart(2, '0');
  document.querySelectorAll('.editorial-nav a[href]').forEach((link) => {
    const target = new URL(link.href, location.href);
    if (target.pathname === location.pathname) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.querySelectorAll('[data-route-set]').forEach((pager) => {
    const routes = pager.dataset.routeSet === 'student' ? studentPages : focalPages(applicationPath);
    let index = routes.indexOf(location.pathname);
    if (pathMatch && pager.dataset.routeSet === 'focal') index = 1;
    if (index < 0) index = 0;
    const previous = pager.querySelector('[data-route-back]');
    const next = pager.querySelector('[data-route-next]');
    const step = pager.querySelector('[data-route-step]');
    if (previous) previous.href = routes[Math.max(0, index - 1)];
    if (next) next.href = routes[Math.min(routes.length - 1, index + 1)];
    if (index === 0 && previous) previous.setAttribute('aria-disabled', 'true');
    if (index === routes.length - 1 && next) next.setAttribute('aria-disabled', 'true');
    if (step) step.textContent = window.CB_I18N?.t('routeStep', { current: String(index + 1).padStart(2, '0'), total: String(routes.length).padStart(2, '0') }) || `${index + 1} / ${routes.length}`;
  });
  window.addEventListener('cb:langchange', () => {
    document.querySelectorAll('[data-route-set]').forEach((pager) => {
      const routes = pager.dataset.routeSet === 'student' ? studentPages : focalPages(applicationPath);
      let index = routes.indexOf(location.pathname);
      if (pathMatch && pager.dataset.routeSet === 'focal') index = 1;
      if (index < 0) index = 0;
      const step = pager.querySelector('[data-route-step]');
      if (step) step.textContent = window.CB_I18N?.t('routeStep', { current: String(index + 1).padStart(2, '0'), total: String(routes.length).padStart(2, '0') }) || `${index + 1} / ${routes.length}`;
    });
  });

  const baselines = new WeakMap();
  const pendingTargets = new Set();
  const getTarget = (node) => node?.closest('form, [data-route-dirty]') || null;
  const snapshot = (container) => [...container.querySelectorAll('input, select, textarea')].map((control) => {
    const value = control.type === 'file'
      ? [...(control.files || [])].map((file) => `${file.name}:${file.size}:${file.lastModified}`).join('|')
      : control.type === 'checkbox' || control.type === 'radio' ? String(control.checked) : control.value;
    return `${control.name || control.id || control.type}:${value}`;
  }).join('\u001f');
  const isDirty = (container) => Boolean(container?.isConnected && baselines.has(container) && baselines.get(container) !== snapshot(container));

  document.addEventListener('focusin', (event) => {
    if (routeName === 'auth') return;
    const container = getTarget(event.target);
    if (container && !baselines.has(container)) baselines.set(container, snapshot(container));
  });
  document.addEventListener('submit', (event) => {
    if (event.target instanceof HTMLFormElement && routeName !== 'auth') pendingTargets.add(event.target);
  }, true);
  document.addEventListener('click', (event) => {
    const action = event.target.closest('[data-route-dirty] button');
    if (action) pendingTargets.add(action.closest('[data-route-dirty]'));
  }, true);

  const successObserver = new MutationObserver(() => {
    for (const target of pendingTargets) {
      const scope = target?.closest('.card') || target?.parentElement;
      if (!scope?.querySelector('.alert.success:not([hidden])')) continue;
      if (target?.isConnected) baselines.set(target, snapshot(target));
      pendingTargets.delete(target);
    }
  });
  successObserver.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });

  let approvedNavigation = false;
  window.addEventListener('beforeunload', (event) => {
    if (routeName === 'auth') return;
    if (approvedNavigation) return;
    if ([...document.querySelectorAll('form, [data-route-dirty]')].some(isDirty)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    let target;
    try { target = new URL(link.href, location.href); } catch { return; }
    if (target.origin !== location.origin || target.pathname === location.pathname || target.hash) return;
    const dirty = [...document.querySelectorAll('form, [data-route-dirty]')].some(isDirty);
    if (dirty) {
      if (!window.confirm(window.CB_I18N?.t('unsavedRouteWarning') || 'You have unsaved changes. Leave this page?')) {
        event.preventDefault();
        return;
      }
    }
    approvedNavigation = true;
    event.preventDefault();
    const appTarget = target.pathname.match(/^\/focal\/application\/(\d+)$/);
    if (appTarget) {
      try { sessionStorage.setItem('cb_last_focal_application', target.pathname); } catch { /* storage may be disabled */ }
    }
    const nextRoute = routePaths[target.pathname] || (appTarget ? 'focal-application' : null);
    const progress = document.querySelector('.route-progress [data-route-next]');
    if (progress) progress.textContent = routeNumbers[nextRoute] || '00';
    const navigate = () => location.assign(target.href);
    if (reduceMotion) {
      navigate();
    } else if (typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(() => { root.dataset.navLeaving = 'true'; });
      transition.finished.then(navigate, navigate);
    } else {
      root.classList.add('route-leaving');
      window.setTimeout(navigate, 180);
    }
  });
})();
