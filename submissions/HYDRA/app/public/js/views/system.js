'use strict';

import { api, errorMessage } from '../api.js';
import {
  alertBox,
  badge,
  confirmDialog,
  emptyState,
  formError,
  icon,
  openModal,
  sourceLink,
  toast,
  withBusyButton,
} from '../ui.js';
import {
  PKR,
  escapeHtml,
  formatDate,
  formatDateTime,
  fromForm,
  jobStatusVariant,
  relativeTime,
  titleCase,
} from '../utils.js';

const AVAILABILITY_VARIANT = {
  available: 'success',
  configured: 'info',
  degraded: 'warning',
  not_configured: 'danger',
  disabled: 'neutral',
};

const SOURCE_TYPES = ['rss', 'json_api', 'html', 'search_provider', 'manual'];
const PURPOSES = ['mandi', 'opportunity', 'both'];
const RELIABILITY = ['official', 'news', 'marketplace', 'industry', 'research', 'other'];

function sourceAvailability(source) {
  if (!source.is_enabled) return 'disabled';
  if (source.requires_credentials && !source.credentialConfigured) return 'not_configured';
  if (source.consecutive_failures > 0) return 'degraded';
  if (source.last_success_at) return 'available';
  return 'configured';
}

/**
 * One row per research pipeline, derived from real source and job rows.
 * Both pipelines are executed by the same scheduler process.
 */
function pipelineCard(label, worker, sources, jobs, jobTypes) {
  const pipelineSources = sources.filter(
    (source) => ['both'].includes(source.purpose) || jobTypes.some((type) => type === source.purpose)
  );
  const enabled = pipelineSources.filter((source) => source.is_enabled).length;
  const latestJob = jobs.find((job) => jobTypes.includes(job.job_type));
  return `<div class="pipeline-card">
    <div class="row-between">
      <span class="strong small">${escapeHtml(label)}</span>
      ${worker.schedulerActive ? badge('Worker active', 'success') : badge('Worker stopped', 'neutral')}
    </div>
    <div class="tiny muted">${enabled} enabled source${enabled === 1 ? '' : 's'} of ${pipelineSources.length} registered for this pipeline</div>
    <div class="tiny muted">Latest job: ${latestJob
      ? `#${latestJob.id} ${badge(titleCase(latestJob.status), jobStatusVariant(latestJob.status))} ${latestJob.finished_at ? escapeHtml(formatDateTime(latestJob.finished_at)) : 'not finished'}`
      : 'none yet'}</div>
  </div>`;
}

export async function render(root, ctx) {
  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Administration</div>
        <h1>System Status</h1>
        <p>Real connection, worker, source and job status. Nothing is shown as connected unless it actually is.</p>
      </div>
      <div class="page-actions"><button class="btn btn-secondary" type="button" id="system-refresh">${icon('refresh', 15)} Refresh</button></div>
    </div>
    <div id="system-body"><div class="loading-row"><span class="spinner spinner-dark"></span> Checking system status…</div></div>`;

  const bodyEl = root.querySelector('#system-body');

  async function loadAll() {
    bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Checking system status…</div>`;
    const status = await api.get('/api/admin/status');
    if (ctx.isStale()) return;

    if (!status.database.connected || !status.database.migrated) {
      renderSetup(status);
      return;
    }

    const [sourcesData, jobsData, pendingData] = await Promise.all([
      api.get('/api/admin/sources'),
      api.get('/api/admin/jobs?limit=20'),
      api.get('/api/admin/mandi/pending'),
    ]);
    if (ctx.isStale()) return;
    renderConsole(status, sourcesData.items, jobsData.items, pendingData.items);
  }

  function renderSetup(status) {
    bodyEl.innerHTML = `<div class="card card-pad-lg stack-5">
      <div class="row row-wrap">
        ${badge(`Database ${status.database.connected ? 'connected' : 'disconnected'}`, status.database.connected ? 'warning' : 'danger')}
        ${badge(status.database.migrated ? 'Schema ready' : 'Migrations pending', status.database.migrated ? 'success' : 'warning')}
      </div>
      <div>
        <h2>Backend setup required</h2>
        <p class="small muted" style="margin-top:6px">${status.database.connected
          ? 'PostgreSQL is connected, but the HisaabHub schema is not fully applied.'
          : `PostgreSQL could not be reached${status.database.error ? `: ${escapeHtml(status.database.error)}` : '.'}`}</p>
      </div>
      <ol class="setup-steps">
        <li>Create a PostgreSQL database and set <code>DATABASE_URL</code> in <code>.env</code> (see <code>.env.example</code>).</li>
        <li>Apply the schema: <code>npm run db:migrate</code></li>
        <li>Seed configuration only (research categories): <code>npm run db:seed-config</code></li>
        <li>Import geography reference data: <code>npm run geo:import</code></li>
        <li>Restart the server and reload this page.</li>
      </ol>
      ${status.configurationGaps?.length
        ? alertBox('warning', status.configurationGaps.join(' · '), 'Configuration gaps:')
        : ''}
    </div>`;
  }

  function renderConsole(status, sources, jobs, pending) {
    const schedule = status.research.schedule;
    const worker = status.research.worker;
    const counts = status.counts || {};

    bodyEl.innerHTML = `
      ${status.configurationGaps?.length
        ? `<div class="section-gap">${alertBox('warning', status.configurationGaps.join(' · '), 'Configuration gaps:')}</div>`
        : ''}

      <div class="stat-grid section-gap">
        <div class="stat ${status.database.connected ? 'stat-accent' : 'stat-danger'}">
          <span class="stat-label">PostgreSQL</span>
          <span class="stat-value" style="font-size:1.2rem">${status.database.connected ? 'Connected' : 'Disconnected'}</span>
          <span class="stat-meta">${status.database.connected ? `${escapeHtml(status.database.database || '')} · ${escapeHtml(status.database.version || '')} · ${status.database.latencyMs} ms` : escapeHtml(status.database.error || '')}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Research worker</span>
          <span class="stat-value" style="font-size:1.2rem">${worker.schedulerActive ? (worker.running ? 'Running a job' : 'Active') : 'Stopped'}</span>
          <span class="stat-meta">Last tick ${worker.lastTickAt ? escapeHtml(relativeTime(worker.lastTickAt)) : 'not yet'}${worker.lastError ? ` · Error: ${escapeHtml(worker.lastError)}` : ''}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Search provider</span>
          <span class="stat-value" style="font-size:1.2rem">${status.research.searchProvider.configured ? 'Configured' : 'Not configured'}</span>
          <span class="stat-meta">${status.research.searchProvider.name ? escapeHtml(titleCase(status.research.searchProvider.name)) : 'SEARCH_PROVIDER is unset'} · ${status.research.searchProvider.configured ? 'key present' : 'no API key'}</span>
        </div>
        <div class="stat ${counts.failed_jobs > 0 ? 'stat-gold' : ''}">
          <span class="stat-label">Research activity</span>
          <span class="stat-value">${counts.total_jobs || 0}</span>
          <span class="stat-meta">${counts.failed_jobs || 0} failed · ${counts.enabled_sources || 0} of ${counts.sources || 0} sources enabled</span>
        </div>
      </div>

      <section class="card section-gap">
        <div class="card-head"><h2>Research pipelines</h2><span class="tiny muted">One scheduler runs both pipelines</span></div>
        <div class="card-body grid-2">
          ${pipelineCard('Mandi collection', worker, sources, jobs, ['mandi', 'full'])}
          ${pipelineCard('Investment research', worker, sources, jobs, ['opportunities', 'full'])}
        </div>
      </section>

      <div class="grid-2 section-gap" style="align-items:start">
        <section class="card">
          <div class="card-head"><h2>Research schedule</h2>${schedule?.isPaused ? badge('Paused', 'warning') : badge('Active', 'success')}</div>
          <div class="card-body stack-4">
            <dl class="definition-list">
              <dt>Interval</dt><dd>Every ${schedule?.intervalHours ?? '—'} hours</dd>
              <dt>Next run</dt><dd>${schedule?.nextRunAt ? `${escapeHtml(formatDateTime(schedule.nextRunAt))} <span class="muted tiny">(${escapeHtml(relativeTime(schedule.nextRunAt))})</span>` : 'Not scheduled'}</dd>
              <dt>Last run</dt><dd>${schedule?.lastRunAt ? escapeHtml(formatDateTime(schedule.lastRunAt)) : 'Never'}</dd>
              <dt>Last job</dt><dd>${schedule?.lastJobId ? `#${schedule.lastJobId}` : 'None'}</dd>
            </dl>
            <form id="schedule-form" class="inline-form">
              <div class="field"><label for="schedule-interval">Interval (hours)</label><input class="input" id="schedule-interval" name="intervalHours" type="number" min="1" max="168" value="${schedule?.intervalHours ?? 12}" /></div>
              <label class="checkbox-row" style="padding-bottom:10px"><input type="checkbox" name="isPaused" ${schedule?.isPaused ? 'checked' : ''}/> Pause research</label>
              <button class="btn btn-secondary btn-sm" type="submit">Save schedule</button>
              <button class="btn btn-sm" type="button" id="run-now">${icon('play', 13)} Run now</button>
            </form>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>Stored records</h2></div>
          <div class="card-body">
            <dl class="definition-list">
              <dt>Users</dt><dd>${counts.users ?? 0}</dd>
              <dt>Farms / crops</dt><dd>${counts.farms ?? 0} / ${counts.crops ?? 0}</dd>
              <dt>Household transactions</dt><dd>${counts.transactions ?? 0}</dd>
              <dt>Mandi markets / prices</dt><dd>${counts.mandi_markets ?? 0} / ${counts.mandi_prices ?? 0}</dd>
              <dt>Verified / pending prices</dt><dd>${counts.mandi_verified ?? 0} / ${counts.mandi_pending ?? 0}</dd>
              <dt>Investment opportunities</dt><dd>${counts.opportunities ?? 0}</dd>
              <dt>Collected articles</dt><dd>${counts.articles ?? 0}</dd>
            </dl>
            <p class="tiny muted" style="margin-top:14px">Zero means no records have been collected or entered yet. HisaabHub never fills these tables with sample data.</p>
          </div>
        </section>
      </div>

      <section class="card section-gap">
        <div class="card-head">
          <h2>Research sources</h2>
          <button class="btn btn-secondary btn-sm" type="button" id="add-source">${icon('plus', 14)} Add source</button>
        </div>
        ${sources.length
          ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Source</th><th>Type / purpose</th><th>Enabled</th><th>Credentials</th><th>Availability</th><th>Last success</th><th></th></tr></thead>
              <tbody>${sources.map((source) => `<tr>
                <td><span class="cell-main">${escapeHtml(source.name)}</span><div class="cell-sub mono">${escapeHtml(source.key)}</div>${source.last_error ? `<div class="cell-sub text-danger" title="${escapeHtml(source.last_error)}">Error: ${escapeHtml(source.last_error.slice(0, 80))}${source.last_error.length > 80 ? '…' : ''}</div>` : ''}</td>
                <td><span class="small">${escapeHtml(titleCase(source.source_type))}</span><div class="cell-sub">${escapeHtml(source.purpose)} · ${escapeHtml(source.reliability)}</div></td>
                <td>${source.is_enabled ? badge('Enabled', 'success') : badge('Disabled', 'neutral')}</td>
                <td>${source.requires_credentials ? (source.credentialConfigured ? badge('Present', 'success') : badge('Missing', 'danger')) : badge('Not required', 'neutral')}<div class="cell-sub mono">${source.credential_env_var ? escapeHtml(source.credential_env_var) : ''}</div></td>
                <td>${badge(titleCase(sourceAvailability(source)), AVAILABILITY_VARIANT[sourceAvailability(source)] || 'neutral')}</td>
                <td class="tiny">${source.last_success_at ? escapeHtml(formatDateTime(source.last_success_at)) : 'Never'}</td>
                <td><div class="row-actions">
                  <button class="btn btn-ghost btn-sm" type="button" data-toggle-source="${source.id}" data-enabled="${source.is_enabled}">${source.is_enabled ? 'Disable' : 'Enable'}</button>
                  <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-source="${source.id}" aria-label="Delete source">${icon('trash', 14)}</button>
                </div></td>
              </tr>`).join('')}</tbody>
            </table></div>`
          : emptyState({
              iconName: 'activity',
              title: 'No research sources configured yet.',
              message: 'Add an official, news, marketplace or search-provider source. Disabled and unverified sources never produce records.',
              actionHtml: '<button class="btn btn-secondary btn-sm" type="button" data-add-source>Add a source</button>',
            })}
      </section>

      <section class="card section-gap">
        <div class="card-head">
          <h2>Research jobs</h2>
          <div class="row">
            <select class="select" id="job-type" aria-label="Job type" style="min-height:34px;padding:5px 30px 5px 10px;font-size:.78rem">
              <option value="full">Full cycle</option>
              <option value="mandi">Mandi only</option>
              <option value="opportunities">Opportunities only</option>
            </select>
            <button class="btn btn-sm" type="button" id="trigger-job">${icon('play', 13)} Run research</button>
          </div>
        </div>
        ${jobs.length
          ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>#</th><th>Type</th><th>Status</th><th>Started / finished</th><th>Sources</th><th>Records</th><th>Notes</th></tr></thead>
              <tbody>${jobs.map((job) => `<tr>
                <td class="mono">${job.id}</td>
                <td><span class="small">${escapeHtml(titleCase(job.job_type))}</span><div class="cell-sub">${escapeHtml(job.trigger)}</div></td>
                <td>${badge(titleCase(job.status), jobStatusVariant(job.status))}</td>
                <td class="tiny">${job.started_at ? escapeHtml(formatDateTime(job.started_at)) : 'Not started'}<br/>${job.finished_at ? escapeHtml(formatDateTime(job.finished_at)) : '—'}</td>
                <td class="small num">${job.sources_checked}/${job.sources_total} checked${job.sources_failed ? ` <span class="text-danger">(${job.sources_failed} failed)</span>` : ''}</td>
                <td class="small num">${job.records_inserted} new · ${job.records_updated} updated</td>
                <td class="tiny muted" style="max-width:260px">${job.error_summary ? escapeHtml(job.error_summary) : 'No errors recorded'}</td>
              </tr>`).join('')}</tbody>
            </table></div>`
          : emptyState({
              iconName: 'clock',
              title: 'No research jobs yet.',
              message: 'The scheduler creates a job every 12 hours by default. You can also run one manually once sources exist.',
            })}
      </section>

      <section class="card section-gap">
        <div class="card-head"><h2>Mandi prices awaiting review</h2>${badge(String(pending.length), pending.length ? 'info' : 'neutral')}</div>
        ${pending.length
          ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Crop</th><th>Market</th><th class="text-right">Price</th><th>Unit</th><th>Reported</th><th>Collected</th><th>Source</th><th></th></tr></thead>
              <tbody>${pending.map((price) => `<tr>
                <td><span class="cell-main">${escapeHtml(price.crop_name)}</span></td>
                <td>${escapeHtml(price.market_name)}<div class="cell-sub">${escapeHtml(price.district_name)}</div></td>
                <td class="cell-amount">${price.price_min || price.price_max ? `${price.price_min ? PKR(price.price_min) : '—'} – ${price.price_max ? PKR(price.price_max) : '—'}` : PKR(price.price_modal)}</td>
                <td class="small">${escapeHtml(price.unit)}</td>
                <td class="tiny">${escapeHtml(formatDate(price.reported_on))}</td>
                <td class="tiny">${escapeHtml(formatDateTime(price.collected_at))}</td>
                <td>${escapeHtml(price.source_name)}<br/>${sourceLink(price.source_url, 'Open')}</td>
                <td><div class="row-actions">
                  <button class="btn btn-secondary btn-sm" type="button" data-verify-mandi="${price.id}" data-decision="verified">Verify</button>
                  <button class="btn btn-ghost btn-sm text-danger" type="button" data-verify-mandi="${price.id}" data-decision="rejected">Reject</button>
                </div></td>
              </tr>`).join('')}</tbody>
            </table></div>`
          : emptyState({
              iconName: 'check',
              title: 'No mandi prices are waiting for review.',
              message: 'Collected prices appear here before they are shown in Mandi Rates. Only verified records are displayed to users.',
            })}
      </section>`;

    wire(status);
  }

  function wire(status) {
    bodyEl.querySelector('#add-source')?.addEventListener('click', openSourceModal);
    bodyEl.querySelector('[data-add-source]')?.addEventListener('click', openSourceModal);

    bodyEl.querySelectorAll('[data-toggle-source]').forEach((button) =>
      button.addEventListener('click', async () => {
        try {
          await api.patch(`/api/admin/sources/${button.dataset.toggleSource}`, {
            isEnabled: button.dataset.enabled !== 'true',
          });
          toast('Source updated.', 'success');
          loadAll();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );

    bodyEl.querySelectorAll('[data-delete-source]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete research source?', message: 'Sources with collected records cannot be deleted. Disable them instead.', confirmLabel: 'Delete', danger: true }))) return;
        try {
          await api.del(`/api/admin/sources/${button.dataset.deleteSource}`);
          toast('Source deleted.', 'success');
          loadAll();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );

    bodyEl.querySelector('#schedule-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target;
      try {
        await api.patch('/api/admin/research/schedule', {
          intervalHours: Number(form.intervalHours.value),
          isPaused: form.isPaused.checked,
        });
        toast('Research schedule saved.', 'success');
        loadAll();
      } catch (error) {
        toast(errorMessage(error), 'error');
      }
    });

    bodyEl.querySelector('#run-now')?.addEventListener('click', async () => {
      try {
        await api.post('/api/admin/research/trigger', { jobType: 'full' });
        toast('Research job queued. The worker will pick it up.', 'success');
        loadAll();
      } catch (error) {
        toast(errorMessage(error), 'error');
      }
    });

    bodyEl.querySelector('#trigger-job')?.addEventListener('click', async () => {
      const jobType = bodyEl.querySelector('#job-type').value;
      try {
        await api.post('/api/admin/research/trigger', { jobType });
        toast('Research job queued.', 'success');
        loadAll();
      } catch (error) {
        toast(errorMessage(error), 'error');
      }
    });

    bodyEl.querySelectorAll('[data-verify-mandi]').forEach((button) =>
      button.addEventListener('click', async () => {
        try {
          await api.post(`/api/admin/mandi/${button.dataset.verifyMandi}/verify`, {
            decision: button.dataset.decision,
          });
          toast(button.dataset.decision === 'verified' ? 'Price verified and published.' : 'Price rejected.', 'success');
          loadAll();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );
  }

  function openSourceModal() {
    const modal = openModal({
      title: 'Add research source',
      subtitle: 'Credentials are read from server environment variables only.',
      size: 'modal-lg',
      body: `<form id="source-form" class="form-grid">
        <div class="field"><label for="src-key">Key</label><input class="input" id="src-key" name="key" placeholder="e.g. amis-punjab" maxlength="64" required /></div>
        <div class="field"><label for="src-name">Display name</label><input class="input" id="src-name" name="name" maxlength="200" required /></div>
        <div class="field"><label for="src-type">Source type</label><select class="select" id="src-type" name="sourceType">${SOURCE_TYPES.map((type) => `<option value="${type}">${titleCase(type)}</option>`).join('')}</select></div>
        <div class="field"><label for="src-purpose">Purpose</label><select class="select" id="src-purpose" name="purpose">${PURPOSES.map((purpose) => `<option value="${purpose}">${titleCase(purpose)}</option>`).join('')}</select></div>
        <div class="field span-2"><label for="src-url">Base URL / feed / endpoint</label><input class="input" id="src-url" name="baseUrl" placeholder="https://..." required /></div>
        <div class="field"><label for="src-reliability">Reliability</label><select class="select" id="src-reliability" name="reliability">${RELIABILITY.map((item) => `<option value="${item}">${titleCase(item)}</option>`).join('')}</select></div>
        <div class="field"><label for="src-cred">Credential env var <span class="optional">(optional)</span></label><input class="input" id="src-cred" name="credentialEnvVar" placeholder="SEARCH_API_KEY" maxlength="100" /></div>
        <div class="field span-2"><label for="src-config">Parser config (JSON) <span class="optional">(optional)</span></label>
          <textarea class="textarea mono" id="src-config" name="config" rows="6" placeholder='e.g. {"itemSelector":"article","titleSelector":"h2","linkSelector":"h2 a","dateSelector":"time"}'></textarea>
          <span class="hint">RSS usually needs no config. JSON API needs itemsPath and field mappings. HTML list pages need selectors. Mandi sources need mandiMapping. See docs/DATA_COLLECTION.md.</span>
        </div>
        <div class="field span-2">
          <label class="checkbox-row"><input type="checkbox" name="requiresCredentials" /> This source requires credentials</label>
          <label class="checkbox-row"><input type="checkbox" name="isEnabled" /> Enable immediately (only if configuration is complete)</label>
        </div>
        <div class="span-2" data-form-error></div>
      </form>`,
      footer: `<button type="button" class="btn btn-secondary" data-cancel>Cancel</button>
               <button type="submit" class="btn" form="source-form" data-submit>Add source</button>`,
    });

    const form = modal.element.querySelector('#source-form');
    modal.element.querySelector('[data-cancel]').addEventListener('click', modal.close);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError(form, '');
      let parsedConfig = {};
      const configText = form.config.value.trim();
      if (configText) {
        try {
          parsedConfig = JSON.parse(configText);
        } catch {
          formError(form, 'Parser config is not valid JSON.');
          return;
        }
      }
      const data = fromForm(form);
      try {
        await withBusyButton(modal.element.querySelector('[data-submit]'), async () => {
          await api.post('/api/admin/sources', {
            key: data.key,
            name: data.name,
            sourceType: data.sourceType,
            purpose: data.purpose,
            baseUrl: data.baseUrl,
            reliability: data.reliability,
            credentialEnvVar: data.credentialEnvVar || undefined,
            requiresCredentials: form.requiresCredentials.checked,
            isEnabled: form.isEnabled.checked,
            config: parsedConfig,
          });
          modal.close();
          toast('Research source added.', 'success');
          loadAll();
        });
      } catch (error) {
        formError(form, errorMessage(error));
      }
    });
  }

  root.querySelector('#system-refresh').addEventListener('click', loadAll);
  await loadAll();
}
