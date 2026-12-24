'use strict';

/**
 * Conservative money extraction.
 *
 * A figure is only returned when the text explicitly contains a PKR marker and
 * the surrounding context names a financial concept. The returned basis is the
 * exact excerpt, so every number can be traced back to its sentence.
 */

const MULTIPLIERS = {
  thousand: 1_000,
  lakh: 100_000,
  lac: 100_000,
  crore: 10_000_000,
  million: 1_000_000,
  billion: 1_000_000_000,
};

const CURRENCY = String.raw`(?:PKR|Rs\.?|₨|rupees?)`;
const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?`;
const MULTIPLIER = String.raw`(?:thousand|lakh|lac|crore|million|billion)`;

const RANGE_PATTERN = new RegExp(
  `${CURRENCY}\\s*(${NUMBER})\\s*(?:-|–|to)\\s*(${NUMBER})\\s*(${MULTIPLIER})?`,
  'gi'
);
const SINGLE_PATTERN = new RegExp(`${CURRENCY}\\s*(${NUMBER})\\s*(${MULTIPLIER})?`, 'gi');

function parseAmount(numberText, multiplierWord) {
  const base = Number(String(numberText).replace(/,/g, ''));
  if (!Number.isFinite(base)) return null;
  const multiplier = multiplierWord ? MULTIPLIERS[multiplierWord.toLowerCase()] : 1;
  if (multiplierWord && !multiplier) return null;
  const value = base * multiplier;
  return Number.isFinite(value) ? value : null;
}

function classifyContext(context) {
  const text = context.toLowerCase();
  if (/\b(machinery|tractor|harvester|thresher|transplanter|equipment|implement)\b/.test(text)) {
    return 'machinery_price';
  }
  if (/\bpayback|return period|recover(?:y|ed) (?:the )?investment\b/.test(text)) {
    return 'payback_months';
  }
  if (/\b(monthly|per month)\b/.test(text) && /\b(revenue|income|profit|earn)\b/.test(text)) {
    return 'monthly_revenue';
  }
  if (/\b(annual|yearly|per year)\b/.test(text) && /\b(revenue|income|profit|earn)\b/.test(text)) {
    return 'annual_profit';
  }
  if (/\boperating cost|running cost|working capital\b/.test(text)) {
    return 'operating_cost';
  }
  if (/\b(investment|invest|capital|cost|project|loan|financing|subsidy|grant|setup|establish)\b/.test(text)) {
    return 'capital';
  }
  return null;
}

function extractFinancialEstimates(text) {
  const source = String(text || '');
  const estimates = [];
  const consumed = [];

  function overlaps(start, end) {
    return consumed.some(([a, b]) => start < b && end > a);
  }

  RANGE_PATTERN.lastIndex = 0;
  let match;
  while ((match = RANGE_PATTERN.exec(source)) !== null) {
    const [raw, minText, maxText, multiplierWord] = match;
    const min = parseAmount(minText, multiplierWord);
    const max = parseAmount(maxText, multiplierWord);
    if (min === null || max === null || min > max) continue;
    const start = match.index;
    const end = start + raw.length;
    const context = source.slice(Math.max(0, start - 180), Math.min(source.length, end + 180));
    const estimateType = classifyContext(context);
    if (!estimateType) continue;
    consumed.push([start, end]);
    estimates.push({
      estimateType,
      amountMin: min,
      amountMax: max,
      currency: 'PKR',
      basis: context.replace(/\s+/g, ' ').trim(),
    });
  }

  SINGLE_PATTERN.lastIndex = 0;
  while ((match = SINGLE_PATTERN.exec(source)) !== null) {
    const [raw, numberText, multiplierWord] = match;
    const start = match.index;
    const end = start + raw.length;
    if (overlaps(start, end)) continue;
    const amount = parseAmount(numberText, multiplierWord);
    if (amount === null || amount <= 0) continue;
    const context = source.slice(Math.max(0, start - 180), Math.min(source.length, end + 180));
    const estimateType = classifyContext(context);
    if (!estimateType) continue;
    estimates.push({
      estimateType,
      amountMin: amount,
      amountMax: amount,
      currency: 'PKR',
      basis: context.replace(/\s+/g, ' ').trim(),
    });
  }

  // Keep at most one estimate per type (the first, most specific occurrence).
  const byType = new Map();
  for (const estimate of estimates) {
    if (!byType.has(estimate.estimateType)) byType.set(estimate.estimateType, estimate);
  }
  return [...byType.values()];
}

module.exports = { extractFinancialEstimates, parseAmount };
