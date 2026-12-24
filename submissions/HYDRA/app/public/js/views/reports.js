'use strict';

import { api } from '../api.js';
import { donutChart, groupedBarChart, lineChart } from '../charts.js';
import { badge, emptyState, icon } from '../ui.js';
import {
  PKR,
  PKRCompact,
  escapeHtml,
  formatDate,
  monthStart,
  todayISO,
  titleCase,
} from '../utils.js';

export async function render(root, ctx) {
  const state = { from: monthStart(todayISO()), to: todayISO(), tab: 'finance' };

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Money</div>
        <h1>Reports &amp; Analytics</h1>
        <p>Charts are drawn only from stored records. Empty periods show an empty state, never placeholder values.</p>
      </div>
      <div class="page-actions page-actions-form">
        <div class="field"><label class="tiny" for="report-from">From</label><input class="input" type="date" id="report-from" value="${state.from}" /></div>
        <div class="field"><label class="tiny" for="report-to">To</label><input class="input" type="date" id="report-to" value="${state.to}" /></div>
        <button class="btn btn-secondary" type="button" id="report-apply">Apply</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head" style="padding-bottom:0;border-bottom:0">
        <div class="tabs" role="tablist" aria-label="Report type">
          <button class="tab" role="tab" data-tab="finance" aria-selected="true">Personal finance</button>
          <button class="tab" role="tab" data-tab="dehat" aria-selected="false">Dehat profitability</button>
        </div>
      </div>
      <div id="report-body"><div class="loading-row"><span class="spinner spinner-dark"></span> Building report…</div></div>
    </div>`;

  const bodyEl = root.querySelector('#report-body');

  async function load() {
    bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Building report…</div>`;
    if (state.tab === 'finance') {
      const data = await api.get(`/api/finance/reports?from=${state.from}&to=${state.to}`);
      if (ctx.isStale()) return;
      renderFinance(data);
    } else {
      const data = await api.get('/api/dehat/financials');
      if (ctx.isStale()) return;
      renderDehat(data.items);
    }
  }

  function renderFinance(data) {
    if (!data.summary.hasData) {
      bodyEl.innerHTML = emptyState({
        iconName: 'chart',
        title: 'No financial records in this date range.',
        message: 'Add income or expenses in Personal Finance, then return here for the monthly and category breakdowns.',
      });
      return;
    }

    const months = data.monthlySeries.items || [];
    const groups = months.map((month) => ({
      label: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Karachi' }).format(new Date(`${String(month.month).slice(0, 10)}T00:00:00Z`)),
      values: [Number(month.income), Number(month.expenses)],
    }));
    const expensesByCategory = data.categories.items
      .filter((category) => category.kind === 'expense')
      .map((category) => ({ label: category.name, value: Number(category.total) }));
    const savingsPoints = months.map((month) => ({
      label: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Karachi' }).format(new Date(`${String(month.month).slice(0, 10)}T00:00:00Z`)),
      value: Number(month.savings),
    }));

    bodyEl.innerHTML = `<div class="card-body stack-5">
      <div class="stat-grid">
        <div class="stat stat-accent"><span class="stat-label">Income</span><span class="stat-value">${PKR(data.summary.income)}</span></div>
        <div class="stat stat-gold"><span class="stat-label">Expenses</span><span class="stat-value">${PKR(data.summary.expenses)}</span></div>
        <div class="stat"><span class="stat-label">Savings</span><span class="stat-value ${Number(data.summary.savings) < 0 ? 'text-danger' : ''}">${PKR(data.summary.savings)}</span></div>
        <div class="stat"><span class="stat-label">Transactions</span><span class="stat-value">${data.summary.transactionCount}</span></div>
      </div>

      <div class="grid-2">
        <div class="card"><div class="card-head"><h2>Income vs expenses</h2></div><div class="card-body">
          ${groupedBarChart({ groups, series: [{ name: 'Income', color: '#0b5c46' }, { name: 'Expenses', color: '#d9a441' }], ariaLabel: 'Monthly income and expenses', formatValue: PKRCompact }) || '<p class="small muted">Not enough records for a monthly chart.</p>'}
        </div></div>
        <div class="card"><div class="card-head"><h2>Expense categories</h2></div><div class="card-body">
          ${donutChart({ items: expensesByCategory, ariaLabel: 'Expenses by category', formatValue: PKRCompact }) || '<p class="small muted">No expenses recorded in this range.</p>'}
        </div></div>
      </div>

      <div class="card"><div class="card-head"><h2>Savings trend</h2></div><div class="card-body">
        ${lineChart({ points: savingsPoints, ariaLabel: 'Monthly savings trend', formatValue: PKRCompact }) || '<p class="small muted">No trend available.</p>'}
      </div></div>

      <div class="card"><div class="card-head"><h2>Monthly table</h2></div>
        <div class="table-wrap"><table class="data-table" style="min-width:0">
          <thead><tr><th>Month</th><th class="text-right">Income</th><th class="text-right">Expenses</th><th class="text-right">Savings</th></tr></thead>
          <tbody>${months.map((month) => `<tr>
            <td>${escapeHtml(formatDate(month.month))}</td>
            <td class="cell-amount">${PKR(month.income)}</td>
            <td class="cell-amount">${PKR(month.expenses)}</td>
            <td class="cell-amount ${Number(month.savings) < 0 ? 'text-danger' : 'text-success'}">${PKR(month.savings)}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  }

  function renderDehat(items) {
    if (!items || items.length === 0) {
      bodyEl.innerHTML = emptyState({
        iconName: 'leaf',
        title: 'No crop records to report yet.',
        message: 'Add farms and crops with expenses and sales in Dehat, then return here for profitability.',
      });
      return;
    }

    const chartItems = [...items]
      .sort((a, b) => Number(b.sales) - Number(a.sales))
      .slice(0, 8);
    const groups = chartItems.map((crop) => ({
      label: crop.crop_name.length > 12 ? `${crop.crop_name.slice(0, 11)}…` : crop.crop_name,
      values: [Number(crop.sales), Number(crop.expenses)],
    }));

    bodyEl.innerHTML = `<div class="card-body stack-5">
      <div class="alert alert-info">${icon('info', 16)}<div>This tab covers all recorded crops, not the date range above. “Net profit” is total sales minus expenses; “outstanding” is sales not yet received.</div></div>
      ${groupedBarChart({ groups, series: [{ name: 'Sales', color: '#0b5c46' }, { name: 'Expenses', color: '#d9a441' }], ariaLabel: 'Sales and expenses by crop', formatValue: PKRCompact })}
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Crop</th><th>Farm</th><th>Status</th><th class="text-right">Expenses</th><th class="text-right">Sales</th><th class="text-right">Received</th><th class="text-right">Outstanding</th><th class="text-right">Net profit</th></tr></thead>
        <tbody>${items.map((crop) => `<tr>
          <td><span class="cell-main">${escapeHtml(crop.crop_name)}</span><div class="cell-sub">${titleCase(crop.season)}</div></td>
          <td>${escapeHtml(crop.farm_name)}</td>
          <td>${badge(titleCase(crop.status), crop.status === 'growing' ? 'success' : 'neutral')}</td>
          <td class="cell-amount">${PKR(crop.expenses)}</td>
          <td class="cell-amount">${PKR(crop.sales)}</td>
          <td class="cell-amount">${PKR(crop.received)}</td>
          <td class="cell-amount ${Number(crop.outstanding) > 0 ? 'text-warning' : ''}">${PKR(crop.outstanding)}</td>
          <td class="cell-amount ${Number(crop.netProfit) < 0 ? 'text-danger' : 'text-success'}">${PKR(crop.netProfit)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  root.querySelector('#report-apply').addEventListener('click', () => {
    state.from = root.querySelector('#report-from').value || state.from;
    state.to = root.querySelector('#report-to').value || state.to;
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

  await load();
}
