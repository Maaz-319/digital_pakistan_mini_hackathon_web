'use strict';

import { api, errorMessage } from '../api.js';
import { locationFieldsHtml, wireLocationFields } from '../geo.js';
import {
  alertBox,
  badge,
  confirmDialog,
  emptyState,
  formError,
  icon,
  openModal,
  toast,
  withBusyButton,
} from '../ui.js';
import {
  PKR,
  escapeHtml,
  formatDate,
  fromForm,
  titleCase,
  todayISO,
} from '../utils.js';

const SEASONS = ['kharif', 'rabi', 'zaid', 'perennial', 'other'];
const CROP_STATUSES = ['planned', 'growing', 'harvested', 'sold', 'closed', 'failed'];
const EXPENSE_CATEGORIES = ['seeds', 'fertilizer', 'pesticide', 'labour', 'irrigation', 'machinery', 'transport', 'land_preparation', 'harvesting', 'other'];
const OWNERSHIP = ['owned', 'leased', 'shared', 'other'];

function modalForm({ title, subtitle = '', body, submitLabel = 'Save', size = '', onSubmit }) {
  const modal = openModal({
    title,
    subtitle,
    size,
    body,
    footer: `<button type="button" class="btn btn-secondary" data-cancel>Cancel</button>
             <button type="submit" class="btn" form="modal-form" data-submit>${escapeHtml(submitLabel)}</button>`,
  });
  const form = modal.element.querySelector('#modal-form');
  modal.element.querySelector('[data-cancel]').addEventListener('click', modal.close);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError(form, '');
    try {
      await withBusyButton(modal.element.querySelector('[data-submit]'), () => onSubmit(form, modal));
    } catch (error) {
      formError(form, errorMessage(error));
    }
  });
  return modal;
}

export async function render(root, ctx) {
  const state = { tab: 'farms', selectedCropId: null };
  let farms = [];
  let crops = [];

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Agriculture</div>
        <h1>Dehat</h1>
        <p>Farms, land, crops, costs, sales and payments. Net profit uses your recorded sales minus recorded expenses; outstanding payments stay separate.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" type="button" id="dehat-add-farm">${icon('plus', 15)} Add farm</button>
        <button class="btn" type="button" id="dehat-add-crop">${icon('plus', 15)} Add crop</button>
      </div>
    </div>
    <div id="dehat-overview"></div>
    <div class="card section-gap">
      <div class="card-head" style="padding-bottom:0;border-bottom:0">
        <div class="tabs" role="tablist" aria-label="Dehat sections">
          <button class="tab" role="tab" data-tab="farms" aria-selected="true">Farms</button>
          <button class="tab" role="tab" data-tab="crops" aria-selected="false">Crops</button>
        </div>
      </div>
      <div id="dehat-body"></div>
    </div>`;

  const overviewEl = root.querySelector('#dehat-overview');
  const bodyEl = root.querySelector('#dehat-body');

  async function load() {
    bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Loading your farm records…</div>`;
    const [overview, farmData, cropData] = await Promise.all([
      api.get('/api/dehat/overview'),
      api.get('/api/dehat/farms'),
      api.get('/api/dehat/crops'),
    ]);
    if (ctx.isStale()) return;
    farms = farmData.items;
    crops = cropData.items;

    overviewEl.innerHTML = overview.hasData
      ? `<div class="stat-grid">
          <div class="stat"><span class="stat-label">Farms</span><span class="stat-value">${overview.farms}</span><span class="stat-meta">${overview.crops} crops recorded</span></div>
          <div class="stat"><span class="stat-label">Land area</span><span class="stat-value">${Number(overview.land_area_acres).toLocaleString('en-PK')}</span><span class="stat-meta">acres in land records</span></div>
          <div class="stat stat-accent"><span class="stat-label">Net profit / loss</span><span class="stat-value ${Number(overview.netProfit) < 0 ? 'text-danger' : ''}">${PKR(overview.netProfit)}</span><span class="stat-meta">Sales ${PKR(overview.sales)} − expenses ${PKR(overview.expenses)}</span></div>
          <div class="stat stat-gold"><span class="stat-label">Outstanding payments</span><span class="stat-value">${PKR(overview.outstanding)}</span><span class="stat-meta">Received ${PKR(overview.received)} of ${PKR(overview.sales)}</span></div>
        </div>`
      : `<div class="card">${emptyState({
          iconName: 'leaf',
          title: 'No farm records yet.',
          message: 'Create your first farm to record land, crops, farming costs, buyers and payments.',
          actionHtml: '<button class="btn btn-secondary btn-sm" type="button" data-add-farm>Add a farm</button>',
        })}</div>`;

    if (state.tab === 'farms') renderFarms();
    else renderCrops();

    overviewEl.querySelector('[data-add-farm]')?.addEventListener('click', () => openFarmModal());
  }

  function renderFarms() {
    bodyEl.innerHTML = farms.length
      ? `<div class="card-body grid-2">${farms
          .map((farm) => `<div class="farm-card ${farm.is_archived ? 'is-archived' : ''}">
            <div class="row-between">
              <h3>${escapeHtml(farm.name)}</h3>
              ${farm.is_archived ? badge('Archived', 'neutral') : badge(`${farm.crop_count} crops`, 'brand')}
            </div>
            <div class="tiny muted">${[farm.tehsil_name, farm.district_name, farm.province_name].filter(Boolean).map(escapeHtml).join(' · ') || 'No location recorded'}${farm.village ? ` · ${escapeHtml(farm.village)}` : ''}</div>
            <div class="farm-meta">
              <span>${farm.total_area_acres ? `${Number(farm.total_area_acres).toLocaleString('en-PK')} acres total` : 'Area not recorded'}</span>
              <span>${Number(farm.land_area_acres).toLocaleString('en-PK')} acres in land records</span>
            </div>
            <div class="row" style="gap:6px">
              <button class="btn btn-secondary btn-sm" type="button" data-land="${farm.id}">Land records</button>
              <button class="btn btn-ghost btn-sm" type="button" data-edit-farm="${farm.id}">Edit</button>
              <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-farm="${farm.id}" aria-label="Delete farm">${icon('trash', 14)}</button>
            </div>
          </div>`)
          .join('')}</div>`
      : emptyState({
          iconName: 'leaf',
          title: 'No farms recorded yet.',
          message: 'A farm holds your land records and crops. Add one to begin.',
          actionHtml: '<button class="btn btn-secondary btn-sm" type="button" data-add-farm>Add a farm</button>',
        });

    bodyEl.querySelector('[data-add-farm]')?.addEventListener('click', () => openFarmModal());
    bodyEl.querySelectorAll('[data-edit-farm]').forEach((button) =>
      button.addEventListener('click', () => {
        const farm = farms.find((item) => String(item.id) === button.dataset.editFarm);
        openFarmModal(farm);
      })
    );
    bodyEl.querySelectorAll('[data-land]').forEach((button) =>
      button.addEventListener('click', () => {
        const farm = farms.find((item) => String(item.id) === button.dataset.land);
        openLandRecords(farm);
      })
    );
    bodyEl.querySelectorAll('[data-delete-farm]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete farm?', message: 'Farms with crop records cannot be deleted. This is permanent.', confirmLabel: 'Delete', danger: true }))) return;
        try {
          await api.del(`/api/dehat/farms/${button.dataset.deleteFarm}`);
          toast('Farm deleted.', 'success');
          load();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );
  }

  function renderCrops() {
    const rows = crops.length
      ? crops.map((crop) => `<tr>
          <td><span class="cell-main">${escapeHtml(crop.name)}</span><div class="cell-sub">${escapeHtml(crop.farm_name)} · ${titleCase(crop.season)}</div></td>
          <td>${badge(titleCase(crop.status), crop.status === 'growing' ? 'success' : crop.status === 'failed' ? 'danger' : 'neutral')}</td>
          <td class="text-right num">${PKR(crop.total_expenses)}</td>
          <td class="text-right num">${PKR(crop.total_sales)}</td>
          <td class="text-right num">${PKR(crop.received_payments)}</td>
          <td class="text-right num">${PKR(Number(crop.total_sales) - Number(crop.received_payments))}</td>
          <td class="text-right num ${Number(crop.total_sales) - Number(crop.total_expenses) < 0 ? 'text-danger' : 'text-success'}">${PKR(Number(crop.total_sales) - Number(crop.total_expenses))}</td>
          <td><div class="row-actions"><button class="btn btn-secondary btn-sm" type="button" data-manage-crop="${crop.id}">Manage</button></div></td>
        </tr>`).join('')
      : `<tr><td colspan="8"><div class="table-empty">No crops recorded yet. Add a crop to track its costs, sales and payments.</div></td></tr>`;

    bodyEl.innerHTML = `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Crop</th><th>Status</th><th class="text-right">Expenses</th><th class="text-right">Sales</th><th class="text-right">Received</th><th class="text-right">Outstanding</th><th class="text-right">Net profit</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div id="crop-detail"></div>`;

    bodyEl.querySelectorAll('[data-manage-crop]').forEach((button) =>
      button.addEventListener('click', () => {
        state.selectedCropId = button.dataset.manageCrop;
        loadCropDetail();
      })
    );
    if (state.selectedCropId) loadCropDetail().catch(() => {});
  }

  async function loadCropDetail() {
    const detailEl = bodyEl.querySelector('#crop-detail');
    if (!detailEl || !state.selectedCropId) return;
    detailEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Loading crop ledger…</div>`;
    const cropId = state.selectedCropId;
    const [crop, financials, expenseList, saleList] = await Promise.all([
      api.get(`/api/dehat/crops/${cropId}`),
      api.get(`/api/dehat/crops/${cropId}/financials`),
      api.get(`/api/dehat/crops/${cropId}/expenses`),
      api.get(`/api/dehat/crops/${cropId}/sales`),
    ]);
    if (ctx.isStale()) return;
    const paymentsBySale = new Map();
    for (const sale of saleList.items) {
      paymentsBySale.set(sale.id, (await api.get(`/api/dehat/sales/${sale.id}/payments`)).items);
    }
    if (ctx.isStale()) return;

    const expenseRows = expenseList.items.length
      ? expenseList.items.map((expense) => `<tr>
          <td>${escapeHtml(formatDate(expense.incurred_on))}</td>
          <td>${badge(titleCase(expense.category), 'neutral')}</td>
          <td>${escapeHtml(expense.description || expense.vendor || '—')}</td>
          <td class="cell-amount">${PKR(expense.amount, { decimals: 2 })}</td>
          <td><button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-expense="${expense.id}" aria-label="Delete expense">${icon('trash', 14)}</button></td>
        </tr>`).join('')
      : `<tr><td colspan="5"><div class="table-empty">No expenses recorded for this crop.</div></td></tr>`;

    const saleCards = saleList.items.length
      ? saleList.items.map((sale) => {
          const payments = paymentsBySale.get(sale.id) || [];
          return `<div class="sale-card">
            <div class="row-between">
              <div>
                <div class="strong small">${escapeHtml(sale.buyer_name || 'Buyer not recorded')} <span class="muted tiny">· ${escapeHtml(formatDate(sale.sold_on))}</span></div>
                <div class="tiny muted">${Number(sale.quantity).toLocaleString('en-PK')} ${escapeHtml(sale.unit)}${sale.unit_price ? ` @ ${PKR(sale.unit_price, { decimals: 2 })}` : ''}</div>
              </div>
              <div class="text-right">
                <div class="strong num small">${PKR(sale.total_amount)}</div>
                <div class="tiny ${Number(sale.outstanding) > 0 ? 'text-warning' : 'text-success'}">${Number(sale.outstanding) > 0 ? `${PKR(sale.outstanding)} outstanding` : 'Fully paid'}</div>
              </div>
            </div>
            <details class="sale-payments">
              <summary>Payments · received ${PKR(sale.received)} of ${PKR(sale.total_amount)}</summary>
              ${payments.length ? `<ul class="payment-list">${payments.map((payment) => `<li>
                <span>${escapeHtml(formatDate(payment.received_on))} ${payment.method ? `· ${escapeHtml(payment.method)}` : ''}</span>
                <span class="row" style="gap:6px"><span class="num">${PKR(payment.amount, { decimals: 2 })}</span>
                <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-payment="${payment.id}" aria-label="Delete payment">${icon('trash', 12)}</button></span>
              </li>`).join('')}</ul>` : `<p class="tiny muted">No payments received yet.</p>`}
              <form class="inline-form" data-payment-form="${sale.id}" style="padding:8px 0 2px">
                <div class="field"><label>Amount (PKR)</label><input class="input" name="amount" inputmode="decimal" required /></div>
                <div class="field"><label>Received on</label><input class="input" name="receivedOn" type="date" value="${todayISO()}" required /></div>
                <div class="field"><label>Method</label><input class="input" name="method" maxlength="60" placeholder="Cash" /></div>
                <button class="btn btn-secondary btn-sm" type="submit">Add payment</button>
              </form>
            </details>
          </div>`;
        }).join('')
      : emptyState({ iconName: 'bank', title: 'No sales recorded for this crop.', message: 'Record a sale, then add the payments you actually receive.' });

    detailEl.innerHTML = `<div class="crop-detail">
      <div class="crop-detail-head">
        <div>
          <div class="row row-wrap" style="gap:8px">
            <h2>${escapeHtml(crop.name)}${crop.variety ? ` <span class="muted" style="font-family:var(--font-body);font-size:.8rem">· ${escapeHtml(crop.variety)}</span>` : ''}</h2>
            ${badge(titleCase(crop.status), 'brand')}
          </div>
          <div class="tiny muted">${escapeHtml(crop.farm_name)} · ${titleCase(crop.season)}${crop.sown_on ? ` · sown ${escapeHtml(formatDate(crop.sown_on))}` : ''}</div>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-close-detail>Close ${icon('close', 14)}</button>
      </div>

      <div class="mini-stat-grid">
        <div class="mini-stat"><span>Expenses</span><strong>${PKR(financials.expenses)}</strong></div>
        <div class="mini-stat"><span>Total sales</span><strong>${PKR(financials.sales)}</strong></div>
        <div class="mini-stat"><span>Received</span><strong>${PKR(financials.received)}</strong></div>
        <div class="mini-stat"><span>Outstanding</span><strong class="${Number(financials.outstanding) > 0 ? 'text-warning' : ''}">${PKR(financials.outstanding)}</strong></div>
        <div class="mini-stat"><span>Net profit</span><strong class="${Number(financials.netProfit) < 0 ? 'text-danger' : 'text-success'}">${PKR(financials.netProfit)}</strong></div>
        <div class="mini-stat"><span>Cash position</span><strong>${PKR(financials.cashPosition)}</strong></div>
      </div>

      <div class="grid-2" style="align-items:start">
        <div class="stack-3">
          <div class="row-between"><h3>Farming expenses</h3></div>
          <div class="table-wrap"><table class="data-table" style="min-width:0">
            <thead><tr><th>Date</th><th>Category</th><th>Details</th><th class="text-right">Amount</th><th></th></tr></thead>
            <tbody>${expenseRows}</tbody>
          </table></div>
          <form class="inline-form" data-expense-form>
            <div class="field"><label>Category</label><select class="select" name="category">${EXPENSE_CATEGORIES.map((c) => `<option value="${c}">${titleCase(c)}</option>`).join('')}</select></div>
            <div class="field"><label>Amount (PKR)</label><input class="input" name="amount" inputmode="decimal" required /></div>
            <div class="field"><label>Date</label><input class="input" name="incurredOn" type="date" value="${todayISO()}" required /></div>
            <div class="field"><label>Description</label><input class="input" name="description" maxlength="500" placeholder="e.g. DAP fertilizer" /></div>
            <button class="btn btn-secondary btn-sm" type="submit">Add expense</button>
          </form>
        </div>

        <div class="stack-3">
          <div class="row-between"><h3>Sales &amp; payments</h3></div>
          ${saleCards}
          <form class="inline-form" data-sale-form>
            <div class="field"><label>Total amount (PKR)</label><input class="input" name="totalAmount" inputmode="decimal" required /></div>
            <div class="field"><label>Quantity</label><input class="input" name="quantity" inputmode="decimal" required /></div>
            <div class="field"><label>Unit</label><input class="input" name="unit" value="kg" maxlength="20" /></div>
            <div class="field"><label>Buyer</label><input class="input" name="buyerName" maxlength="160" /></div>
            <div class="field"><label>Sold on</label><input class="input" name="soldOn" type="date" value="${todayISO()}" required /></div>
            <button class="btn btn-secondary btn-sm" type="submit">Record sale</button>
          </form>
        </div>
      </div>
    </div>`;

    detailEl.querySelector('[data-close-detail]').addEventListener('click', () => {
      state.selectedCropId = null;
      detailEl.innerHTML = '';
    });

    detailEl.querySelectorAll('[data-delete-expense]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete expense?', message: 'This removes the cost from the crop ledger.', confirmLabel: 'Delete', danger: true }))) return;
        await api.del(`/api/dehat/expenses/${button.dataset.deleteExpense}`);
        toast('Expense deleted.', 'success');
        load();
      })
    );

    detailEl.querySelectorAll('[data-delete-payment]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete payment?', message: 'The payment record will be removed.', confirmLabel: 'Delete', danger: true }))) return;
        await api.del(`/api/dehat/payments/${button.dataset.deletePayment}`);
        toast('Payment deleted.', 'success');
        load();
      })
    );

    detailEl.querySelectorAll('[data-payment-form]').forEach((form) =>
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = fromForm(form);
        try {
          await api.post(`/api/dehat/sales/${form.dataset.paymentForm}/payments`, {
            amount: data.amount,
            receivedOn: data.receivedOn,
            method: data.method || undefined,
          });
          toast('Payment recorded.', 'success');
          load();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );

    detailEl.querySelector('[data-expense-form]').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target;
      const data = fromForm(form);
      try {
        await api.post(`/api/dehat/crops/${cropId}/expenses`, {
          category: data.category,
          amount: data.amount,
          incurredOn: data.incurredOn,
          description: data.description || undefined,
        });
        toast('Expense recorded.', 'success');
        load();
      } catch (error) {
        toast(errorMessage(error), 'error');
      }
    });

    detailEl.querySelector('[data-sale-form]').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target;
      const data = fromForm(form);
      try {
        await api.post(`/api/dehat/crops/${cropId}/sales`, {
          totalAmount: data.totalAmount,
          quantity: data.quantity,
          unit: data.unit || 'kg',
          buyerName: data.buyerName || undefined,
          soldOn: data.soldOn,
        });
        toast('Sale recorded.', 'success');
        load();
      } catch (error) {
        toast(errorMessage(error), 'error');
      }
    });
  }

  // ------------------------------ Modals -----------------------------------

  async function openFarmModal(farm = null) {
    const isEdit = Boolean(farm);
    let locationField = null;
    modalForm({
      title: isEdit ? 'Edit farm' : 'Add farm',
      subtitle: 'Location is optional but helps match district and tehsil research.',
      size: 'modal-lg',
      body: `<form id="modal-form" class="stack-4">
        <div class="field"><label for="farm-name">Farm name</label><input class="input" id="farm-name" name="name" maxlength="120" value="${farm ? escapeHtml(farm.name) : ''}" required /></div>
        <div id="farm-location">${locationFieldsHtml({ prefix: 'farm-loc', initial: { provinceId: farm?.province_id, districtId: farm?.district_id, tehsilId: farm?.tehsil_id } })}</div>
        <div class="form-grid">
          <div class="field"><label for="farm-village">Village / mouza</label><input class="input" id="farm-village" name="village" maxlength="160" value="${farm ? escapeHtml(farm.village || '') : ''}" /></div>
          <div class="field"><label for="farm-area">Total area (acres)</label><input class="input" id="farm-area" name="totalAreaAcres" inputmode="decimal" value="${farm?.total_area_acres || ''}" /></div>
          <div class="field span-2"><label for="farm-notes">Notes</label><textarea class="textarea" id="farm-notes" name="notes" maxlength="2000">${farm ? escapeHtml(farm.notes || '') : ''}</textarea></div>
        </div>
        <div data-form-error></div>
      </form>`,
      submitLabel: isEdit ? 'Save farm' : 'Create farm',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        const location = locationField ? locationField.getValue() : {};
        const payload = {
          name: data.name,
          village: data.village || undefined,
          totalAreaAcres: data.totalAreaAcres || undefined,
          notes: data.notes || undefined,
          provinceId: location.provinceId,
          districtId: location.districtId,
          tehsilId: location.tehsilId,
        };
        if (isEdit) await api.patch(`/api/dehat/farms/${farm.id}`, payload);
        else await api.post('/api/dehat/farms', payload);
        modal.close();
        toast(isEdit ? 'Farm updated.' : 'Farm created.', 'success');
        load();
      },
    });
    locationField = await wireLocationFields(document.getElementById('modal-form'), {
      prefix: 'farm-loc',
      initial: { provinceId: farm?.province_id, districtId: farm?.district_id, tehsilId: farm?.tehsil_id },
    });
  }

  async function openLandRecords(farm) {
    const modal = openModal({
      title: `Land records · ${farm.name}`,
      subtitle: 'Each record is one parcel or ownership entry.',
      size: 'modal-lg',
      body: `<div id="land-body"><div class="loading-row"><span class="spinner spinner-dark"></span> Loading…</div></div>`,
    });

    async function refresh() {
      const container = modal.element.querySelector('#land-body');
      const { items } = await api.get(`/api/dehat/farms/${farm.id}/land-records`);
      container.innerHTML = `<div class="table-wrap"><table class="data-table" style="min-width:0">
          <thead><tr><th>Khasra</th><th>Area</th><th>Ownership</th><th>Lease</th><th></th></tr></thead>
          <tbody>${items.length
            ? items.map((record) => `<tr>
                <td>${escapeHtml(record.khasra_number || '—')}</td>
                <td class="num">${Number(record.area_acres).toLocaleString('en-PK')} acres</td>
                <td>${badge(titleCase(record.ownership), 'neutral')}</td>
                <td class="tiny muted">${record.lease_amount ? PKR(record.lease_amount) : '—'}${record.lease_start ? `<br/>${escapeHtml(formatDate(record.lease_start))} – ${record.lease_end ? escapeHtml(formatDate(record.lease_end)) : 'open'}` : ''}</td>
                <td><button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-land="${record.id}" aria-label="Delete land record">${icon('trash', 14)}</button></td>
              </tr>`).join('')
            : `<tr><td colspan="5"><div class="table-empty">No land records for this farm yet.</div></td></tr>`}</tbody>
        </table></div>
        <form class="inline-form" style="padding:16px 0 0" data-land-form>
          <div class="field"><label>Khasra / survey no.</label><input class="input" name="khasraNumber" maxlength="80" /></div>
          <div class="field"><label>Area (acres)</label><input class="input" name="areaAcres" inputmode="decimal" required /></div>
          <div class="field"><label>Ownership</label><select class="select" name="ownership">${OWNERSHIP.map((o) => `<option value="${o}">${titleCase(o)}</option>`).join('')}</select></div>
          <div class="field"><label>Lease amount (PKR)</label><input class="input" name="leaseAmount" inputmode="decimal" /></div>
          <button class="btn btn-secondary btn-sm" type="submit">Add record</button>
        </form>`;

      container.querySelectorAll('[data-delete-land]').forEach((button) =>
        button.addEventListener('click', async () => {
          if (!(await confirmDialog({ title: 'Delete land record?', message: 'This entry will be removed.', confirmLabel: 'Delete', danger: true }))) return;
          await api.del(`/api/dehat/land-records/${button.dataset.deleteLand}`);
          toast('Land record deleted.', 'success');
          refresh();
          load();
        })
      );

      container.querySelector('[data-land-form]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = fromForm(event.target);
        try {
          await api.post(`/api/dehat/farms/${farm.id}/land-records`, {
            khasraNumber: data.khasraNumber || undefined,
            areaAcres: data.areaAcres,
            ownership: data.ownership,
            leaseAmount: data.leaseAmount || undefined,
          });
          toast('Land record added.', 'success');
          refresh();
          load();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      });
    }
    await refresh();
  }

  function openCropModal() {
    if (farms.length === 0) {
      toast('Add a farm before adding a crop.', 'warning');
      return;
    }
    modalForm({
      title: 'Add crop',
      body: `<form id="modal-form" class="form-grid">
        <div class="field span-2"><label for="crop-farm">Farm</label><select class="select" id="crop-farm" name="farmId" required>${farms.map((farm) => `<option value="${farm.id}">${escapeHtml(farm.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="crop-name">Crop name</label><input class="input" id="crop-name" name="name" maxlength="120" placeholder="e.g. Wheat" required /></div>
        <div class="field"><label for="crop-variety">Variety</label><input class="input" id="crop-variety" name="variety" maxlength="120" /></div>
        <div class="field"><label for="crop-season">Season</label><select class="select" id="crop-season" name="season">${SEASONS.map((s) => `<option value="${s}">${titleCase(s)}</option>`).join('')}</select></div>
        <div class="field"><label for="crop-status">Status</label><select class="select" id="crop-status" name="status">${CROP_STATUSES.map((s) => `<option value="${s}">${titleCase(s)}</option>`).join('')}</select></div>
        <div class="field"><label for="crop-sown">Sown on</label><input class="input" id="crop-sown" name="sownOn" type="date" /></div>
        <div class="field"><label for="crop-area">Area (acres)</label><input class="input" id="crop-area" name="areaAcres" inputmode="decimal" /></div>
        <div class="field span-2"><label for="crop-notes">Notes</label><textarea class="textarea" id="crop-notes" name="notes" maxlength="2000"></textarea></div>
        <div class="span-2" data-form-error></div>
      </form>`,
      submitLabel: 'Add crop',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        await api.post('/api/dehat/crops', {
          farmId: data.farmId,
          name: data.name,
          variety: data.variety || undefined,
          season: data.season,
          status: data.status,
          sownOn: data.sownOn || undefined,
          areaAcres: data.areaAcres || undefined,
          notes: data.notes || undefined,
        });
        modal.close();
        toast('Crop added.', 'success');
        load();
      },
    });
  }

  // ------------------------------ Events -----------------------------------

  root.querySelector('#dehat-add-farm').addEventListener('click', () => openFarmModal());
  root.querySelector('#dehat-add-crop').addEventListener('click', () => openCropModal());
  root.querySelectorAll('[data-tab]').forEach((button) =>
    button.addEventListener('click', () => {
      state.tab = button.dataset.tab;
      state.selectedCropId = null;
      root.querySelectorAll('[data-tab]').forEach((other) =>
        other.setAttribute('aria-selected', String(other === button))
      );
      if (state.tab === 'farms') renderFarms();
      else renderCrops();
    })
  );

  await load();
}
