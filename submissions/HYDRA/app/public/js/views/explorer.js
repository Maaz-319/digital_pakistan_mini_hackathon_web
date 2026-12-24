'use strict';

import { api, errorMessage } from '../api.js';
import { locationFieldsHtml, wireLocationFields } from '../geo.js';
import { alertBox, badge, emptyState, icon, openModal, sourceLink } from '../ui.js';
import {
  PKR,
  classificationLabel,
  escapeHtml,
  formatDate,
  formatDateTime,
  scopeLabel,
  titleCase,
} from '../utils.js';

const COVERAGE_VARIANT = {
  completed: 'success',
  partial: 'warning',
  no_results: 'neutral',
  source_unavailable: 'danger',
  pending: 'info',
};

const SOURCE_STATUS_VARIANT = {
  completed: 'success',
  no_results: 'neutral',
  partial: 'warning',
  source_unavailable: 'danger',
  failed: 'danger',
  pending: 'info',
};

const CLASSIFICATION_VARIANT = {
  active_business: 'success',
  official_project: 'info',
  announced: 'gold',
  researched: 'neutral',
  historical: 'neutral',
};

const STATUS_VARIANT = { active: 'success', announced: 'gold', historical: 'neutral', unverified: 'warning' };

function scopeBadge(scope) {
  return badge(scopeLabel(scope), scope === 'tehsil' ? 'brand' : scope === 'national' ? 'gold' : 'neutral');
}

function opportunityCard(item) {
  return `<article class="opportunity-card">
    <div class="row row-wrap" style="gap:6px">
      ${scopeBadge(item.match_scope)}
      ${badge(classificationLabel(item.classification), CLASSIFICATION_VARIANT[item.classification] || 'neutral')}
      ${badge(titleCase(item.status), STATUS_VARIANT[item.status] || 'neutral')}
      ${item.category_name ? `<span class="chip">${escapeHtml(item.category_name)}</span>` : ''}
    </div>
    <h3 class="opp-card-title">${escapeHtml(item.title)}</h3>
    ${item.summary ? `<p class="opp-card-summary">${escapeHtml(item.summary)}</p>` : ''}
    <div class="opp-card-meta">
      <span>${icon('calendar', 13)} ${item.published_at ? `Published ${escapeHtml(formatDate(item.published_at))}` : 'Publication date not recorded'}</span>
      <span>${icon('user', 13)} ${escapeHtml(item.source_name || 'Source')}</span>
      <span>${icon('shield', 13)} ${item.evidence_count} evidence record${item.evidence_count === 1 ? '' : 's'} · ${item.estimate_count} documented estimate${item.estimate_count === 1 ? '' : 's'}</span>
    </div>
    <div class="row row-between row-wrap" style="margin-top:10px">
      <span>${sourceLink(item.source_url, 'Original source')}</span>
      <button class="btn btn-secondary btn-sm" type="button" data-open-opportunity="${item.id}">View details</button>
    </div>
  </article>`;
}

export async function render(root, ctx) {
  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Intelligence</div>
        <h1>Dehat Investment Explorer</h1>
        <p>Province → District → Tehsil. Results are separated by evidence level, and a tehsil never inherits another tehsil's exclusive records.</p>
      </div>
    </div>
    <div class="card card-pad">
      ${locationFieldsHtml({ prefix: 'exp-loc' })}
      <p class="hint" style="margin-top:10px">Geographical records are stored in PostgreSQL and imported from a documented administrative-boundary dataset.</p>
    </div>
    <div id="explorer-result" class="section-gap">
      <div class="card">${emptyState({
        iconName: 'compass',
        title: 'Choose a tehsil to begin.',
        message: 'Select a province, then a district and tehsil. HisaabHub will show stored research results and the coverage evidence behind them.',
      })}</div>
    </div>`;

  const resultEl = root.querySelector('#explorer-result');
  let tehsilSeq = 0;

  async function loadTehsil(tehsilId) {
    const seq = ++tehsilSeq;
    resultEl.innerHTML = `<div class="card"><div class="loading-row"><span class="spinner spinner-dark"></span> Loading stored research results…</div></div>`;
    let data;
    try {
      data = await api.get(`/api/explorer/tehsil/${tehsilId}`);
    } catch (error) {
      if (ctx.isStale() || seq !== tehsilSeq) return;
      resultEl.innerHTML = `<div class="card card-pad">${alertBox('danger', errorMessage(error))}</div>`;
      return;
    }
    if (ctx.isStale() || seq !== tehsilSeq) return;

    const research = data.research;
    const sources = research.sourcesChecked || [];
    const coverageBadge = badge(research.coverageLabel, COVERAGE_VARIANT[research.coverageStatus] || 'neutral');

    resultEl.innerHTML = `<div class="explorer-layout">
      <div class="explorer-main">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="tiny muted">Selected location</div>
              <h2 style="font-family:var(--font-display);font-weight:600">${escapeHtml(data.location.province.name)} <span class="muted">›</span> ${escapeHtml(data.location.district.name)} <span class="muted">›</span> ${escapeHtml(data.location.tehsil.name)}</h2>
            </div>
            ${coverageBadge}
          </div>
          <div class="card-body">
            <p class="small muted">${escapeHtml(data.notice)}</p>
            <div class="record-counts">
              <div><strong>${data.counts.tehsilVerified}</strong><span>Tehsil verified</span></div>
              <div><strong>${data.counts.districtRelevant}</strong><span>District relevant</span></div>
              <div><strong>${data.counts.provinceRelevant}</strong><span>Province relevant</span></div>
              <div><strong>${data.counts.national}</strong><span>National</span></div>
            </div>
          </div>
        </div>

        <div class="section-heading" style="margin-top:20px"><h2>${icon('compass', 17)} Documented opportunities</h2><span class="badge badge-neutral">${data.counts.total} record${data.counts.total === 1 ? '' : 's'}</span></div>

        ${data.emptyState
          ? `<div class="card">${emptyState({
              iconName: 'compass',
              title: data.emptyState.title,
              message: data.emptyState.body,
              large: true,
              capsTitle: true,
            })}<div class="explorer-empty-meta">
              <div><span>Selected province</span><strong>${escapeHtml(data.location.province.name)}</strong></div>
              <div><span>Selected district</span><strong>${escapeHtml(data.location.district.name)}</strong></div>
              <div><span>Selected tehsil</span><strong>${escapeHtml(data.location.tehsil.name)}</strong></div>
              <div><span>Relevant records found</span><strong>${data.counts.total}</strong></div>
            </div></div>`
          : `<div class="stack-3">${data.opportunities.map(opportunityCard).join('')}</div>`}
      </div>

      <aside class="explorer-side">
        <div class="card">
          <div class="card-head"><h2>Research coverage</h2>${coverageBadge}</div>
          <div class="card-body stack-4">
            <dl class="definition-list">
              <dt>Coverage status</dt><dd>${escapeHtml(research.coverageLabel)}</dd>
              <dt>Last successful research</dt><dd>${research.lastSuccessfulResearchAt ? escapeHtml(formatDateTime(research.lastSuccessfulResearchAt)) : 'No successful research yet'}</dd>
              <dt>Next scheduled research</dt><dd>${research.researchPaused ? 'Paused by administrator' : research.nextScheduledResearchAt ? escapeHtml(formatDateTime(research.nextScheduledResearchAt)) : 'Not scheduled'}</dd>
              <dt>Records found</dt><dd>${research.recordsFound}</dd>
              <dt>Research interval</dt><dd>${research.intervalHours ? `Every ${research.intervalHours} hours` : 'Not configured'}</dd>
            </dl>

            <div>
              <div class="tiny muted" style="margin-bottom:6px;text-transform:uppercase;letter-spacing:.07em;font-weight:700">Sources checked in latest cycle</div>
              ${sources.length
                ? `<ul class="source-check-list">${sources.map((source) => `<li>
                    <span class="grow small">${escapeHtml(source.name)}<span class="tiny muted"> · ${escapeHtml(source.scope)} scope</span></span>
                    ${badge(titleCase(source.status), SOURCE_STATUS_VARIANT[source.status] || 'neutral')}
                  </li>`).join('')}</ul>`
                : `<p class="small muted">No sources have been checked for this location yet.${research.coverageStatus === 'pending' ? ' Data collection has not started yet.' : ''}</p>`}
            </div>

            ${research.researchPaused ? `<div class="alert alert-warning">${icon('pause', 16)}<div>Research is currently paused by an administrator.</div></div>` : ''}
            <p class="tiny muted">“No relevant opportunity found” is not the same as “no opportunity exists”. Research only covers the sources that were actually checked.</p>
          </div>
        </div>

        <div class="card card-tint">
          <div class="card-body stack-2">
            <h3 class="small">How records are matched</h3>
            <p class="tiny muted">Tehsil-verified records explicitly name this tehsil. District, province and national records are labelled as such and never presented as tehsil-exclusive. <span class="strong">Muridke-specific records cannot appear for Sharaqpur.</span></p>
          </div>
        </div>
      </aside>
    </div>`;

    resultEl.querySelectorAll('[data-open-opportunity]').forEach((button) =>
      button.addEventListener('click', () => openOpportunity(button.dataset.openOpportunity))
    );
  }

  async function openOpportunity(id) {
    const modal = openModal({
      title: 'Opportunity details',
      size: 'modal-lg',
      body: `<div class="loading-row"><span class="spinner spinner-dark"></span> Loading evidence…</div>`,
    });
    try {
      const item = await api.get(`/api/opportunities/${id}`);
      const estimates = item.financialEstimates || [];
      modal.element.querySelector('.modal-body').innerHTML = `<div class="stack-5">
        <div>
          <div class="row row-wrap" style="gap:6px;margin-bottom:8px">
            ${scopeBadge(item.coverage_level)}
            ${badge(classificationLabel(item.classification), CLASSIFICATION_VARIANT[item.classification] || 'neutral')}
            ${badge(titleCase(item.status), STATUS_VARIANT[item.status] || 'neutral')}
          </div>
          <h3 style="font-family:var(--font-display);font-size:1.3rem;font-weight:600">${escapeHtml(item.title)}</h3>
          ${item.summary ? `<p class="small muted" style="margin-top:6px">${escapeHtml(item.summary)}</p>` : ''}
        </div>

        <dl class="definition-list">
          <dt>Category</dt><dd>${escapeHtml(item.category_name || 'Not categorised')}${item.category_group ? ` · ${escapeHtml(item.category_group)}` : ''}</dd>
          <dt>Published</dt><dd>${item.published_at ? escapeHtml(formatDateTime(item.published_at)) : 'Not recorded'}</dd>
          <dt>Discovered</dt><dd>${escapeHtml(formatDateTime(item.discovered_at))}</dd>
          <dt>Last verified</dt><dd>${item.last_verified_at ? escapeHtml(formatDateTime(item.last_verified_at)) : 'Not independently verified'}</dd>
          <dt>Research confidence</dt><dd>${item.confidence !== null ? `${Math.round(Number(item.confidence) * 100)}% (heuristic, not a market fact)` : 'Not scored'}</dd>
          <dt>Original source</dt><dd>${escapeHtml(item.source_name || 'Source')} · ${sourceLink(item.source_url, 'Open original')}</dd>
        </dl>

        <div>
          <h4 class="small strong" style="margin-bottom:6px">Locations preserved from the source</h4>
          <ul class="location-list">${item.locations.map((location) => `<li>
            ${scopeBadge(location.coverage_level)}
            <span>${[location.tehsil_name, location.district_name, location.province_name].filter(Boolean).map(escapeHtml).join(' · ') || 'Pakistan (national)'}</span>
          </li>`).join('')}</ul>
        </div>

        <div>
          <h4 class="small strong" style="margin-bottom:6px">Documented financial figures</h4>
          ${estimates.length
            ? `<div class="table-wrap"><table class="data-table" style="min-width:0">
                <thead><tr><th>Type</th><th class="text-right">Amount</th><th>Basis (source excerpt)</th></tr></thead>
                <tbody>${estimates.map((estimate) => `<tr>
                  <td>${escapeHtml(titleCase(estimate.estimate_type))}</td>
                  <td class="cell-amount">${estimate.amount_min === estimate.amount_max ? PKR(estimate.amount_min) : `${PKR(estimate.amount_min)} – ${PKR(estimate.amount_max)}`}</td>
                  <td class="tiny muted">${escapeHtml(estimate.basis)}</td>
                </tr>`).join('')}</tbody>
              </table></div>`
            : `<p class="small muted">Investment amount not verified. Expected revenue information unavailable.</p>`}
        </div>

        <div>
          <h4 class="small strong" style="margin-bottom:6px">Evidence trail</h4>
          <ul class="timeline">${item.evidence.map((evidence) => `<li>
            <div class="t-title">${evidence.title ? escapeHtml(evidence.title) : 'Collected source'}</div>
            <div class="t-meta">${evidence.published_at ? `Published ${escapeHtml(formatDate(evidence.published_at))} · ` : ''}Collected ${escapeHtml(formatDateTime(evidence.collected_at))} · ${escapeHtml(evidence.source_name || 'Source')}</div>
            <div style="margin-top:2px">${sourceLink(evidence.source_url, 'Open evidence')}</div>
            ${evidence.excerpt ? `<p class="tiny muted" style="margin-top:4px">${escapeHtml(evidence.excerpt.slice(0, 320))}${evidence.excerpt.length > 320 ? '…' : ''}</p>` : ''}
          </li>`).join('')}</ul>
        </div>

        ${item.verificationRecords.length
          ? `<div><h4 class="small strong" style="margin-bottom:6px">Verification history</h4>
              <ul class="timeline">${item.verificationRecords.map((record) => `<li>
                <div class="t-title">${escapeHtml(titleCase(record.status))} · ${escapeHtml(record.verifier_type)}</div>
                <div class="t-meta">${escapeHtml(formatDateTime(record.verified_at))}${record.verified_by ? ` · ${escapeHtml(record.verified_by)}` : ''}</div>
                ${record.notes ? `<p class="tiny muted">${escapeHtml(record.notes)}</p>` : ''}
              </li>`).join('')}</ul>
            </div>`
          : ''}
      </div>`;
    } catch {
      modal.element.querySelector('.modal-body').innerHTML = `<p class="small text-danger">Opportunity details could not be loaded.</p>`;
    }
  }

  await wireLocationFields(root, {
    prefix: 'exp-loc',
    onChange: async () => {
      const provinceId = root.querySelector('#exp-loc-province').value;
      const districtId = root.querySelector('#exp-loc-district').value;
      const tehsilId = root.querySelector('#exp-loc-tehsil').value;
      if (provinceId && districtId && tehsilId) {
        await loadTehsil(tehsilId);
      } else {
        tehsilSeq += 1;
        resultEl.innerHTML = `<div class="card">${emptyState({
          iconName: 'compass',
          title: 'Choose a tehsil to begin.',
          message: 'Select a province, then a district and tehsil.',
        })}</div>`;
      }
    },
  });
}
