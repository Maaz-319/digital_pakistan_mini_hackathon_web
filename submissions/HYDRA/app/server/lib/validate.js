'use strict';

const { validation } = require('./errors');

function fail(field, message, value) {
  const details = { field, message };
  if (value !== undefined) details.value = value;
  throw validation(message, details);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function body(source) {
  if (!isPlainObject(source)) {
    throw validation('A JSON object body is required.');
  }
  return source;
}

function str(source, name, options = {}) {
  const {
    required = false,
    min = 0,
    max = 2000,
    pattern,
    patternMessage,
    enum: allowed,
    trim = true,
    lowercase = false,
    allowEmpty = false,
    fallback,
  } = options;
  let value = source ? source[name] : undefined;
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    if (required) fail(name, `${name} is required.`);
    return fallback !== undefined ? fallback : undefined;
  }
  if (typeof value !== 'string') fail(name, `${name} must be text.`);
  value = trim ? value.trim() : value;
  if (lowercase) value = value.toLowerCase();
  if (!allowEmpty && value === '') {
    if (required) fail(name, `${name} is required.`);
    return fallback !== undefined ? fallback : undefined;
  }
  if (value.length < min) fail(name, `${name} must be at least ${min} characters long.`);
  if (value.length > max) fail(name, `${name} must be at most ${max} characters long.`);
  if (pattern && !pattern.test(value)) fail(name, patternMessage || `${name} has an invalid format.`);
  if (allowed && !allowed.includes(value)) {
    fail(name, `${name} must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}

function strArray(source, name, options = {}) {
  const { required = false, maxItems = 100, itemMax = 200 } = options;
  const value = source ? source[name] : undefined;
  if (value === undefined || value === null) {
    if (required) fail(name, `${name} is required.`);
    return undefined;
  }
  if (!Array.isArray(value)) fail(name, `${name} must be a list.`);
  if (value.length > maxItems) fail(name, `${name} can contain at most ${maxItems} items.`);
  return value.map((item, index) => {
    if (typeof item !== 'string') fail(`${name}[${index}]`, 'Each item must be text.');
    const trimmed = item.trim();
    if (trimmed === '' || trimmed.length > itemMax) {
      fail(`${name}[${index}]`, `Each item must be 1-${itemMax} characters.`);
    }
    return trimmed;
  });
}

function num(source, name, options = {}) {
  const { required = false, min, max, integer = false, fallback } = options;
  const raw = source ? source[name] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    if (required) fail(name, `${name} is required.`);
    return fallback !== undefined ? fallback : undefined;
  }
  const value = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(value)) fail(name, `${name} must be a number.`);
  if (integer && !Number.isInteger(value)) fail(name, `${name} must be a whole number.`);
  if (min !== undefined && value < min) fail(name, `${name} must be at least ${min}.`);
  if (max !== undefined && value > max) fail(name, `${name} must be at most ${max}.`);
  return value;
}

/**
 * Validates a monetary amount and returns it as a decimal string so it can be
 * passed to PostgreSQL NUMERIC without floating point loss.
 */
function decimal(source, name, options = {}) {
  const { required = false, maxIntegerDigits = 12, decimals = 2, allowZero = false, fallback } = options;
  const raw = source ? source[name] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    if (required) fail(name, `${name} is required.`);
    return fallback !== undefined ? fallback : undefined;
  }
  const text = String(raw).trim().replace(/,/g, '');
  const pattern = new RegExp(`^\\d{1,${maxIntegerDigits}}(\\.\\d{1,${decimals}})?$`);
  if (!pattern.test(text)) {
    fail(name, `${name} must be a positive amount with at most ${decimals} decimal places.`);
  }
  const numeric = Number(text);
  if (numeric < 0 || (!allowZero && numeric === 0)) {
    fail(name, `${name} must be greater than zero.`);
  }
  return text;
}

function id(source, name, options = {}) {
  return num(source, name, { ...options, integer: true, min: 1 });
}

function bool(source, name, options = {}) {
  const { required = false, fallback } = options;
  const value = source ? source[name] : undefined;
  if (value === undefined || value === null || value === '') {
    if (required) fail(name, `${name} is required.`);
    return fallback;
  }
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  fail(name, `${name} must be true or false.`);
}

function date(source, name, options = {}) {
  const { required = false, fallback, min, max } = options;
  const value = source ? source[name] : undefined;
  if (value === undefined || value === null || value === '') {
    if (required) fail(name, `${name} is required.`);
    return fallback;
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(name, `${name} must be a date in YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(name, `${name} is not a valid calendar date.`);
  }
  if (min && value < min) fail(name, `${name} must be on or after ${min}.`);
  if (max && value > max) fail(name, `${name} must be on or before ${max}.`);
  return value;
}

function month(source, name, options = {}) {
  const value = date(source, name, options);
  if (value && !/^\d{4}-\d{2}-01$/.test(value)) {
    fail(name, `${name} must be the first day of a month (YYYY-MM-01).`);
  }
  return value;
}

function isoDate(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

module.exports = {
  body,
  str,
  strArray,
  num,
  decimal,
  id,
  bool,
  date,
  month,
  isoDate,
  isPlainObject,
};
