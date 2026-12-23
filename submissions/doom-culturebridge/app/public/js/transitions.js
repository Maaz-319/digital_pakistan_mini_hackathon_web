(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('page-mounted');
  document.querySelectorAll('.page > section, .page > .dossier-grid, .page > .back-link').forEach((node, index) => {
    node.style.setProperty('--reveal-index', String(Math.min(index, 6)));
  });
  const routeNumbers = {
    auth: '01', 'student-overview': '01', 'student-matches': '02', 'student-city-guide': '03',
    'focal-queue': '01', 'focal-home-approvals': '02', 'focal-application': '03',
  };
  const currentNumber = routeNumbers[document.documentElement.dataset.route] || '01';
  const currentLabel = document.querySelector('[data-route-current]');
  const nextLabel = document.querySelector('[data-route-next]');
  if (currentLabel) currentLabel.textContent = currentNumber;
  if (nextLabel) nextLabel.textContent = String(Number(currentNumber) + 1).padStart(2, '0');
  document.querySelectorAll('.editorial-nav a[href]').forEach((link) => {
    const active = new URL(link.href, location.href).pathname === location.pathname;
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (reduceMotion) return;
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    let target;
    try { target = new URL(link.href, window.location.href); } catch { return; }
    if (target.origin !== window.location.origin || target.pathname === window.location.pathname || target.hash) return;
    event.preventDefault();
    const targetPathRoute = ({
      '/': 'auth', '/login': 'auth', '/student': 'student-overview', '/student/overview': 'student-overview',
      '/student/matches': 'student-matches', '/student/city-guide': 'student-city-guide',
      '/focal': 'focal-queue', '/focal/queue': 'focal-queue', '/focal/home-approvals': 'focal-home-approvals',
    })[target.pathname] || (target.pathname.startsWith('/focal/application/') ? 'focal-application' : null);
    const targetNumber = routeNumbers[targetPathRoute] || '04';
    if (currentLabel) currentLabel.textContent = currentNumber;
    if (nextLabel) nextLabel.textContent = targetNumber;
    const navigate = () => window.location.assign(target.href);
    if (typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(() => { document.documentElement.dataset.navLeaving = 'true'; });
      transition.finished.then(navigate, navigate);
    } else {
      document.documentElement.classList.add('route-leaving');
      window.setTimeout(navigate, 180);
    }
  });
})();
