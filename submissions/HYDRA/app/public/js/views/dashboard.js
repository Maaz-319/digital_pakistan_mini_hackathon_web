'use strict';

import { api, errorMessage } from '../api.js';
import { store } from '../store.js';
import { districts, provinces } from '../geo.js';
import { donutChart, groupedBarChart, lineChart } from '../charts.js';
import {
  alertBox,
  badge,
  emptyState,
  icon,
  progressBar,
  sourceLink,
} from '../ui.js';
import {
  PKR,
  PKRCompact,
  escapeHtml,
  formatDate,
  monthLabel,
  scopeLabel,
  classificationLabel,
} from '../utils.js';

const monthShort = (monthISO) => {
  const date = new Date(`${String(monthISO).slice(0, 7)}-01T00:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Karachi' }).format(date);
};

const shortDate = (dateISO) => {
  const date = new Date(`${String(dateISO).slice(0, 10)}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Karachi' }).format(date);
};

const todayLabel = () =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi',
  }).format(new Date());

const hasValue = (value) => value !== null && value !== undefined && value !== '';

const loadingRow = (text) =>
  `<div class="loading-row"><span class="spinner spinner-dark" aria-hidden="true"></span><span>${escapeHtml(text)}</span></div>`;

const flagSvg = `<span class="pk-flag" aria-hidden="true">
  <svg viewBox="0 0 30 20" focusable="false"><rect width="30" height="20" fill="#01411c"/><rect width="7.5" height="20" fill="#ffffff"/><circle cx="17.5" cy="10" r="4.6" fill="#ffffff"/><circle cx="19" cy="9.3" r="4" fill="#01411c"/><path d="m21.8 7.6.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z" fill="#ffffff"/></svg>
</span>`;

// ---------------------------------------------------------------------------
// Decorative illustrations (static art only; never business data)
// ---------------------------------------------------------------------------

function heroArtSvg() {
  return `<svg viewBox="0 0 520 260" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="hero-field-a" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a7e39a"/><stop offset="1" stop-color="#67bf76"/>
      </linearGradient>
      <linearGradient id="hero-field-b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#4cbb55"/><stop offset="1" stop-color="#1f7a3a"/>
      </linearGradient>
      <linearGradient id="hero-field-c" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1f7a3a"/><stop offset="1" stop-color="#0c3f22"/>
      </linearGradient>
    </defs>
    <circle cx="404" cy="52" r="28" fill="#f7d45c"/>
    <circle cx="404" cy="52" r="44" fill="#f7d45c" opacity="0.18"/>
    <g fill="#ffffff" opacity="0.6">
      <ellipse cx="300" cy="46" rx="32" ry="9"/><ellipse cx="330" cy="52" rx="24" ry="7"/>
      <ellipse cx="468" cy="72" rx="28" ry="8"/><ellipse cx="446" cy="78" rx="20" ry="6"/>
    </g>
    <path d="M228 176c44-34 86-42 128-24 38 16 86 14 164-14v60H228Z" fill="#9bd8a6" opacity="0.5"/>
    <g fill="#1f7a45" opacity="0.38">
      <rect x="308" y="120" width="40" height="58" rx="4"/>
      <path d="M328 104c12 0 21 8 21 16h-42c0-8 9-16 21-16Z"/>
      <rect x="325" y="90" width="6" height="16" rx="2"/>
      <rect x="364" y="100" width="9" height="78" rx="3"/>
      <path d="M368.5 84l6 16h-12Z"/>
      <rect x="359" y="128" width="19" height="4" rx="2"/>
      <rect x="360" y="112" width="17" height="4" rx="2"/>
      <rect x="266" y="146" width="30" height="32" rx="3"/>
      <path d="M281 134c9 0 15 6 15 12h-30c0-6 6-12 15-12Z"/>
    </g>
    <path d="M112 184c96-24 208-22 408-2v78H112Z" fill="url(#hero-field-a)" opacity="0.8"/>
    <path d="M164 202c94-16 194-14 356 6v52H164Z" fill="url(#hero-field-b)" opacity="0.9"/>
    <path d="M218 224c84-10 172-8 302 8v28H218Z" fill="url(#hero-field-c)"/>
    <g stroke="#0c3f22" opacity="0.28" stroke-width="1.4" fill="none" stroke-linecap="round">
      <path d="M236 242c72-10 144-8 266 4"/><path d="M258 231c62-8 124-6 226 2"/>
      <path d="M204 214c64-10 130-8 232 6"/><path d="M282 204c48-6 96-5 174 2"/>
    </g>
    <g transform="translate(318 148)">
      <rect x="52" y="-8" width="5" height="18" rx="2" fill="#0f5132"/>
      <path d="M22 19V7c0-4 3-7 7-7h20c4 0 7 3 8 7l3 12Z" fill="#1f7a45"/>
      <rect x="30" y="5" width="20" height="11" rx="2" fill="#d9f5dc"/>
      <rect x="4" y="19" width="76" height="22" rx="6" fill="#0f5132"/>
      <rect x="64" y="23" width="20" height="10" rx="4" fill="#176038"/>
      <circle cx="74" cy="31" r="3" fill="#f7d45c"/>
      <circle cx="24" cy="44" r="15" fill="#082f1a" stroke="#67bf76" stroke-width="4"/>
      <circle cx="24" cy="44" r="5" fill="#67bf76"/>
      <circle cx="70" cy="46" r="10" fill="#082f1a" stroke="#67bf76" stroke-width="3"/>
      <circle cx="70" cy="46" r="3.4" fill="#67bf76"/>
    </g>
    <g fill="#f7d45c" stroke="#e0a51c" stroke-width="1.2">
      <path d="M470 246c0-34 4-58 10-80" fill="none" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="468" cy="160" rx="5" ry="11" transform="rotate(-24 468 160)"/>
      <ellipse cx="484" cy="156" rx="5" ry="11" transform="rotate(22 484 156)"/>
      <ellipse cx="467" cy="178" rx="5" ry="10" transform="rotate(-24 467 178)"/>
      <ellipse cx="485" cy="174" rx="5" ry="10" transform="rotate(22 485 174)"/>
      <path d="M496 248c0-26 3-44 8-62" fill="none" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="494" cy="184" rx="4" ry="9" transform="rotate(-24 494 184)"/>
      <ellipse cx="507" cy="181" rx="4" ry="9" transform="rotate(22 507 181)"/>
    </g>
  </svg>`;
}

function tractorArtSvg() {
  return `<svg viewBox="0 0 420 128" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <circle cx="352" cy="30" r="17" fill="#f7d45c"/>
    <circle cx="352" cy="30" r="28" fill="#f7d45c" opacity="0.2"/>
    <g fill="#ffffff" opacity="0.6">
      <ellipse cx="252" cy="30" rx="28" ry="8"/><ellipse cx="278" cy="35" rx="20" ry="6"/>
    </g>
    <path d="M0 74c70-22 138-26 210-8 64 16 136 10 210-14v76H0Z" fill="#8fd694" opacity="0.75"/>
    <path d="M0 96c82-16 168-14 250 4 58 13 116 10 170-4v32H0Z" fill="#2f9e44"/>
    <path d="M0 116c94-8 196-4 420 8v4H0Z" fill="#145a2e"/>
    <g stroke="#0c3f22" opacity="0.25" stroke-width="1.2" fill="none" stroke-linecap="round">
      <path d="M26 108c52-8 104-8 158 0"/><path d="M250 108c46-6 92-4 142 4"/>
    </g>
    <g transform="translate(226 44)">
      <rect x="60" y="-12" width="5" height="20" rx="2" fill="#0f5132"/>
      <path d="M26 28V12c0-5 4-9 9-9h24c5 0 9 4 10 9l4 16Z" fill="#1f7a45"/>
      <rect x="36" y="8" width="24" height="14" rx="2.5" fill="#e6f6e7"/>
      <rect x="4" y="28" width="92" height="27" rx="7" fill="#0f5132"/>
      <rect x="78" y="33" width="24" height="12" rx="5" fill="#176038"/>
      <circle cx="90" cy="44" r="3.6" fill="#f7d45c"/>
      <circle cx="28" cy="58" r="18" fill="#082f1a" stroke="#67bf76" stroke-width="4.6"/>
      <circle cx="28" cy="58" r="6" fill="#67bf76"/>
      <circle cx="84" cy="61" r="12" fill="#082f1a" stroke="#67bf76" stroke-width="3.6"/>
      <circle cx="84" cy="61" r="4" fill="#67bf76"/>
    </g>
    <g fill="#f7d45c" stroke="#e0a51c" stroke-width="1.2">
      <path d="M402 122c0-24 3-40 8-56" fill="none" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="400" cy="74" rx="4.6" ry="10" transform="rotate(-24 400 74)"/>
      <ellipse cx="413" cy="71" rx="4.6" ry="10" transform="rotate(22 413 71)"/>
      <ellipse cx="399" cy="90" rx="4.2" ry="9" transform="rotate(-24 399 90)"/>
      <ellipse cx="414" cy="87" rx="4.2" ry="9" transform="rotate(22 414 87)"/>
    </g>
  </svg>`;
}

function quoteArtSvg() {
  return `<svg viewBox="0 0 200 170" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="quote-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f7d45c"/><stop offset="1" stop-color="#e0a51c"/>
      </linearGradient>
    </defs>
    <circle cx="128" cy="60" r="34" fill="none" stroke="#f7d45c" stroke-width="10" opacity="0.85" stroke-dasharray="150 80" transform="rotate(-40 128 60)"/>
    <path d="m148 46 5 11 12 1.5-9 8.5 2.4 12-10.4-6.2-10.4 6.2 2.4-12-9-8.5 12-1.5Z" fill="#f7d45c" opacity="0.9"/>
    <g stroke="#e6f6e7" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.9">
      <path d="M58 164c2-38 10-70 26-102"/><path d="M82 164c4-32 12-58 26-84"/><path d="M104 164c2-24 8-44 18-64"/>
    </g>
    <g fill="url(#quote-gold)">
      <ellipse cx="80" cy="74" rx="7" ry="15" transform="rotate(-26 80 74)"/>
      <ellipse cx="98" cy="72" rx="7" ry="15" transform="rotate(24 98 72)"/>
      <ellipse cx="78" cy="98" rx="6.4" ry="14" transform="rotate(-26 78 98)"/>
      <ellipse cx="100" cy="96" rx="6.4" ry="14" transform="rotate(24 100 96)"/>
      <ellipse cx="104" cy="90" rx="6" ry="13" transform="rotate(-24 104 90)"/>
      <ellipse cx="120" cy="89" rx="6" ry="13" transform="rotate(24 120 89)"/>
      <ellipse cx="124" cy="106" rx="5.4" ry="12" transform="rotate(-24 124 106)"/>
      <ellipse cx="138" cy="104" rx="5.4" ry="12" transform="rotate(24 138 104)"/>
    </g>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Hero banner
// ---------------------------------------------------------------------------

function heroHtml() {
  return `<header class="dash-hero">
    <div class="hero-art" aria-hidden="true">${heroArtSvg()}</div>
    <div class="dash-hero-copy">
      <span class="hero-flag">
        ${flagSvg}
        <span>Digital Pakistan <span class="flag-divider">|</span> Quaid's Vision, Our Mission</span>
      </span>
      <h1 class="hero-title">Welcome back, ${escapeHtml(store.user.displayName)}.</h1>
      <p class="hero-sub">Pakistan Agricultural &amp; Financial Intelligence</p>
      <p class="hero-tag">Empowering Farmers. Building a Self-Reliant Pakistan.</p>
      <div class="hero-meta">
        <span class="hero-chip">${icon('calendar', 14)} ${escapeHtml(todayLabel())}</span>
        <span class="hero-chip">${icon('shield', 14)} Real records only · nothing pre-filled</span>
      </div>
    </div>
  </header>`;
}

// ---------------------------------------------------------------------------
// KPI row from real Dehat figures
// ---------------------------------------------------------------------------

function kpiRow(farm) {
  if (!farm) {
    return `<div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-icon kpi-icon-green">${icon('leaf', 26)}</div><div class="kpi-copy"><span class="kpi-label">Total Farms</span><span class="kpi-value">—</span><span class="kpi-meta">Farm records unavailable</span></div></div>
      <div class="kpi-card"><div class="kpi-icon kpi-icon-gold">${icon('wallet', 26)}</div><div class="kpi-copy"><span class="kpi-label">Total Expenses</span><span class="kpi-value">—</span><span class="kpi-meta">Farm records unavailable</span></div></div>
      <div class="kpi-card"><div class="kpi-icon kpi-icon-teal">${icon('bank', 26)}</div><div class="kpi-copy"><span class="kpi-label">Total Revenue</span><span class="kpi-value">—</span><span class="kpi-meta">Farm records unavailable</span></div></div>
      <div class="kpi-card"><div class="kpi-icon kpi-icon-rose">${icon('chart', 26)}</div><div class="kpi-copy"><span class="kpi-label">Net Profit</span><span class="kpi-value">—</span><span class="kpi-meta">Farm records unavailable</span></div></div>
    </div>`;
  }

  const hasData = Boolean(farm.hasData);
  const crops = Number(farm.crops) || 0;
  const sales = Number(farm.sales) || 0;
  const received = Number(farm.received) || 0;
  const outstanding = Number(farm.outstanding) || 0;
  const netProfit = Number(farm.netProfit) || 0;

  const farmValue = hasData ? (Number(farm.farms) || 0).toLocaleString('en-PK') : '0';
  const expensesValue = PKR(hasData ? farm.expenses : 0);
  const revenueValue = PKR(hasData ? sales : 0);
  const profitValue = PKR(hasData ? netProfit : 0);

  const receivedPill = hasData && sales > 0 && received > 0
    ? `<span class="kpi-pill">${Math.round((received / sales) * 100)}% received</span>`
    : '';
  const outstandingPill = hasData && outstanding > 0
    ? `<span class="kpi-pill is-warn">${PKRCompact(outstanding)} outstanding</span>`
    : '';
  const cropsPill = hasData && crops > 0
    ? `<span class="kpi-pill">${crops} crop${crops === 1 ? '' : 's'}</span>`
    : '';

  return `<div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-icon kpi-icon-green">${icon('leaf', 26)}</div>
      <div class="kpi-copy">
        <span class="kpi-label">Total Farms</span>
        <div class="kpi-value-row"><span class="kpi-value">${farmValue}</span>${cropsPill}</div>
        <span class="kpi-meta">${hasData
          ? `${Number(farm.land_area_acres || 0).toLocaleString('en-PK')} acres recorded`
          : 'No farms or crops recorded yet'}</span>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon kpi-icon-gold">${icon('wallet', 26)}</div>
      <div class="kpi-copy">
        <span class="kpi-label">Total Expenses</span>
        <div class="kpi-value-row"><span class="kpi-value">${expensesValue}</span></div>
        <span class="kpi-meta">${hasData ? 'Recorded farm expenses across all crops' : 'Add farm costs to see them here'}</span>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon kpi-icon-teal">${icon('bank', 26)}</div>
      <div class="kpi-copy">
        <span class="kpi-label">Total Revenue</span>
        <div class="kpi-value-row"><span class="kpi-value">${revenueValue}</span>${receivedPill}</div>
        <span class="kpi-meta">${hasData ? `Cash received ${PKR(received)}` : 'Record crop sales to see revenue here'}${
          outstandingPill ? ` · ${outstandingPill}` : ''
        }</span>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon kpi-icon-rose">${icon('chart', 26)}</div>
      <div class="kpi-copy">
        <span class="kpi-label">Net Profit</span>
        <div class="kpi-value-row"><span class="kpi-value ${netProfit < 0 ? 'is-negative' : ''}">${profitValue}</span></div>
        <span class="kpi-meta">${hasData ? 'Recorded sales minus recorded farm expenses' : 'No farm records yet'}</span>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Mandi Rates Overview (filters, table and honest price history)
// ---------------------------------------------------------------------------

function mandiCardHtml(mandi, crops) {
  if (!mandi) {
    return `<section class="card dash-mandi">
      <div class="card-head"><h2><span class="head-icon">${icon('mandi', 18)}</span> Mandi Rates Overview</h2></div>
      <div class="card-body">${alertBox('warning', 'Mandi prices could not be loaded right now.')}</div>
    </section>`;
  }
  if (!mandi.hasData) {
    return `<section class="card dash-mandi">
      <div class="card-head"><h2><span class="head-icon">${icon('mandi', 18)}</span> Mandi Rates Overview</h2>
        <a class="link-more" href="#/mandi">Open Mandi Rates &rarr;</a></div>
      <div class="card-body">${emptyState({
        iconName: 'mandi',
        title: 'No verified mandi price data available yet.',
        message: 'Verified wholesale prices appear here after research sources are configured and a collection cycle stores records.',
        actionHtml: '<a class="btn btn-secondary btn-sm" href="#/mandi">Open Mandi Rates</a>',
      })}</div>
    </section>`;
  }

  const cropOptions = (crops || [])
    .map((crop) => `<option value="${escapeHtml(crop.crop_slug)}">${escapeHtml(crop.crop_name)} (${crop.records})</option>`)
    .join('');

  return `<section class="card dash-mandi">
    <div class="card-head">
      <h2><span class="head-icon">${icon('mandi', 18)}</span> Mandi Rates Overview</h2>
      <a class="link-more" href="#/mandi">All mandi rates &rarr;</a>
    </div>
    <div class="dash-mandi-filters" role="group" aria-label="Filter mandi prices">
      <select class="select select-pill" id="dash-crop" aria-label="Filter mandi prices by crop">
        <option value="">All crops</option>${cropOptions}
      </select>
      <select class="select select-pill" id="dash-province" aria-label="Filter mandi prices by province">
        <option value="">All provinces</option>
      </select>
      <select class="select select-pill" id="dash-district" aria-label="Filter mandi prices by district" disabled>
        <option value="">All districts</option>
      </select>
    </div>
    <div id="dash-mandi-body"></div>
    <div class="dash-mandi-foot">
      <div class="dash-trend" id="dash-mandi-trend"></div>
      <a class="btn btn-secondary" href="#/mandi">${icon('chart', 15)} Open Mandi Rates</a>
    </div>
  </section>`;
}

function priceCellText(price) {
  const modal = hasValue(price.price_modal) ? Number(price.price_modal) : null;
  const min = hasValue(price.price_min) ? Number(price.price_min) : null;
  const max = hasValue(price.price_max) ? Number(price.price_max) : null;
  if (modal !== null && Number.isFinite(modal)) return PKR(modal);
  if (min !== null && max !== null && min === max) return PKR(min);
  if (min !== null && max === null) return PKR(min);
  if (max !== null && min === null) return PKR(max);
  return '—';
}

function mandiRowsHtml(items) {
  const rows = items.map((price, index) => {
    const min = hasValue(price.price_min) ? PKR(price.price_min) : '—';
    const max = hasValue(price.price_max) ? PKR(price.price_max) : '—';
    return `<tr>
      <td>
        <div class="crop-cell">
          <span class="crop-chip crop-chip-${(index % 4) + 1}" aria-hidden="true">${icon('wheat', 15)}</span>
          <div class="grow">
            <div class="crop-name">${escapeHtml(price.crop_name)}</div>
            <div class="price-unit">per ${escapeHtml(price.unit)}${price.quality ? ` · ${escapeHtml(price.quality)}` : ''} · ${escapeHtml(price.market_name)}</div>
          </div>
        </div>
      </td>
      <td class="cell-amount">${escapeHtml(priceCellText(price))}</td>
      <td class="range-text text-right">${escapeHtml(min)} – ${escapeHtml(max)}</td>
      <td>
        <div class="dash-date">${escapeHtml(formatDate(price.reported_on))}</div>
        ${price.isStale ? badge(`Stale · ${price.ageDays}d`, 'warning') : ''}
      </td>
      <td><div class="dash-source">${sourceLink(price.source_url, price.source_name || 'Source')}</div></td>
    </tr>`;
  }).join('');

  return `<div class="dash-table">
    <table class="data-table">
      <thead><tr>
        <th>Commodity</th>
        <th class="text-right">Latest Price</th>
        <th class="text-right">Min – Max</th>
        <th>Date</th>
        <th>Source</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
  <p class="dash-mandi-note tiny muted">Showing the latest verified observation per crop. Older observations are flagged stale, never presented as today's rate.</p>`;
}

function trendNoteHtml(title, message) {
  return `<div class="trend-panel">
    <div class="trend-icon">${icon('chart', 18)}</div>
    <div class="trend-copy"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Dehat Investment Explorer feature card
// ---------------------------------------------------------------------------

function opportunityLocationText(featured) {
  const locations = featured?.locations || [];
  if (!locations.length) return null;
  const first = locations[0];
  const parts = [first.tehsil_name, first.district_name, first.province_name].filter(Boolean);
  const label = parts.length ? parts.join(', ') : 'Pakistan (national)';
  return locations.length > 1 ? `${label} +${locations.length - 1} more` : label;
}

function explorerCardHtml(opps, featured) {
  if (!opps) {
    return `<section class="card dash-explorer">
      <div class="opp-art" aria-hidden="true">${tractorArtSvg()}</div>
      <h2 class="dash-explorer-title">Dehat Investment Explorer</h2>
      ${alertBox('warning', 'Investment opportunities could not be loaded right now.')}
      <a class="btn btn-block" href="#/explorer">Open Investment Explorer</a>
    </section>`;
  }

  const items = opps.items || [];
  if (items.length === 0) {
    return `<section class="card dash-explorer">
      <div class="opp-art" aria-hidden="true">${tractorArtSvg()}</div>
      <div class="dash-explorer-head">
        <h2 class="dash-explorer-title">Dehat Investment Explorer</h2>
        ${badge('Evidence-based', 'brand')}
      </div>
      ${emptyState({
        iconName: 'compass',
        title: 'NO DOCUMENTED AGRICULTURAL INVESTMENT OPPORTUNITY FOUND',
        message: 'HYDRA will continue monitoring configured sources. Opportunities appear here only when backed by collected, stored evidence.',
        capsTitle: true,
      })}
      <a class="btn btn-block" href="#/explorer">Explore Investment Opportunities &rarr;</a>
    </section>`;
  }

  const item = items[0];
  const estimate = (featured?.financialEstimates || [])[0];
  let capitalText = 'Not verified';
  if (estimate && hasValue(estimate.amount_min)) {
    const min = Number(estimate.amount_min);
    const max = hasValue(estimate.amount_max) ? Number(estimate.amount_max) : min;
    capitalText = min === max ? PKRCompact(min) : `${PKRCompact(min)} – ${PKRCompact(max)}`;
  }
  const locationText = opportunityLocationText(featured) || 'Location not recorded';
  const summary = featured?.summary || '';
  const more = items.slice(1, 4);

  return `<section class="card dash-explorer">
    <div class="opp-art" aria-hidden="true">${tractorArtSvg()}</div>
    <div class="dash-explorer-head">
      <h2 class="dash-explorer-title">Dehat Investment Explorer</h2>
      ${badge('Evidence-based', 'brand')}
    </div>
    <div class="opp-feature">
      <div class="opp-feature-badges">
        ${badge(scopeLabel(item.coverage_level), item.coverage_level === 'tehsil' ? 'brand' : 'neutral')}
        ${badge(classificationLabel(item.classification), 'gold')}
      </div>
      <h3 class="opp-feature-title">${escapeHtml(item.title)}</h3>
      ${summary ? `<p class="opp-feature-summary">${escapeHtml(summary)}</p>` : ''}
      <div class="opp-facts">
        <div class="opp-fact">
          <span class="opp-fact-icon" aria-hidden="true">${icon('bank', 15)}</span>
          <div><span>Documented capital</span><strong>${escapeHtml(capitalText)}</strong></div>
        </div>
        <div class="opp-fact">
          <span class="opp-fact-icon" aria-hidden="true">${icon('compass', 15)}</span>
          <div><span>Recorded location</span><strong>${escapeHtml(locationText)}</strong></div>
        </div>
      </div>
      <div class="opp-card-meta">
        ${item.category_name ? `<span>${icon('filter', 12)} ${escapeHtml(item.category_name)}</span>` : ''}
        <span>${icon('calendar', 12)} ${item.published_at ? `Published ${escapeHtml(formatDate(item.published_at))}` : 'Publication date not recorded'}</span>
        <span>${icon('user', 12)} ${escapeHtml(item.source_name || 'Source')}</span>
        <span>${sourceLink(item.source_url, 'Original source')}</span>
      </div>
    </div>
    ${more.length ? `<ul class="opp-more">${more.map((other) => `<li>
      ${badge(scopeLabel(other.coverage_level), other.coverage_level === 'tehsil' ? 'brand' : 'neutral')}
      <a href="#/explorer" title="${escapeHtml(other.title)}">${escapeHtml(other.title)}</a>
    </li>`).join('')}</ul>` : ''}
    <a class="btn btn-block" href="#/explorer">Explore Investment Opportunities &rarr;</a>
  </section>`;
}

// ---------------------------------------------------------------------------
// Personal finance: real cash-flow chart and budget watch
// ---------------------------------------------------------------------------

function financeSection(fin) {
  if (!fin) {
    return `<section class="card section-gap"><div class="card-body">${alertBox('warning', 'Personal finance records could not be loaded right now.')}</div></section>`;
  }
  if (!fin.summary.hasData) {
    return `<section class="card section-gap">
      <div class="card-head"><h2><span class="head-icon">${icon('wallet', 18)}</span> Personal Finance</h2>
        <a class="link-more" href="#/finance">Open Personal Finance &rarr;</a></div>
      <div class="card-body">${emptyState({
        iconName: 'wallet',
        title: 'No personal finance records yet.',
        message: 'Your income, expenses and budgets will appear here once you record them.',
        actionHtml: '<a class="btn btn-secondary btn-sm" href="#/finance">Open Personal Finance</a>',
      })}</div>
    </section>`;
  }

  const series = fin.monthlySeries?.items || [];
  const groups = series.map((row) => ({
    label: monthShort(row.month),
    values: [Number(row.income), Number(row.expenses)],
  }));
  const chart = groupedBarChart({
    groups,
    series: [
      { name: 'Income', color: '#1f7a3a' },
      { name: 'Expenses', color: '#f4c430' },
    ],
    height: 220,
    ariaLabel: 'Income and expenses by month',
    formatValue: PKRCompact,
  });

  const summaryStrip = `<div class="fin-summary-strip">
    <div><span>Income this period</span><strong>${PKR(fin.summary.income)}</strong></div>
    <div><span>Expenses this period</span><strong>${PKR(fin.summary.expenses)}</strong></div>
    <div><span>Savings</span><strong class="${Number(fin.summary.savings) < 0 ? 'text-danger' : ''}">${PKR(fin.summary.savings)}</strong></div>
  </div>`;

  const budgets = fin.budgetsThisMonth || [];
  const budgetBody = budgets.length
    ? `<ul class="budget-list">${budgets
        .map((budget) => {
          const name = budget.category_id ? budget.category_name : 'Overall budget';
          const overspent = Boolean(budget.isOverspent);
          return `<li class="budget-item">
            <div class="row row-between">
              <span class="strong small">${escapeHtml(name || 'Budget')}</span>
              <span class="small num ${overspent ? 'text-danger' : 'muted'}">
                ${PKR(budget.spent)} / ${PKR(budget.amount)}
              </span>
            </div>
            ${progressBar(budget.percentUsed, overspent ? 'danger' : '')}
            <div class="row row-between">
              <span class="tiny muted">${overspent ? badge('Overspent', 'danger') : `${budget.percentUsed}% used`}</span>
              <span class="tiny muted">${overspent ? `${PKR(Math.abs(Number(budget.remaining)))} over` : `${PKR(budget.remaining)} left`}</span>
            </div>
          </li>`;
        })
        .join('')}</ul>`
    : `<p class="small muted">No budget set for ${escapeHtml(monthLabel(fin.summary.from))}.</p>
       <a class="btn btn-ghost btn-sm" href="#/finance">Create a monthly budget</a>`;

  return `<div class="grid-2-1 section-gap">
    <section class="card">
      <div class="card-head">
        <h2><span class="head-icon">${icon('chart', 18)}</span> Cash flow by month</h2>
        <a class="link-more" href="#/finance">Open Personal Finance &rarr;</a>
      </div>
      <div class="card-body stack-4">
        ${summaryStrip}
        ${chart || `<p class="small muted">Not enough recorded income or expenses yet for a monthly chart.</p>`}
      </div>
    </section>
    <section class="card">
      <div class="card-head">
        <h2><span class="head-icon head-icon-sun">${icon('wallet', 18)}</span> Budget watch</h2>
        <a class="btn btn-ghost btn-sm" href="#/finance">Manage</a>
      </div>
      <div class="card-body">${budgetBody}</div>
    </section>
  </div>`;
}

// ---------------------------------------------------------------------------
// Bottom row: Farm Summary donut, Quick Actions and mission card
// ---------------------------------------------------------------------------

function farmSummaryCard(farm) {
  let body;
  if (!farm) {
    body = alertBox('warning', 'Farm records could not be loaded right now.');
  } else if (!farm.hasData) {
    body = emptyState({
      iconName: 'leaf',
      title: 'No farms or crops recorded yet.',
      message: 'Add a farm to start tracking land, crops, costs, sales and outstanding payments.',
      actionHtml: '<a class="btn btn-secondary btn-sm" href="#/dehat">Open Farm Management</a>',
    });
  } else {
    const received = Number(farm.received) || 0;
    const outstanding = Number(farm.outstanding) || 0;
    const sales = Number(farm.sales) || 0;
    const donut = received + outstanding > 0
      ? donutChart({
          items: [
            { label: 'Received', value: received, color: '#2f9e44' },
            { label: 'Outstanding', value: outstanding, color: '#f4c542' },
          ],
          size: 132,
          thickness: 18,
          ariaLabel: 'Farm sale payments received versus outstanding',
          formatValue: PKRCompact,
        })
      : '';
    body = `<div class="farm-summary">
      ${donut || `<p class="small muted farm-caption">No recorded farm sales or payments yet, so there is no payment split to chart.</p>`}
      <div class="farm-facts-row">
        <div class="farm-fact">
          <span class="fact-icon" aria-hidden="true">${icon('leaf', 16)}</span>
          <div><span>Land recorded</span><strong>${Number(farm.land_area_acres || 0).toLocaleString('en-PK')} acres</strong></div>
        </div>
        <div class="farm-fact">
          <span class="fact-icon" aria-hidden="true">${icon('wheat', 16)}</span>
          <div><span>Crop records</span><strong>${Number(farm.crops) || 0}</strong></div>
        </div>
        <div class="farm-fact">
          <span class="fact-icon gold" aria-hidden="true">${icon('bank', 16)}</span>
          <div><span>Net profit</span><strong>${PKR(farm.netProfit)}</strong></div>
        </div>
      </div>
      <p class="farm-caption">Recorded farm sales: ${PKR(sales)} · Cash received: ${PKR(received)} · Outstanding: ${PKR(outstanding)}</p>
    </div>`;
  }

  return `<section class="card">
    <div class="card-head">
      <h2><span class="head-icon">${icon('leaf', 18)}</span> Farm Summary</h2>
      <a class="link-more" href="#/dehat">Open &rarr;</a>
    </div>
    <div class="card-body">${body}</div>
  </section>`;
}

function quickActionsCard() {
  const actions = [
    { href: '#/finance', iconName: 'plus', label: 'Record a transaction' },
    { href: '#/dehat', iconName: 'leaf', label: 'Add a farm or crop' },
    { href: '#/mandi', iconName: 'mandi', label: 'Mandi rates' },
    { href: '#/calculator', iconName: 'calculator', label: 'Investment calculator' },
  ];
  return `<section class="card">
    <div class="card-head">
      <h2><span class="head-icon head-icon-sun">${icon('activity', 18)}</span> Quick Actions</h2>
    </div>
    <div class="card-body">
      <div class="quick-grid">${actions.map((action) => `<a class="quick-tile" href="${action.href}">
        <span class="quick-icon" aria-hidden="true">${icon(action.iconName, 18)}</span>
        <span class="quick-label">${escapeHtml(action.label)}</span>
      </a>`).join('')}</div>
      <p class="quick-note">Shortcuts open the real tools. Nothing is pre-filled or auto-created.</p>
    </div>
  </section>`;
}

function missionCard() {
  return `<section class="quote-card" aria-label="Our mission">
    <div class="quote-art" aria-hidden="true">${quoteArtSvg()}</div>
    <div class="quote-copy">
      <span class="quote-mark" aria-hidden="true">&ldquo;</span>
      <p class="quote-text">Empowering Farmers. Building a Self-Reliant Pakistan.</p>
      <span class="quote-by">Our mission · Digital Pakistan · Quaid's Vision, Our Mission</span>
    </div>
  </section>`;
}

// ---------------------------------------------------------------------------
// Page render
// ---------------------------------------------------------------------------

export async function render(root, ctx) {
  const user = store.user;
  root.innerHTML = `${heroHtml()}
    <div id="dashboard-sections" aria-busy="true">
      <div class="kpi-grid">
        ${[0, 1, 2, 3].map(() => `<div class="kpi-card">
          <div class="skeleton" style="width:54px;height:54px;border-radius:16px;flex:none"></div>
          <div class="grow"><div class="skeleton skeleton-line" style="width:55%"></div><div class="skeleton skeleton-line" style="height:20px;width:78%"></div><div class="skeleton skeleton-line" style="width:64%"></div></div>
        </div>`).join('')}
      </div>
      <div class="dash-split">
        <div class="card card-pad"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-card"></div></div>
        <div class="card card-pad"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-card"></div></div>
      </div>
    </div>`;

  const container = root.querySelector('#dashboard-sections');
  const results = await Promise.allSettled([
    api.get('/api/finance/overview'),
    api.get('/api/dehat/overview'),
    api.get('/api/mandi/overview'),
    api.get('/api/opportunities?limit=4'),
    api.get('/api/mandi/crops'),
  ]);
  if (ctx.isStale()) return;

  const value = (index) => (results[index].status === 'fulfilled' ? results[index].value : null);
  const [fin, farm, mandi, opps, cropsData] = [value(0), value(1), value(2), value(3), value(4)];

  const firstOpp = opps?.items?.[0] || null;
  const [priceRes, featuredRes] = await Promise.allSettled([
    mandi?.hasData ? api.get('/api/mandi/prices?latest=1&limit=6') : Promise.resolve(null),
    firstOpp ? api.get(`/api/opportunities/${firstOpp.id}`) : Promise.resolve(null),
  ]);
  if (ctx.isStale()) return;

  const featured = featuredRes.status === 'fulfilled' ? featuredRes.value : null;

  container.removeAttribute('aria-busy');
  container.innerHTML = `
    ${kpiRow(farm)}
    <div class="dash-split">
      ${mandiCardHtml(mandi, cropsData?.items || [])}
      ${explorerCardHtml(opps, featured)}
    </div>
    ${financeSection(fin)}
    <div class="dash-bottom">
      ${farmSummaryCard(farm)}
      ${quickActionsCard()}
      ${missionCard()}
    </div>`;

  if (mandi?.hasData) attachMandiWidget(container, priceRes, ctx);
}

function attachMandiWidget(container, priceRes, ctx) {
  const bodyEl = container.querySelector('#dash-mandi-body');
  const trendEl = container.querySelector('#dash-mandi-trend');
  const cropSel = container.querySelector('#dash-crop');
  const provSel = container.querySelector('#dash-province');
  const distSel = container.querySelector('#dash-district');
  if (!bodyEl || !trendEl || !cropSel || !provSel || !distSel) return;

  const state = { crop: '', provinceId: '', districtId: '' };
  let tableSeq = 0;
  let historySeq = 0;

  function renderRows(data) {
    const items = data?.items || [];
    if (!items.length) {
      bodyEl.innerHTML = emptyState({
        iconName: 'mandi',
        title: 'No mandi prices match these filters.',
        message: 'Try a different crop, province or district, or open Mandi Rates for the full verified list.',
      });
      trendEl.innerHTML = '';
      return;
    }
    bodyEl.innerHTML = mandiRowsHtml(items);
    loadHistory(items[0]);
  }

  async function loadHistory(row) {
    const seq = ++historySeq;
    trendEl.innerHTML = trendNoteHtml('Loading price history…', 'Checking stored reporting dates for the first crop in the table.');
    try {
      const params = new URLSearchParams({
        crop: row.crop_slug,
        marketId: String(row.market_id),
        limit: '200',
      });
      const history = await api.get(`/api/mandi/prices?${params.toString()}`);
      if (ctx.isStale() || seq !== historySeq) return;

      const byDate = new Map();
      for (const item of history.items || []) {
        if (String(item.market_id) !== String(row.market_id)) continue;
        if (item.unit !== row.unit) continue;
        if ((item.quality || '') !== (row.quality || '')) continue;
        const modal = hasValue(item.price_modal) ? Number(item.price_modal) : null;
        const min = hasValue(item.price_min) ? Number(item.price_min) : null;
        const max = hasValue(item.price_max) ? Number(item.price_max) : null;
        let value = modal;
        if (!(value > 0)) value = min !== null && max !== null ? (min + max) / 2 : min ?? max;
        if (!(value > 0)) continue;
        const dateKey = String(item.reported_on).slice(0, 10);
        if (!byDate.has(dateKey)) byDate.set(dateKey, value);
      }

      const dates = [...byDate.keys()].sort();
      const points = dates.map((date) => ({ label: shortDate(date), value: byDate.get(date) }));
      const chart = points.length >= 2
        ? lineChart({
            points,
            height: 128,
            ariaLabel: `${row.crop_name} price history in ${row.market_name}`,
            formatValue: PKRCompact,
          })
        : '';

      if (chart) {
        trendEl.innerHTML = `<div class="trend-panel is-chart">
          <div class="trend-caption">${escapeHtml(row.crop_name)} · ${escapeHtml(row.market_name)} · per ${escapeHtml(row.unit)} · modal price across ${points.length} reporting dates</div>
          ${chart}
        </div>`;
        return;
      }

      const dateText = dates.length === 1 ? formatDate(dates[0]) : '';
      trendEl.innerHTML = trendNoteHtml(
        'Price history needs more reporting dates.',
        dates.length === 1
          ? `Only one reporting date (${dateText}) is stored for ${row.crop_name} in ${row.market_name} with matching market, quality and unit. A trend line appears once another date is collected.`
          : `No compatible dated observations were returned for ${row.crop_name} in ${row.market_name}, so no trend line is drawn.`
      );
    } catch {
      if (ctx.isStale() || seq !== historySeq) return;
      trendEl.innerHTML = trendNoteHtml('Price history unavailable right now.', 'The latest price table above is still shown from stored verified records.');
    }
  }

  async function refreshTable() {
    const seq = ++tableSeq;
    historySeq += 1;
    state.crop = cropSel.value;
    state.provinceId = provSel.value;
    state.districtId = distSel.value;
    bodyEl.innerHTML = loadingRow('Loading mandi prices…');
    trendEl.innerHTML = '';
    const params = new URLSearchParams({ latest: '1', limit: '6' });
    if (state.crop) params.set('crop', state.crop);
    if (state.provinceId) params.set('provinceId', state.provinceId);
    if (state.districtId) params.set('districtId', state.districtId);
    try {
      const data = await api.get(`/api/mandi/prices?${params.toString()}`);
      if (ctx.isStale() || seq !== tableSeq) return;
      renderRows(data);
    } catch (error) {
      if (ctx.isStale() || seq !== tableSeq) return;
      bodyEl.innerHTML = `<div class="card-body">${alertBox('danger', errorMessage(error))}</div>`;
      trendEl.innerHTML = '';
    }
  }

  cropSel.addEventListener('change', refreshTable);
  distSel.addEventListener('change', refreshTable);
  provSel.addEventListener('change', async () => {
    const provinceId = provSel.value;
    state.provinceId = provinceId;
    state.districtId = '';
    distSel.innerHTML = '<option value="">All districts</option>';
    distSel.disabled = true;
    refreshTable();
    if (!provinceId) return;
    try {
      const list = await districts(provinceId);
      if (ctx.isStale() || !distSel.isConnected || provSel.value !== provinceId) return;
      distSel.innerHTML = '<option value="">All districts</option>' + list
        .map((district) => `<option value="${district.id}">${escapeHtml(district.name)}</option>`)
        .join('');
      distSel.disabled = list.length === 0;
    } catch {
      // District list stays at "All districts"; province and crop filters still work.
    }
  });

  // Initial table comes from the data already fetched with the dashboard.
  if (priceRes.status === 'fulfilled' && priceRes.value) {
    renderRows(priceRes.value);
  } else {
    const message = priceRes.status === 'rejected' ? errorMessage(priceRes.reason) : 'Mandi prices could not be loaded right now.';
    bodyEl.innerHTML = `<div class="card-body">${alertBox('danger', message)}</div>`;
  }

  // Province options are loaded in the background so the table can paint first.
  provinces()
    .then((list) => {
      if (ctx.isStale() || !provSel.isConnected) return;
      provSel.innerHTML = '<option value="">All provinces</option>' + list
        .map((province) => `<option value="${province.id}">${escapeHtml(province.name)}</option>`)
        .join('');
    })
    .catch(() => {
      // Keep "All provinces" only; crop and table still work.
    });
}
