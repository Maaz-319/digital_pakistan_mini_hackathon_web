'use strict';

import { donutChart, groupedBarChart } from '../charts.js';
import { emptyState, icon } from '../ui.js';
import { PKR, PKRCompact, escapeHtml, formatNumber } from '../utils.js';

const CAPITAL_FIELDS = [
  ['initialInvestment', 'Initial investment', 'General setup, deposits or working cash'],
  ['machineryCost', 'Machinery cost', 'Tractor, harvester, tools or equipment'],
  ['landSetupCost', 'Land / rental setup', 'Lease advance, land preparation or shed'],
];

const MONTHLY_FIELDS = [
  ['operatingExpenses', 'Operating expenses', 'Fuel, maintenance, utilities'],
  ['labourCost', 'Labour', 'Monthly wages or seasonal labour share'],
  ['transportCost', 'Transportation', 'Farm-to-market movement'],
  ['otherMonthlyCost', 'Other monthly costs', 'Anything else you pay each month'],
];

export function render(root) {
  const inputHtml = (fields) =>
    fields
      .map(
        ([name, label, hint]) => `<div class="field">
          <label for="calc-${name}">${escapeHtml(label)}</label>
          <div class="input-group">
            <input class="input" id="calc-${name}" name="${name}" inputmode="decimal" placeholder="0" value="" />
            <span class="input-suffix">PKR</span>
          </div>
          <span class="hint">${escapeHtml(hint)}</span>
        </div>`
      )
      .join('');

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Planning tool</div>
        <h1>Investment Calculator</h1>
        <p>Enter your own assumptions to estimate capital, monthly profit and payback. These are arithmetic results, not verified market figures.</p>
      </div>
    </div>
    <div class="calculator-layout">
      <form class="card calculator-form" id="calculator-form" autocomplete="off">
        <div class="card-head"><h2>${icon('calculator', 17)} Your assumptions</h2></div>
        <div class="card-body stack-6">
          <fieldset class="calc-fieldset">
            <legend>One-time capital</legend>
            <div class="stack-4">${inputHtml(CAPITAL_FIELDS)}</div>
          </fieldset>
          <fieldset class="calc-fieldset">
            <legend>Monthly costs</legend>
            <div class="stack-4">${inputHtml(MONTHLY_FIELDS)}</div>
          </fieldset>
          <fieldset class="calc-fieldset">
            <legend>Monthly revenue</legend>
            <div class="field">
              <label for="calc-expectedMonthlySales">Expected monthly sales</label>
              <div class="input-group">
                <input class="input" id="calc-expectedMonthlySales" name="expectedMonthlySales" inputmode="decimal" placeholder="0" />
                <span class="input-suffix">PKR</span>
              </div>
              <span class="hint">What you expect to sell in an average month</span>
            </div>
          </fieldset>
          <button class="btn btn-ghost btn-sm" type="button" id="calc-reset">${icon('refresh', 14)} Reset assumptions</button>
        </div>
      </form>

      <div class="calculator-results">
        <div class="alert alert-info">${icon('info', 16)}<div><strong>Estimate only.</strong> Every output below is calculated from the numbers you typed. It is not a verified market rate, quotation or guaranteed return.</div></div>
        <div id="calc-output"></div>
      </div>
    </div>`;

  const form = root.querySelector('#calculator-form');
  const output = root.querySelector('#calc-output');
  const names = [...CAPITAL_FIELDS, ...MONTHLY_FIELDS].map(([name]) => name).concat('expectedMonthlySales');

  function values() {
    const result = {};
    for (const name of names) {
      const raw = form.elements[name].value.trim().replace(/,/g, '');
      result[name] = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(result[name]) || result[name] < 0) result[name] = 0;
    }
    return result;
  }

  function calculate() {
    const input = values();
    const oneTime =
      input.initialInvestment + input.machineryCost + input.landSetupCost;
    const monthlyCosts =
      input.operatingExpenses + input.labourCost + input.transportCost + input.otherMonthlyCost;
    const monthlyProfit = input.expectedMonthlySales - monthlyCosts;
    const annualProfit = monthlyProfit * 12;
    const paybackMonths = monthlyProfit > 0 && oneTime > 0 ? oneTime / monthlyProfit : null;
    const annualRoi = oneTime > 0 ? (annualProfit / oneTime) * 100 : null;
    const touched = names.some((name) => input[name] > 0);

    if (!touched) {
      output.innerHTML = `<div class="card">${emptyState({
        iconName: 'calculator',
        title: 'Enter your assumptions to see an estimate.',
        message: 'Fill in any of the fields on the left. Results update as you type and are clearly labelled as estimates.',
      })}</div>`;
      return;
    }

    const capitalChart = donutChart({
      items: CAPITAL_FIELDS.map(([name, label]) => ({ label, value: input[name] })).filter((item) => item.value > 0),
      ariaLabel: 'One-time capital composition from your assumptions',
      formatValue: PKRCompact,
    });

    const monthlyChart = groupedBarChart({
      groups: [
        {
          label: 'Monthly',
          values: [monthlyCosts, input.expectedMonthlySales],
        },
      ],
      series: [
        { name: 'Monthly costs', color: '#d9a441' },
        { name: 'Expected monthly sales', color: '#0b5c46' },
      ],
      height: 200,
      ariaLabel: 'Monthly costs compared with expected monthly sales',
      formatValue: PKRCompact,
    });

    output.innerHTML = `<div class="card">
        <div class="card-head"><h2>Estimated outcome</h2><span class="badge badge-gold">User assumptions</span></div>
        <div class="card-body stack-4">
          <div class="mini-stat-grid">
            <div class="mini-stat"><span>One-time capital</span><strong>${PKR(oneTime)}</strong></div>
            <div class="mini-stat"><span>Monthly costs</span><strong>${PKR(monthlyCosts)}</strong></div>
            <div class="mini-stat"><span>Monthly profit</span><strong class="${monthlyProfit < 0 ? 'text-danger' : 'text-success'}">${PKR(monthlyProfit)}</strong></div>
            <div class="mini-stat"><span>Annual profit</span><strong class="${annualProfit < 0 ? 'text-danger' : 'text-success'}">${PKR(annualProfit)}</strong></div>
            <div class="mini-stat"><span>Payback period</span><strong>${paybackMonths === null ? 'Not achievable' : `${formatNumber(paybackMonths.toFixed(1))} months`}</strong></div>
            <div class="mini-stat"><span>Annual return on capital</span><strong>${annualRoi === null ? '—' : `${formatNumber(annualRoi.toFixed(1))}%`}</strong></div>
          </div>
          ${monthlyProfit <= 0 ? `<div class="alert alert-warning">${icon('alert', 16)}<div>With these assumptions, monthly costs equal or exceed monthly sales, so there is no payback estimate.</div></div>` : ''}
          <p class="tiny muted">Payback = one-time capital ÷ monthly profit. Annual return = annual profit ÷ one-time capital. No taxes, depreciation or inflation are modelled.</p>
        </div>
      </div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><h2>Capital composition</h2></div><div class="card-body">${capitalChart || '<p class="small muted">No one-time capital entered.</p>'}</div></div>
        <div class="card"><div class="card-head"><h2>Monthly comparison</h2></div><div class="card-body">${monthlyChart || '<p class="small muted">No monthly figures entered.</p>'}</div></div>
      </div>`;
  }

  form.addEventListener('input', calculate);
  form.addEventListener('submit', (event) => event.preventDefault());
  root.querySelector('#calc-reset').addEventListener('click', () => {
    form.reset();
    calculate();
  });
  calculate();
}
