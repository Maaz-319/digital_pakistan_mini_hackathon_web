'use strict';

const config = require('../config');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch a URL with a timeout and bounded retries. Retries only for network
 * errors and 5xx/429 responses; a 404 is not retried.
 */
async function fetchUrl(url, options = {}) {
  const timeoutMs = options.timeoutMs || config.research.fetchTimeoutMs;
  const retries = options.retries ?? config.research.fetchRetries;
  const headers = {
    'User-Agent': config.research.userAgent,
    Accept: options.accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.5',
    ...(options.headers || {}),
  };

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        redirect: 'follow',
        headers,
      });
      const body = await response.text();
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} from ${url}`);
        error.status = response.status;
        error.retryable = response.status >= 500 || response.status === 429;
        throw error;
      }
      return {
        url: response.url || url,
        status: response.status,
        contentType: response.headers.get('content-type') || '',
        body,
      };
    } catch (error) {
      lastError = error;
      const retryable = error.retryable !== false && error.name !== 'AbortError';
      if (attempt < retries && retryable) {
        await sleep(500 * 2 ** attempt);
        continue;
      }
      if (error.name === 'AbortError') {
        lastError = new Error(`Request timed out after ${timeoutMs}ms: ${url}`);
      }
      break;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Could not fetch ${url}: ${lastError ? lastError.message : 'unknown error'}`);
}

module.exports = { fetchUrl, sleep };
