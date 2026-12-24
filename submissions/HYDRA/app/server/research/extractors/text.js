'use strict';

const crypto = require('node:crypto');

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|ref$|source$)/i;

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max = 4000) {
  const value = String(text || '');
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function canonicalUrl(raw, base) {
  let url;
  try {
    url = new URL(raw, base);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol)) return null;
  url.hash = '';
  const keys = [...url.searchParams.keys()];
  for (const key of keys) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  url.host = url.host.toLowerCase();
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
  return url.toString();
}

function excerptAround(text, index, length, radius = 160) {
  const start = Math.max(0, index - radius);
  const end = Math.min(length, index + length + radius);
  return String(text).slice(start, end).replace(/\s+/g, ' ').trim();
}

/** Absolute URL helper that returns null instead of throwing. */
function absoluteUrl(raw, base) {
  try {
    return new URL(raw, base).toString();
  } catch {
    return null;
  }
}

module.exports = {
  sha256,
  stripHtml,
  truncate,
  slugify,
  normalizeTitle,
  canonicalUrl,
  excerptAround,
  absoluteUrl,
};
