'use strict';

const config = require('../config');

/** Today's date (YYYY-MM-DD) in the configured application timezone. */
function todayISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function monthStart(dateISO) {
  return `${String(dateISO).slice(0, 7)}-01`;
}

function addMonths(monthISO, delta) {
  const [year, month] = String(monthISO).slice(0, 7).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return date.toISOString().slice(0, 10);
}

function currentMonth() {
  return monthStart(todayISO());
}

/** Default reporting range: from the start of the current month to today. */
function defaultRange(from, to) {
  const end = to || todayISO();
  return { from: from || monthStart(end), to: end };
}

module.exports = { todayISO, monthStart, addMonths, currentMonth, defaultRange };
