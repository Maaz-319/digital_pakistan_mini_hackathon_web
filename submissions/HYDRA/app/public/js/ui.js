'use strict';

import { el, escapeHtml, safeUrl } from './utils.js';

const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  wallet: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 16.5v-9Z"/><path d="M3 8h18"/><circle cx="16.5" cy="13.5" r="1.3"/>',
  leaf: '<path d="M20 4c0 9-5.5 14-13 14a5 5 0 0 1-1-9.9C10 6.5 15 4 20 4Z"/><path d="M4 21c2-5 5-8 10-11"/>',
  mandi: '<path d="M3 10 12 3l9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/><path d="M3 10h18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h1M12 11h1M16 11h1M8 14.5h1M12 14.5h1M16 14.5h1M8 18h1M12 18h4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-6M22 20H2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  play: '<path d="m7 4 13 8-13 8V4Z"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  external: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  filter: '<path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z"/>',
  wheat: '<path d="M12 22V9"/><path d="M12 9c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 9c3 0 5-2 5-5-3 0-5 2-5 5Z"/><path d="M12 15c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 15c3 0 5-2 5-5-3 0-5 2-5 5Z"/>',
  bank: '<path d="M3 21h18"/><path d="M4 21V10l8-6 8 6v11"/><path d="M8 21v-7h8v7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
};

export function icon(name, size = 18, className = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export function badge(text, variant = '') {
  return `<span class="badge ${variant ? `badge-${variant}` : ''}">${escapeHtml(text)}</span>`;
}

export function loadingBlock(message = 'Loading…') {
  return `<div class="loading-row"><span class="spinner spinner-dark" aria-hidden="true"></span><span>${escapeHtml(message)}</span></div>`;
}

export function alertBox(type, message, title = '') {
  const iconName = type === 'danger' ? 'alert' : type === 'success' ? 'check' : type === 'warning' ? 'alert' : 'info';
  return `<div class="alert alert-${type}" role="${type === 'danger' ? 'alert' : 'status'}">
    ${icon(iconName, 17)}
    <div>${title ? `<strong>${escapeHtml(title)}</strong> ` : ''}${escapeHtml(message)}</div>
  </div>`;
}

export function emptyState({ iconName = 'leaf', title, message, actionHtml = '', large = false, capsTitle = false }) {
  return `<div class="empty-state ${large ? 'empty-state-lg' : ''}">
    <div class="empty-icon">${icon(iconName, 26)}</div>
    <h3 class="${capsTitle ? 'empty-title-caps' : ''}">${escapeHtml(title)}</h3>
    ${message ? `<p>${escapeHtml(message)}</p>` : ''}
    ${actionHtml}
  </div>`;
}

export function sourceLink(url, label = 'View source') {
  const href = safeUrl(url);
  if (!href) return `<span class="small muted">Source link unavailable</span>`;
  const text = String(label ?? '').trim() || 'View source';
  return `<a class="source-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(text)}" aria-label="${escapeHtml(text)} (opens in a new tab)">${escapeHtml(text)} ${icon('external', 12)}</a>`;
}

export function progressBar(percent, variant = '') {
  const width = Math.max(0, Math.min(100, Number(percent) || 0));
  return `<div class="progress ${variant ? `progress-${variant}` : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(width)}"><span style="width:${width}%"></span></div>`;
}

export function statCard({ label, value, meta = '', accent = '' }) {
  return `<div class="stat ${accent ? `stat-${accent}` : ''}">
    <span class="stat-label">${escapeHtml(label)}</span>
    <span class="stat-value">${value}</span>
    ${meta ? `<span class="stat-meta">${meta}</span>` : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

export function toast(message, type = 'info', timeout = 5000) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const node = el(`<div class="toast toast-${type}" role="status">
    <span>${escapeHtml(message)}</span>
    <button type="button" aria-label="Dismiss notification">${icon('close', 14)}</button>
  </div>`);
  const dismiss = () => {
    node.remove();
  };
  node.querySelector('button').addEventListener('click', dismiss);
  region.appendChild(node);
  if (timeout) setTimeout(dismiss, timeout);
}

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------

let openModalCount = 0;

export function openModal({
  title,
  subtitle = '',
  body = '',
  footer = '',
  size = '',
  onClose = null,
  initialFocus = null,
}) {
  const root = document.getElementById('modal-root');
  const previousFocus = document.activeElement;

  const backdrop = el(`<div class="modal-backdrop" role="presentation">
    <div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div>
          <h2 id="modal-title">${escapeHtml(title)}</h2>
          ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button class="modal-close" type="button" aria-label="Close dialog">${icon('close', 16)}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>
  </div>`);

  const dialog = backdrop.querySelector('.modal');
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeydown, true);
    backdrop.remove();
    openModalCount = Math.max(0, openModalCount - 1);
    if (openModalCount === 0) document.body.classList.remove('no-scroll');
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    if (onClose) onClose();
  }

  function onKeydown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [
      ...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ),
    ].filter((node) => node.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close();
  });
  backdrop.querySelector('.modal-close').addEventListener('click', close);
  document.addEventListener('keydown', onKeydown, true);

  root.appendChild(backdrop);
  openModalCount += 1;
  document.body.classList.add('no-scroll');

  const focusTarget = initialFocus
    ? dialog.querySelector(initialFocus)
    : dialog.querySelector('input, select, textarea, button:not(.modal-close)');
  if (focusTarget) setTimeout(() => focusTarget.focus(), 30);

  return { element: dialog, close };
}

export function confirmDialog({
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const modal = openModal({
      title,
      body: `<p class="muted" style="font-size:.88rem">${escapeHtml(message)}</p>`,
      size: 'modal-sm',
      footer: `<button type="button" class="btn btn-secondary" data-cancel>${escapeHtml(cancelLabel)}</button>
               <button type="button" class="btn ${danger ? 'btn-danger' : ''}" data-confirm>${escapeHtml(confirmLabel)}</button>`,
      onClose: () => {
        if (!settled) resolve(false);
      },
    });
    modal.element.querySelector('[data-cancel]').addEventListener('click', () => {
      settled = true;
      modal.close();
      resolve(false);
    });
    modal.element.querySelector('[data-confirm]').addEventListener('click', () => {
      settled = true;
      modal.close();
      resolve(true);
    });
  });
}

/** Disables a submit button while an async action runs. */
export async function withBusyButton(button, action) {
  if (!button) return action();
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Working…</span>`;
  try {
    return await action();
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

export function formError(container, message) {
  const node = container.querySelector('[data-form-error]');
  if (!node) return;
  node.innerHTML = message ? alertBox('danger', message) : '';
}
