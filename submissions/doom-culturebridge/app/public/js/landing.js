(() => {
  const toggle = document.getElementById('langToggle');
  toggle?.addEventListener('click', () => {
    window.CB_I18N.setLang(window.CB_I18N.getLang() === 'en' ? 'ur' : 'en');
  });

  fetch('/api/me', { credentials: 'same-origin' }).then(async (response) => {
    if (!response.ok) return;
    const data = await response.json();
    const route = data.user?.role === 'focal' ? '/focal/queue' : '/student/overview';
    const link = document.getElementById('dashboardLink');
    link.href = route;
    link.hidden = false;
    document.querySelector('[data-landing-auth-links]')?.setAttribute('hidden', '');
  }).catch(() => {});
})();
