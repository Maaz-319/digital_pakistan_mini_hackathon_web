'use strict';

import { api, errorMessage } from '../api.js';
import { locationFieldsHtml, wireLocationFields } from '../geo.js';
import { alertBox, badge, emptyState, icon, sourceLink, toast } from '../ui.js';
import { PKR, escapeHtml, formatDate, formatDateTime, titleCase } from '../utils.js';

export async function render(root, ctx) {
  const state = { crop: '', provinceId: '', districtId: '', marketId: '', status: 'verified', tab: 'prices', latest: true };

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Agriculture</div>
        <h1>Mandi Rates</h1>
        <p>Wholesale prices collected from configured sources. Each price keeps its source, original reporting date and separate collection timestamp.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" type="button" id="mandi-refresh">${icon('refresh', 15)} Refresh</button>
      </div>
    </div>
    <div id="mandi-overview"></div>
    <div class="card card-pad section-gap">
      <div class="form-grid">
        <div class="field">
          <label for="mandi-crop">Crop</label>
          <select class="select" id="mandi-crop"><option value="">All crops with verified prices</option></select>
        </div>
        <div class="field">
          <label for="mandi-market">Market</label>
          <select class="select" id="mandi-market"><option value="">All markets</option></select>
        </div>
        ${locationFieldsHtml({ prefix: 'mandi-loc', includeTehsil: false })}
        ${ctx.isAdmin
          ? `<div class="field"><label for="mandi-status">Verification</label>
              <select class="select" id="mandi-status">
                <option value="verified">Verified only</option>
                <option value="pending">Pending review</option>
                <option value="all">All (except rejected)</option>
              </select></div>`
          : ''}
        <div class="field" style="justify-content:flex-end">
          <label class="checkbox-row" style="padding-bottom:10px">
            <input type="checkbox" id="mandi-latest" ${state.latest ? 'checked' : ''} />
            Latest rate per crop
          </label>
          <span class="hint">Keeps the newest verified observation for each crop and unit.</span>
        </div>
      </div>
    </div>
    <div class="card section-gap">
      <div class="card-head" style="padding-bottom:0;border-bottom:0">
        <div class="tabs" role="tablist" aria-label="Mandi views">
          <button class="tab" role="tab" data-tab="prices" aria-selected="true">Price records</button>
          <button class="tab" role="tab" data-tab="compare" aria-selected="false">Compare markets</button>
        </div>
      </div>
      <div id="mandi-body"><div class="loading-row"><span class="spinner spinner-dark"></span> Loading mandi records…</div></div>
    </div>`;

  const overviewEl = root.querySelector('#mandi-overview');
  const bodyEl = root.querySelector('#mandi-body');
  const cropSelect = root.querySelector('#mandi-crop');
  const marketSelect = root.querySelector('#mandi-market');
  const statusSelect = root.querySelector('#mandi-status');

  let markets = [];

  const [overview, cropsData, marketsData] = await Promise.all([
    api.get('/api/mandi/overview'),
    api.get('/api/mandi/crops'),
    api.get('/api/mandi/markets'),
  ]);
  if (ctx.isStale()) return;

  markets = marketsData.items;
  cropSelect.innerHTML =
    '<option value="">All crops with verified prices</option>' +
    cropsData.items.map((crop) => `<option value="${escapeHtml(crop.crop_slug)}">${escapeHtml(crop.crop_name)} (${crop.records})</option>`).join('');

  overviewEl.innerHTML = overview.hasData
    ? `<div class="stat-grid">
        <div class="stat stat-accent"><span class="stat-label">Verified prices</span><span class="stat-value">${overview.verified_count}</span><span class="stat-meta">${overview.market_count} markets recorded</span></div>
        <div class="stat"><span class="stat-label">Latest report date</span><span class="stat-value" style="font-size:1.15rem">${escapeHtml(formatDate(overview.latest_report_date))}</span><span class="stat-meta">Publication date, not collection time</span></div>
        <div class="stat"><span class="stat-label">Last collected</span><span class="stat-value" style="font-size:1.15rem">${escapeHtml(formatDateTime(overview.last_collected_at))}</span><span class="stat-meta">When the source was checked</span></div>
        <div class="stat ${overview.staleLatestCount > 0 ? 'stat-gold' : ''}"><span class="stat-label">Stale latest records</span><span class="stat-value">${overview.staleLatestCount}</span><span class="stat-meta">Older than ${overview.staleAfterHours} hours</span></div>
      </div>`
    : `<div class="card">${emptyState({
        iconName: 'mandi',
        title: 'No mandi price data available yet.',
        message: 'Data collection has not started yet, or no price records have been verified. Configure sources in System Status and run a research cycle.',
      })}</div>`;

  function filteredMarkets() {
    return markets.filter(
      (market) =>
        (!state.provinceId || String(market.province_id) === String(state.provinceId)) &&
        (!state.districtId || String(market.district_id) === String(state.districtId))
    );
  }

  function fillMarketSelect() {
    marketSelect.innerHTML =
      '<option value="">All markets</option>' +
      filteredMarkets()
        .map((market) => `<option value="${market.id}">${escapeHtml(market.name)} · ${escapeHtml(market.district_name)}</option>`)
        .join('');
  }

  await wireLocationFields(root, {
    prefix: 'mandi-loc',
    includeTehsil: false,
    onChange: () => {
      state.provinceId = root.querySelector('#mandi-loc-province').value;
      state.districtId = root.querySelector('#mandi-loc-district').value;
      state.marketId = '';
      fillMarketSelect();
      load();
    },
  });
  fillMarketSelect();

  let loadSeq = 0;

  async function load() {
    const seq = ++loadSeq;
    try {
      if (state.tab === 'compare') {
        await loadComparison(seq);
        return;
      }
      bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Loading price records…</div>`;
      const params = new URLSearchParams({ limit: '200' });
      if (state.latest) params.set('latest', '1');
      if (state.crop) params.set('crop', state.crop);
      if (state.provinceId) params.set('provinceId', state.provinceId);
      if (state.districtId) params.set('districtId', state.districtId);
      if (state.marketId) params.set('marketId', state.marketId);
      if (ctx.isAdmin && state.status) params.set('status', state.status);
      const data = await api.get(`/api/mandi/prices?${params.toString()}`);
      if (ctx.isStale() || seq !== loadSeq) return;

      if (data.items.length === 0) {
        bodyEl.innerHTML = emptyState({
          iconName: 'mandi',
          title: 'No mandi prices match these filters.',
          message: overview.total_count === 0
            ? 'No mandi price data available yet. Nothing has been collected and verified.'
            : 'Try a different crop, market or date filter.',
        });
        return;
      }

      const marketCount = new Set(data.items.map((item) => item.market_id)).size;
      const cropCount = new Set(data.items.map((item) => item.crop_slug)).size;
      const summaryLine = `<div class="mandi-result-summary">
        <span>${icon('mandi', 14)} ${data.latest ? 'Latest verified rate per crop' : 'All matching price records'}</span>
        <span class="muted">${cropCount} crops · ${marketCount} markets · ${data.total} records</span>
        ${data.items[0] ? `<span class="muted">Latest report: ${escapeHtml(formatDate(data.items[0].reported_on))}</span>` : ''}
      </div>`;

      bodyEl.innerHTML = `${summaryLine}<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Crop</th><th>Market</th><th class="text-right">Price</th><th>Unit</th><th>Reported</th><th>Collected</th><th>Source</th><th>Status</th></tr></thead>
        <tbody>${data.items.map((price) => {
          const priceText = price.price_min || price.price_max
            ? `${price.price_min ? PKR(price.price_min) : '—'} – ${price.price_max ? PKR(price.price_max) : '—'}`
            : PKR(price.price_modal);
          return `<tr>
            <td><span class="cell-main">${escapeHtml(price.crop_name)}</span>${price.quality ? `<div class="cell-sub">Quality: ${escapeHtml(price.quality)}</div>` : ''}</td>
            <td><span class="cell-main">${escapeHtml(price.market_name)}</span><div class="cell-sub">${escapeHtml(price.district_name)} · ${escapeHtml(price.province_name)}${price.tehsil_name ? ` · ${escapeHtml(price.tehsil_name)}` : ''}</div></td>
            <td class="cell-amount">${priceText}${price.price_modal ? `<div class="cell-sub">Modal ${PKR(price.price_modal)}</div>` : ''}</td>
            <td class="small">per ${escapeHtml(price.unit)}</td>
            <td class="nowrap">${escapeHtml(formatDate(price.reported_on))}</td>
            <td class="tiny nowrap">${escapeHtml(formatDateTime(price.collected_at))}<div class="muted">${price.last_verified_at ? `Verified ${escapeHtml(formatDate(price.last_verified_at))}` : 'Not verified'}</div></td>
            <td><div class="small">${escapeHtml(price.source_name)}</div>${sourceLink(price.source_url, 'Open')}</td>
            <td class="stack-1">${price.isStale ? badge(`Stale · ${price.ageDays}d`, 'warning') : badge('Recent', 'success')}
              ${price.verification_status !== 'verified' ? badge(titleCase(price.verification_status), price.verification_status === 'pending' ? 'info' : 'danger') : ''}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
      <div class="pagination"><span>Showing ${data.items.length} of ${data.total} records</span><span class="tiny muted">Stale threshold: ${overview.staleAfterHours} hours after the reporting date</span></div>`;
    } catch (error) {
      if (ctx.isStale() || seq !== loadSeq) return;
      bodyEl.innerHTML = `<div class="card-body">${alertBox('danger', errorMessage(error))}</div>`;
    }
  }

  async function loadComparison(seq) {
    if (!state.crop) {
      bodyEl.innerHTML = emptyState({
        iconName: 'chart',
        title: 'Choose a crop to compare markets.',
        message: 'Only observations with the same crop, quality, unit and reporting date are compared. Incompatible prices are never mixed.',
      });
      return;
    }
    bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Comparing compatible observations…</div>`;
    const data = await api.get(`/api/mandi/comparison?crop=${encodeURIComponent(state.crop)}`);
    if (ctx.isStale() || seq !== loadSeq) return;
    if (!data.groups.length) {
      bodyEl.innerHTML = emptyState({
        iconName: 'chart',
        title: 'No compatible verified observations to compare.',
        message: 'A comparison needs at least one verified price for this crop, and groups are only formed when crop, quality, unit and reporting date match.',
      });
      return;
    }
    bodyEl.innerHTML = `<div class="card-body stack-5">
      <p class="small muted">${escapeHtml(data.note)}</p>
      ${data.groups.map((group) => `<div class="comparison-group">
        <div class="row-between row-wrap">
          <h3>${escapeHtml(group.cropName)}${group.quality ? ` · ${escapeHtml(group.quality)}` : ''} · per ${escapeHtml(group.unit)}</h3>
          <span class="chip">${icon('calendar', 13)} Reported ${escapeHtml(formatDate(group.reportedOn))}</span>
        </div>
        <div class="table-wrap"><table class="data-table" style="min-width:0">
          <thead><tr><th>Market</th><th>District</th><th class="text-right">Min</th><th class="text-right">Max</th><th class="text-right">Modal</th><th>Source</th></tr></thead>
          <tbody>${group.markets.map((market) => `<tr>
            <td class="cell-main">${escapeHtml(market.marketName)}</td>
            <td>${escapeHtml(market.districtName)}<div class="cell-sub">${escapeHtml(market.provinceName)}</div></td>
            <td class="cell-amount">${market.priceMin ? PKR(market.priceMin) : '—'}</td>
            <td class="cell-amount">${market.priceMax ? PKR(market.priceMax) : '—'}</td>
            <td class="cell-amount">${market.priceModal ? PKR(market.priceModal) : '—'}</td>
            <td>${escapeHtml(market.sourceName)} ${sourceLink(market.sourceUrl, 'View source')}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`).join('')}
    </div>`;
  }

  cropSelect.addEventListener('change', () => {
    state.crop = cropSelect.value;
    load();
  });
  marketSelect.addEventListener('change', () => {
    state.marketId = marketSelect.value;
    if (state.marketId && !state.latest) {
      state.latest = true;
      root.querySelector('#mandi-latest').checked = true;
    }
    load();
  });
  root.querySelector('#mandi-latest').addEventListener('change', (event) => {
    state.latest = event.target.checked;
    load();
  });
  statusSelect?.addEventListener('change', () => {
    state.status = statusSelect.value;
    load();
  });
  root.querySelectorAll('[data-tab]').forEach((button) =>
    button.addEventListener('click', () => {
      state.tab = button.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach((other) =>
        other.setAttribute('aria-selected', String(other === button))
      );
      load();
    })
  );
  root.querySelector('#mandi-refresh').addEventListener('click', async () => {
    try {
      const fresh = await api.get('/api/mandi/overview');
      const valueEl = overviewEl.querySelector('.stat-value');
      if (valueEl) valueEl.textContent = String(fresh.verified_count);
      toast('Mandi records refreshed.', 'success');
      load();
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  });

  await load();
}
