'use strict';

const Parser = require('rss-parser');
const cheerio = require('cheerio');
const config = require('../config');
const { fetchUrl } = require('./source-fetcher');
const { stripHtml, truncate, canonicalUrl } = require('./extractors/text');

const parser = new Parser();

function getPath(value, path) {
  if (!path) return value;
  let current = value;
  for (const part of String(path).split('.')) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

function normalizeDate(value) {
  if (value === undefined || value === null || value === '') return null;
  let date;
  if (typeof value === 'number' || /^\d{10,13}$/.test(String(value))) {
    const numeric = Number(value);
    date = new Date(numeric > 1e12 ? numeric : numeric * 1000);
  } else {
    date = new Date(value);
  }
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeItem({ title, url, publishedAt, summary }, baseUrl) {
  const canonical = url ? canonicalUrl(url, baseUrl) : null;
  if (!canonical) return null;
  return {
    title: truncate(stripHtml(title || ''), 300) || null,
    url: canonical,
    publishedAt: normalizeDate(publishedAt),
    summary: truncate(stripHtml(summary || ''), 4000),
  };
}

function dedupeItems(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (!item || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

async function collectRss(source) {
  const response = await fetchUrl(source.base_url, { accept: 'application/rss+xml,application/xml,text/xml' });
  const feed = await parser.parseString(response.body);
  const maxItems = Number(source.config?.maxItems) || 50;
  return dedupeItems(
    (feed.items || [])
      .slice(0, maxItems)
      .map((item) =>
        normalizeItem(
          {
            title: item.title,
            url: item.link,
            publishedAt: item.isoDate || item.pubDate,
            summary: item.contentSnippet || item.content || item.summary,
          },
          response.url
        )
      )
  );
}

async function collectJsonApi(source) {
  const endpoint = source.config?.endpoint || source.base_url;
  const response = await fetchUrl(endpoint, { accept: 'application/json' });
  const payload = JSON.parse(response.body);
  const itemsPath = source.config?.itemsPath;
  const rawItems = getPath(payload, itemsPath);
  if (!Array.isArray(rawItems)) {
    throw new Error(`JSON source "${source.key}" did not return a list at itemsPath "${itemsPath || '(root)'}".`);
  }
  const fields = {
    url: 'url',
    title: 'title',
    publishedAt: 'publishedAt',
    summary: 'summary',
    ...(source.config?.fields || {}),
  };
  const maxItems = Number(source.config?.maxItems) || 50;
  return dedupeItems(
    rawItems.slice(0, maxItems).map((raw) =>
      normalizeItem(
        {
          title: getPath(raw, fields.title),
          url: getPath(raw, fields.url),
          publishedAt: getPath(raw, fields.publishedAt),
          summary: getPath(raw, fields.summary),
        },
        response.url
      )
    )
  );
}

async function collectHtml(source) {
  const response = await fetchUrl(source.base_url);
  const $ = cheerio.load(response.body);
  const cfg = source.config || {};
  if (!cfg.itemSelector) {
    throw new Error(`HTML source "${source.key}" needs config.itemSelector.`);
  }
  const maxItems = Number(cfg.maxItems) || 50;
  const items = [];

  $(cfg.itemSelector)
    .slice(0, maxItems)
    .each((_, element) => {
      const node = $(element);
      const linkNode = cfg.linkSelector ? node.find(cfg.linkSelector).first() : node.find('a').first();
      const href = linkNode.attr('href');
      const titleNode = cfg.titleSelector ? node.find(cfg.titleSelector).first() : linkNode;
      const title = titleNode.text().trim() || linkNode.text().trim();
      const dateNode = cfg.dateSelector ? node.find(cfg.dateSelector).first() : node.find('time').first();
      const dateText =
        (cfg.dateAttribute && dateNode.attr(cfg.dateAttribute)) ||
        dateNode.attr('datetime') ||
        dateNode.text().trim();
      const summary = cfg.summarySelector ? node.find(cfg.summarySelector).first().text().trim() : '';
      items.push(
        normalizeItem(
          { title, url: href, publishedAt: dateText || null, summary },
          response.url
        )
      );
    });

  return dedupeItems(items);
}

/**
 * Search-provider collection. Only the Brave Search API is implemented; any
 * other provider is reported as unsupported instead of silently faking data.
 */
async function searchWeb({ source, query, count = 10 }) {
  const provider = config.research.searchProvider;
  if (!provider) {
    throw new Error('SEARCH_PROVIDER is not configured.');
  }
  if (provider !== 'brave') {
    throw new Error(`Search provider "${provider}" is not implemented. Supported: brave.`);
  }
  if (!config.research.searchApiKey) {
    throw new Error('SEARCH_API_KEY is not configured.');
  }

  const endpoint = new URL(
    config.research.searchEndpoint ||
      source.config?.endpoint ||
      source.base_url ||
      'https://api.search.brave.com/res/v1/web/search'
  );
  endpoint.searchParams.set('q', query);
  endpoint.searchParams.set('count', String(Math.min(Math.max(count, 1), 20)));
  endpoint.searchParams.set('text_decorations', 'false');

  const response = await fetchUrl(endpoint.toString(), {
    accept: 'application/json',
    headers: { 'X-Subscription-Token': config.research.searchApiKey },
    retries: 1,
  });
  const payload = JSON.parse(response.body);
  const results = payload?.web?.results || [];
  return dedupeItems(
    results.map((result) =>
      normalizeItem(
        {
          title: result.title,
          url: result.url,
          // Brave gives relative "age" strings, not verified dates. Never
          // convert those into a publication date.
          publishedAt: null,
          summary: result.description,
        },
        response.url
      )
    )
  );
}

/** Collects article-like items for a non-search source. */
async function collectSourceItems(source) {
  switch (source.source_type) {
    case 'rss':
      return collectRss(source);
    case 'json_api':
      return collectJsonApi(source);
    case 'html':
      return collectHtml(source);
    case 'search_provider':
      return [];
    case 'manual':
      return [];
    default:
      throw new Error(`Unsupported source type "${source.source_type}".`);
  }
}

module.exports = { collectSourceItems, searchWeb, normalizeDate, getPath };
