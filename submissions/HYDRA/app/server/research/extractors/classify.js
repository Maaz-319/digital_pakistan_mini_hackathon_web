'use strict';

/**
 * Rule-based classification of a collected item.
 *
 * The rules are intentionally conservative: nothing becomes "active" merely
 * because it was found online. An item is only an active business when it uses
 * explicit active wording AND is recent. Old items become historical.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const PATTERNS = {
  announce:
    /\b(announc(?:ed|es|ing)|will (?:launch|start|establish|invest)|planned|planning|approved|mou|memorandum of understanding|tender|pc-?i|psdp|allocated|scheme|subsidy|proposed)\b/i,
  official:
    /\b(government|ministry|department|directorate|authority|commission|pc-?i|psdp|tender|scheme|subsidy|public sector)\b/i,
  active:
    /\b(available for rent|for sale|now open|operating|running|offers? (?:services?|rental)|dealer|established (?:in|since)? ?\d{4}|hire|rental service|custom services)\b/i,
  inactive:
    /\b(closed|shut down|completed|expired|ended|discontinued|former|was (?:established|launched))\b/i,
};

function classifyOpportunity({ title, text, publishedAt, sourceReliability }) {
  const haystack = `${title || ''} ${text || ''}`;
  const publishedDate = publishedAt ? new Date(publishedAt) : null;
  const validDate = publishedDate && !Number.isNaN(publishedDate.getTime());
  const ageDays = validDate ? (Date.now() - publishedDate.getTime()) / DAY_MS : null;

  let classification = 'researched';
  let status = 'unverified';

  if (ageDays !== null && ageDays > 730) {
    classification = 'historical';
    status = 'historical';
  } else if (PATTERNS.inactive.test(haystack) && !PATTERNS.active.test(haystack)) {
    classification = 'historical';
    status = 'historical';
  } else if (PATTERNS.active.test(haystack) && ageDays !== null && ageDays <= 180) {
    classification = 'active_business';
    status = 'active';
  } else if (PATTERNS.official.test(haystack) && PATTERNS.announce.test(haystack)) {
    classification = 'official_project';
    status = 'announced';
  } else if (PATTERNS.announce.test(haystack)) {
    classification = 'announced';
    status = 'announced';
  }

  // Explainable confidence heuristic; it is not a factual claim.
  let confidence = 0.4;
  if (sourceReliability === 'official') confidence += 0.2;
  if (sourceReliability === 'news') confidence += 0.1;
  if (validDate && ageDays !== null && ageDays <= 365) confidence += 0.1;
  if (classification === 'active_business') confidence += 0.1;
  confidence = Math.min(0.9, Math.round(confidence * 100) / 100);

  return {
    classification,
    status,
    confidence,
    ageDays: ageDays === null ? null : Math.round(ageDays),
    signals: {
      announce: PATTERNS.announce.test(haystack),
      official: PATTERNS.official.test(haystack),
      active: PATTERNS.active.test(haystack),
      inactive: PATTERNS.inactive.test(haystack),
    },
  };
}

module.exports = { classifyOpportunity };
