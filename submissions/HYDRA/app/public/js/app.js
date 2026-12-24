'use strict';

import { api, errorMessage, setUnauthorizedHandler } from './api.js';
import { store, setSession, clearSession, isAdmin } from './store.js';
import { createRouter } from './router.js';
import { icon, toast, alertBox, emptyState } from './ui.js';
import { escapeHtml, initials } from './utils.js';
import { renderAuth } from './views/auth.js';

// Views are loaded on demand: the sign-in screen and first paint no longer
// download or parse charts, geography helpers and nine page modules.
const ROUTES = {
  '/dashboard': { load: () => import('./views/dashboard.js'), title: 'Dashboard', kicker: 'Overview' },
  '/finance': { load: () => import('./views/finance.js'), title: 'Personal Finance', kicker: 'Money' },
  '/reports': { load: () => import('./views/reports.js'), title: 'Reports & Analytics', kicker: 'Money' },
  '/dehat': { load: () => import('./views/dehat.js'), title: 'Farm Management', kicker: 'Agriculture' },
  '/mandi': { load: () => import('./views/mandi.js'), title: 'Mandi Rates', kicker: 'Agriculture' },
  '/explorer': { load: () => import('./views/explorer.js'), title: 'Dehat Investment Explorer', kicker: 'Intelligence' },
  '/calculator': { load: () => import('./views/calculator.js'), title: 'Investment Calculator', kicker: 'Planning tool' },
  '/settings': { load: () => import('./views/settings.js'), title: 'Settings', kicker: 'Account' },
  '/system': { load: () => import('./views/system.js'), title: 'System Status', kicker: 'Administration', adminOnly: true },
};

// Sidebar order mirrors the agricultural-fintech reference: everyday farm and
// market tools first, personal money next, account utilities after the divider.
const NAV = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { path: '/dehat', label: 'Farm Management', icon: 'leaf' },
  { path: '/mandi', label: 'Mandi Rates', icon: 'mandi' },
  { path: '/explorer', label: 'Dehat Investment Explorer', icon: 'compass' },
  { path: '/calculator', label: 'Investment Calculator', icon: 'calculator' },
  { path: '/finance', label: 'Personal Finance', icon: 'wallet' },
  { path: '/reports', label: 'Reports & Analytics', icon: 'chart' },
  { divider: true },
  { path: '/settings', label: 'Settings', icon: 'settings' },
  { path: '/system', label: 'System Status', icon: 'activity', adminOnly: true },
];

const appEl = document.getElementById('app');
let router = null;

function navHtml() {
  return NAV.map((item) => {
    if (item.divider) return '<div class="nav-sep" role="separator"></div>';
    if (item.adminOnly && !isAdmin()) return '';
    return `<a class="nav-link" data-nav="${item.path}" href="#${item.path}">
      ${icon(item.icon, 18)}<span>${escapeHtml(item.label)}</span>
    </a>`;
  }).join('');
}

function sidebarSceneSvg() {
  return `<svg viewBox="0 0 252 146" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="scene-field-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a8a4a"/><stop offset="1" stop-color="#166534"/>
      </linearGradient>
      <linearGradient id="scene-field-near" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1f7a3d"/><stop offset="1" stop-color="#0c3f22"/>
      </linearGradient>
    </defs>
    <circle cx="202" cy="36" r="16" fill="#f4c430" opacity="0.92"/>
    <circle cx="202" cy="36" r="25" fill="#f4c430" opacity="0.16"/>
    <path d="M0 82c34-18 66-22 104-10 40 13 82 8 148-14v30H0Z" fill="url(#scene-field-far)" opacity="0.85"/>
    <path d="M0 106c42-16 86-18 130-6 44 12 82 8 122-8v54H0Z" fill="url(#scene-field-near)"/>
    <path d="M0 122c48-10 96-12 142-2 40 9 76 8 110 0v26H0Z" fill="#0a341d" opacity="0.72"/>
    <g stroke="#7fd58d" stroke-width="1.4" fill="none" opacity="0.5" stroke-linecap="round">
      <path d="M22 146c6-14 18-22 34-22"/><path d="M42 146c8-16 22-25 42-25"/>
      <path d="M66 146c7-12 18-19 32-20"/>
    </g>
    <g fill="#f7d45c">
      <path d="M170 118c0-14 2-26 6-38" fill="none" stroke="#f7d45c" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="170" cy="92" rx="3.4" ry="6.4" transform="rotate(-24 170 92)"/>
      <ellipse cx="182" cy="88" rx="3.4" ry="6.4" transform="rotate(22 182 88)"/>
      <ellipse cx="169" cy="102" rx="3.2" ry="6" transform="rotate(-24 169 102)"/>
      <ellipse cx="183" cy="99" rx="3.2" ry="6" transform="rotate(22 183 99)"/>
    </g>
    <g fill="#f7d45c" opacity="0.82">
      <path d="M214 124c0-11 1.6-20 4-28" fill="none" stroke="#f7d45c" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="214" cy="102" rx="2.6" ry="5" transform="rotate(-22 214 102)"/>
      <ellipse cx="224" cy="100" rx="2.6" ry="5" transform="rotate(22 224 100)"/>
    </g>
    <g transform="translate(84 88)">
      <rect x="14" y="8" width="34" height="18" rx="5" fill="#145a2e"/>
      <rect x="28" y="0" width="20" height="16" rx="4" fill="#1f7a3d"/>
      <rect x="32" y="3" width="12" height="7" rx="1.6" fill="#a7e39a" opacity="0.85"/>
      <rect x="46" y="12" width="14" height="4" rx="2" fill="#145a2e"/>
      <circle cx="22" cy="28" r="10" fill="#082f1a" stroke="#67bf76" stroke-width="2.4"/>
      <circle cx="22" cy="28" r="3.4" fill="#67bf76"/>
      <circle cx="52" cy="30" r="7" fill="#082f1a" stroke="#67bf76" stroke-width="2"/>
      <circle cx="52" cy="30" r="2.2" fill="#67bf76"/>
    </g>
  </svg>`;
}

function shellHtml() {
  const user = store.user;
  return `<div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <a class="sidebar-brand" href="#/dashboard">
        <img src="/assets/logo.svg" alt="" width="56" height="56" />
        <span class="sidebar-brand-text">
          <span class="sidebar-brand-name">HisaabHub</span>
          <span class="sidebar-brand-sub">Agriculture &amp; Finance</span>
        </span>
      </a>
      <nav class="sidebar-nav" aria-label="Main navigation">${navHtml()}</nav>
      <div class="sidebar-scene" aria-hidden="true">${sidebarSceneSvg()}</div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    <div class="main">
      <header class="topbar">
        <button class="btn btn-ghost btn-icon topbar-menu-btn" id="menu-btn" type="button" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false">
          ${icon('menu', 20)}
        </button>
        <div class="topbar-heading">
          <div class="topbar-title" id="topbar-title">Dashboard</div>
          <div class="topbar-crumb" id="topbar-crumb">Overview</div>
        </div>
        <div class="topbar-actions">
          <span class="topbar-chip">${icon('shield', 14)} Pakistan · PKR · Private records</span>
          <div class="user-menu">
            <button class="user-menu-button" id="user-menu-button" type="button" aria-haspopup="menu" aria-expanded="false">
              <span class="avatar">${escapeHtml(initials(user.displayName))}</span>
              <span class="user-menu-name">${escapeHtml(user.displayName)}</span>
              ${icon('chevron', 14)}
            </button>
            <div class="user-dropdown" id="user-dropdown" role="menu" hidden>
              <div class="user-dropdown-head">
                <div class="name">${escapeHtml(user.displayName)}</div>
                <div class="email">${escapeHtml(user.email)}</div>
              </div>
              <a href="#/settings" role="menuitem">${icon('settings', 15)} Settings</a>
              ${isAdmin() ? `<a href="#/system" role="menuitem">${icon('activity', 15)} System Status</a>` : ''}
              <button type="button" id="logout-btn" role="menuitem">${icon('logout', 15)} Sign out</button>
            </div>
          </div>
        </div>
      </header>
      <main class="content" id="main-content" tabindex="-1">
        <div id="view-root"></div>
      </main>
    </div>
  </div>`;
}

function attachShellEvents() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('menu-btn');
  const userButton = document.getElementById('user-menu-button');
  const userDropdown = document.getElementById('user-dropdown');

  const closeSidebar = () => {
    sidebar.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  };

  menuBtn.addEventListener('click', () => {
    const open = !sidebar.classList.contains('is-open');
    sidebar.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  backdrop.addEventListener('click', closeSidebar);
  sidebar.querySelectorAll('a[data-nav]').forEach((link) => link.addEventListener('click', closeSidebar));

  const closeUserMenu = () => {
    userDropdown.hidden = true;
    userButton.setAttribute('aria-expanded', 'false');
  };
  userButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = userDropdown.hidden;
    userDropdown.hidden = !open;
    userButton.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (event) => {
    if (!userDropdown.hidden && !userDropdown.contains(event.target) && event.target !== userButton) {
      closeUserMenu();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeUserMenu();
      closeSidebar();
    }
  });

  document.getElementById('logout-btn').addEventListener('click', logout);
}

async function logout() {
  try {
    await api.post('/api/auth/logout');
  } catch {
    // Clear locally even if the server session was already expired.
  }
  clearSession();
  mountAuth();
  toast('Signed out.', 'success');
}

function mountApp() {
  appEl.innerHTML = shellHtml();
  attachShellEvents();
}

function mountAuth({ notice = '', serverError = '' } = {}) {
  renderAuth(appEl, {
    notice,
    serverError,
    onAuthenticated: ({ user, csrfToken }) => {
      setSession(user, csrfToken);
      mountApp();
      if (router) router.refresh();
    },
  });
}

function forbiddenPage(root, ctx) {
  root.innerHTML = `<div class="card card-pad-lg">
    ${emptyState({
      iconName: 'lock',
      title: 'Administrator access required',
      message: 'System status and research configuration are restricted to administrators.',
    })}
    <div class="text-center">
      <button type="button" class="btn btn-secondary btn-sm" data-back>Back to dashboard</button>
    </div>
  </div>`;
  root.querySelector('[data-back]').addEventListener('click', () => ctx.navigate('/dashboard'));
}

function errorPageHtml(error) {
  return `<div class="card card-pad stack-3">
    ${alertBox('danger', errorMessage(error))}
    <div><button class="btn btn-secondary btn-sm" type="button" data-retry>Try again</button></div>
  </div>`;
}

async function handleRouteChange(ctx) {
  if (!store.user) return;
  const root = document.getElementById('view-root');
  if (!root) return;

  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === ctx.path;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const titleEl = document.getElementById('topbar-title');
  const crumbEl = document.getElementById('topbar-crumb');
  if (titleEl) titleEl.textContent = ctx.route.title;
  if (crumbEl) crumbEl.textContent = ctx.route.kicker;
  document.title = `${ctx.route.title} · HisaabHub`;

  root.innerHTML = '';
  if (ctx.route.adminOnly && !isAdmin()) {
    forbiddenPage(root, ctx);
    return;
  }

  const page = document.createElement('div');
  page.className = 'page-enter';
  root.appendChild(page);

  try {
    const module = await ctx.route.load();
    if (ctx.isStale()) return;
    await module.render(page, {
      query: ctx.query,
      navigate: router.navigate,
      refresh: router.refresh,
      isStale: ctx.isStale,
      isAdmin: isAdmin(),
    });
  } catch (error) {
    if (ctx.isStale()) return;
    page.innerHTML = errorPageHtml(error);
    page.querySelector('[data-retry]').addEventListener('click', () => router.refresh());
  }
}

async function boot() {
  setUnauthorizedHandler(() => {
    if (!store.user) return;
    clearSession();
    mountAuth({ notice: 'Your session expired. Please sign in again.' });
  });

  router = createRouter({ routes: ROUTES, fallback: '/dashboard', onChange: handleRouteChange });

  try {
    const me = await api.get('/api/auth/me');
    if (me.user) {
      setSession(me.user, me.csrfToken);
      mountApp();
    } else {
      mountAuth();
    }
  } catch (error) {
    mountAuth({ serverError: errorMessage(error) });
  }
  router.start();
}

boot();
