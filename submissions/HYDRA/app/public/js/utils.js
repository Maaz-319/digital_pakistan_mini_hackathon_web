'use strict';

export const PKR = (value, { decimals = 0 } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 'PKR 0';
  return `PKR ${new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(number)}`;
};

export const PKRCompact = (value) => {
  const number = Number(value) || 0;
  const abs = Math.abs(number);
  if (abs >= 10_000_000) return `PKR ${trim(number / 10_000_000)} crore`;
  if (abs >= 100_000) return `PKR ${trim(number / 100_000)} lakh`;
  if (abs >= 1_000) return `PKR ${trim(number / 1_000)}k`;
  return PKR(number);
};

function trim(number) {
  return Number(number.toFixed(2)).toString();
}

export const formatNumber = (value) =>
  new Intl.NumberFormat('en-PK').format(Number(value) || 0);

export const formatDate = (value) => {
  if (!value) return '—';
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)
    ? new Date(`${value.slice(0, 10)}T00:00:00Z`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi',
  }).format(date);
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi',
  }).format(date) + ' PKT';
};

export const relativeTime = (value) => {
  if (!value) return 'never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'never';
  const diffMs = date.getTime() - Date.now();
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const units = [
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
  ];
  for (const [unit, ms] of units) {
    if (Math.abs(diffMs) >= ms || unit === 'minute') {
      return formatter.format(Math.round(diffMs / ms), unit);
    }
  }
  return 'just now';
};

export const todayISO = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());

export const monthStart = (dateISO) => `${String(dateISO).slice(0, 7)}-01`;

export const addMonths = (monthISO, delta) => {
  const [year, month] = String(monthISO).slice(0, 7).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 10);
};

export const monthLabel = (monthISO) => {
  const date = new Date(`${String(monthISO).slice(0, 7)}-01T00:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long', year: 'numeric', timeZone: 'Asia/Karachi',
  }).format(date);
};

export const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Only http(s) URLs are allowed into href attributes. */
export const safeUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(String(value), window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
};

export const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

export const titleCase = (value) =>
  String(value || '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const debounce = (fn, wait = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
};

export const el = (html) => {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
};

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

export const fromForm = (form) => {
  const data = {};
  const entries = new FormData(form).entries();
  for (const [key, value] of entries) {
    const text = typeof value === 'string' ? value.trim() : value;
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      if (!Array.isArray(data[key])) data[key] = [data[key]];
      data[key].push(text);
    } else {
      data[key] = text;
    }
  }
  return data;
};

export const toNullable = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text === '' ? null : text;
};

export const groupBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
};

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const jobStatusVariant = (status) =>
  ({
    completed: 'success',
    partial: 'warning',
    failed: 'danger',
    running: 'info',
    pending: 'neutral',
    cancelled: 'neutral',
  })[status] || 'neutral';

export const classificationLabel = (classification) =>
  ({
    active_business: 'Active business listing',
    official_project: 'Official investment project',
    announced: 'Announced opportunity',
    researched: 'Researched business opportunity',
    historical: 'Historical opportunity',
  })[classification] || titleCase(classification);

export const scopeLabel = (scope) =>
  ({
    tehsil: 'Tehsil verified',
    district: 'District relevant',
    province: 'Province relevant',
    national: 'National opportunity',
  })[scope] || titleCase(scope);
