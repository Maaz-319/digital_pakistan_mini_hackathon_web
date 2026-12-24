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
  progressBar,
  toast,
  withBusyButton,
} from '../ui.js';
import {
  PKR,
  addMonths,
  debounce,
  escapeHtml,
  formatDate,
  fromForm,
  monthLabel,
  monthStart,
  titleCase,
  todayISO,
} from '../utils.js';

const PAGE_SIZE = 12;
const PAYMENT_METHODS = ['Cash', 'Bank transfer', 'JazzCash', 'EasyPaisa', 'Cheque', 'Card', 'Other'];

const monthEnd = (month) => {
  const next = addMonths(month, 1);
  return new Date(new Date(`${next}T00:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10);
};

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
    const submit = modal.element.querySelector('[data-submit]');
    try {
      await withBusyButton(submit, () => onSubmit(form, modal));
    } catch (error) {
      formError(form, errorMessage(error));
    }
  });
  return modal;
}

const categoryOptions = (categories, kind, selectedId, includeNew = false) =>
  categories
    .filter((category) => category.kind === kind)
    .map(
      (category) =>
        `<option value="${category.id}" ${String(selectedId) === String(category.id) ? 'selected' : ''}>${escapeHtml(category.name)}</option>`
    )
    .join('') + (includeNew ? '<option value="__new">+ New category…</option>' : '');

export async function render(root, ctx) {
  const state = { month: monthStart(todayISO()), tab: 'transactions', page: 0, type: '', categoryId: '', search: '' };

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Money</div>
        <h1>Personal Finance</h1>
        <p>Your household income, expenses, budgets and savings goals. Every figure comes from records you enter.</p>
      </div>
      <div class="page-actions">
        <button class="btn" type="button" id="add-transaction">${icon('plus', 16)} Add transaction</button>
      </div>
    </div>
    <div class="card card-pad" id="finance-toolbar">
      <div class="row row-wrap">
        <button class="btn btn-secondary btn-icon" type="button" data-month-shift="-1" aria-label="Previous month">‹</button>
        <input class="input" type="month" id="finance-month" value="${state.month.slice(0, 7)}" style="max-width:170px" aria-label="Month" />
        <button class="btn btn-secondary btn-icon" type="button" data-month-shift="1" aria-label="Next month">›</button>
      </div>
    </div>
    <div class="section-gap" id="finance-summary"></div>
    <div class="card section-gap">
      <div class="card-head" style="padding-bottom:0;border-bottom:0">
        <div class="tabs" role="tablist" aria-label="Personal finance sections">
          ${[
            ['transactions', 'Transactions'],
            ['budgets', 'Budgets'],
            ['goals', 'Savings goals'],
            ['categories', 'Categories'],
          ]
            .map(
              ([key, label]) =>
                `<button class="tab" role="tab" data-tab="${key}" aria-selected="${state.tab === key}">${label}</button>`
            )
            .join('')}
        </div>
      </div>
      <div id="finance-tab-body"></div>
    </div>`;

  const summaryEl = root.querySelector('#finance-summary');
  const bodyEl = root.querySelector('#finance-tab-body');

  let categories = [];
  let loadSeq = 0;

  async function load() {
    const seq = ++loadSeq;
    const from = state.month;
    const to = monthEnd(state.month);
    const params = new URLSearchParams({ from, to, limit: String(PAGE_SIZE), offset: String(state.page * PAGE_SIZE) });
    if (state.type) params.set('type', state.type);
    if (state.categoryId) params.set('categoryId', state.categoryId);
    if (state.search) params.set('search', state.search);

    bodyEl.innerHTML = `<div class="loading-row"><span class="spinner spinner-dark"></span> Loading your records…</div>`;

    let summary;
    let transactions;
    let budgets;
    let goals;
    let categoryList;
    try {
      [summary, transactions, budgets, goals, categoryList] = await Promise.all([
        api.get(`/api/finance/summary?from=${from}&to=${to}`),
        api.get(`/api/finance/transactions?${params.toString()}`),
        api.get(`/api/finance/budgets?month=${from}`),
        api.get('/api/finance/goals'),
        api.get('/api/finance/categories'),
      ]);
    } catch (error) {
      if (ctx.isStale() || seq !== loadSeq) return;
      bodyEl.innerHTML = `<div class="card-body">${alertBox('danger', errorMessage(error))}</div>`;
      return;
    }
    if (ctx.isStale() || seq !== loadSeq) return;
    categories = categoryList.items;

    summaryEl.innerHTML = summarySection(summary);

    if (state.tab === 'transactions') renderTransactions(transactions);
    else if (state.tab === 'budgets') renderBudgets(budgets.items);
    else if (state.tab === 'goals') renderGoals(goals.items);
    else renderCategories(categories);
  }

  function summarySection(summary) {
    if (!summary.hasData) {
      return `<div class="card">${emptyState({
        iconName: 'wallet',
        title: 'No transactions in this month yet.',
        message: 'Add your first income or expense record to see totals, savings and budget comparisons for this month.',
        actionHtml: '<button class="btn btn-secondary btn-sm" type="button" data-empty-add>Add a transaction</button>',
      })}</div>`;
    }
    return `<div class="stat-grid">
      <div class="stat stat-accent"><span class="stat-label">Income</span><span class="stat-value">${PKR(summary.income)}</span><span class="stat-meta">${escapeHtml(monthLabel(summary.from))}</span></div>
      <div class="stat stat-gold"><span class="stat-label">Expenses</span><span class="stat-value">${PKR(summary.expenses)}</span><span class="stat-meta">${summary.transactionCount} transaction${summary.transactionCount === 1 ? '' : 's'}</span></div>
      <div class="stat"><span class="stat-label">Savings</span><span class="stat-value ${Number(summary.savings) < 0 ? 'text-danger' : ''}">${PKR(summary.savings)}</span><span class="stat-meta">Income minus expenses</span></div>
      <div class="stat"><span class="stat-label">Avg. expense</span><span class="stat-value">${PKR(Number(summary.expenses) / Math.max(1, summary.transactionCount))}</span><span class="stat-meta">Across this month’s records</span></div>
    </div>`;
  }

  function renderTransactions(data) {
    const filterRow = `<div class="inline-form" style="padding:16px 20px 0">
      <div class="field"><label for="tx-search">Search</label><input class="input" id="tx-search" placeholder="Description or category" value="${escapeHtml(state.search)}" /></div>
      <div class="field"><label for="tx-type">Type</label><select class="select" id="tx-type">
        <option value="">All types</option>
        <option value="income" ${state.type === 'income' ? 'selected' : ''}>Income</option>
        <option value="expense" ${state.type === 'expense' ? 'selected' : ''}>Expense</option>
      </select></div>
      <div class="field"><label for="tx-category">Category</label><select class="select" id="tx-category">
        <option value="">All categories</option>
        ${categories.map((category) => `<option value="${category.id}" ${String(state.categoryId) === String(category.id) ? 'selected' : ''}>${escapeHtml(category.name)} (${category.kind})</option>`).join('')}
      </select></div>
    </div>`;

    const rows = data.items.length
      ? data.items.map((tx) => `<tr>
          <td class="nowrap">${escapeHtml(formatDate(tx.occurred_on))}</td>
          <td><span class="cell-main">${escapeHtml(tx.category_name)}</span><div class="cell-sub">${escapeHtml(tx.description || titleCase(tx.type))}</div></td>
          <td>${escapeHtml(tx.payment_method || '—')}</td>
          <td><span class="badge ${tx.type === 'income' ? 'badge-success' : 'badge-neutral'}">${tx.type}</span></td>
          <td class="cell-amount ${tx.type === 'income' ? 'text-success' : ''}">${tx.type === 'income' ? '+' : '−'} ${PKR(tx.amount, { decimals: 2 })}</td>
          <td><div class="row-actions">
            <button class="btn btn-ghost btn-icon btn-sm" type="button" data-edit-tx="${tx.id}" aria-label="Edit transaction">${icon('edit', 15)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-tx="${tx.id}" aria-label="Delete transaction">${icon('trash', 15)}</button>
          </div></td>
        </tr>`).join('')
      : `<tr><td colspan="6"><div class="table-empty">No transactions match these filters.</div></td></tr>`;

    bodyEl.innerHTML = `${filterRow}
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Date</th><th>Category</th><th>Method</th><th>Type</th><th class="text-right">Amount</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="pagination">
        <span>${data.total} record${data.total === 1 ? '' : 's'} · page ${state.page + 1}</span>
        <div class="row">
          <button class="btn btn-secondary btn-sm" type="button" data-page="prev" ${state.page === 0 ? 'disabled' : ''}>Previous</button>
          <button class="btn btn-secondary btn-sm" type="button" data-page="next" ${(state.page + 1) * PAGE_SIZE >= data.total ? 'disabled' : ''}>Next</button>
        </div>
      </div>`;

    bodyEl.querySelector('#tx-search').addEventListener(
      'input',
      debounce((event) => {
        state.search = event.target.value.trim();
        state.page = 0;
        load();
      }, 350)
    );
    bodyEl.querySelector('#tx-type').addEventListener('change', (event) => {
      state.type = event.target.value;
      state.page = 0;
      load();
    });
    bodyEl.querySelector('#tx-category').addEventListener('change', (event) => {
      state.categoryId = event.target.value;
      state.page = 0;
      load();
    });
    bodyEl.querySelectorAll('[data-page]').forEach((button) =>
      button.addEventListener('click', () => {
        state.page += button.dataset.page === 'next' ? 1 : -1;
        load();
      })
    );
    bodyEl.querySelectorAll('[data-edit-tx]').forEach((button) =>
      button.addEventListener('click', () => {
        const tx = data.items.find((item) => String(item.id) === button.dataset.editTx);
        openTransactionModal(tx);
      })
    );
    bodyEl.querySelectorAll('[data-delete-tx]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete transaction?', message: 'This removes the record permanently.', confirmLabel: 'Delete', danger: true }))) return;
        await api.del(`/api/finance/transactions/${button.dataset.deleteTx}`);
        toast('Transaction deleted.', 'success');
        load();
      })
    );
  }

  function renderBudgets(items) {
    const has = items.length > 0;
    bodyEl.innerHTML = `<div class="card-body stack-4">
      <div class="row-between">
        <p class="small muted">Budgets for ${escapeHtml(monthLabel(state.month))}. Spending is calculated from your recorded expenses.</p>
        <button class="btn btn-secondary btn-sm" type="button" id="add-budget">${icon('plus', 14)} Add budget</button>
      </div>
      ${has
        ? `<div class="grid-3">${items
            .map((budget) => `<div class="budget-card ${budget.isOverspent ? 'is-over' : ''}">
              <div class="row-between">
                <span class="strong small">${escapeHtml(budget.category_id ? budget.category_name : 'Overall monthly budget')}</span>
                ${budget.isOverspent ? badge('Overspent', 'danger') : badge(`${budget.percentUsed}%`, 'brand')}
              </div>
              ${progressBar(budget.percentUsed, budget.isOverspent ? 'danger' : '')}
              <div class="tiny muted">Spent ${PKR(budget.spent)} of ${PKR(budget.amount)}</div>
              <div class="row-between">
                <span class="tiny ${budget.isOverspent ? 'text-danger' : 'muted'}">${budget.isOverspent ? `${PKR(Math.abs(Number(budget.remaining)))} over` : `${PKR(budget.remaining)} remaining`}</span>
                <span class="row" style="gap:2px">
                  <button class="btn btn-ghost btn-icon btn-sm" type="button" data-edit-budget="${budget.id}" aria-label="Edit budget">${icon('edit', 14)}</button>
                  <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-budget="${budget.id}" aria-label="Delete budget">${icon('trash', 14)}</button>
                </span>
              </div>
            </div>`)
            .join('')}</div>`
        : emptyState({ iconName: 'chart', title: 'No budgets for this month.', message: 'Set an overall budget or a budget per category and HisaabHub will compare it with your actual expenses.' })}
    </div>`;

    bodyEl.querySelector('#add-budget').addEventListener('click', () => openBudgetModal());
    bodyEl.querySelectorAll('[data-edit-budget]').forEach((button) =>
      button.addEventListener('click', () => {
        const budget = items.find((item) => String(item.id) === button.dataset.editBudget);
        openBudgetModal(budget);
      })
    );
    bodyEl.querySelectorAll('[data-delete-budget]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete budget?', message: 'The budget will be removed. Transactions are not affected.', confirmLabel: 'Delete', danger: true }))) return;
        await api.del(`/api/finance/budgets/${button.dataset.deleteBudget}`);
        toast('Budget deleted.', 'success');
        load();
      })
    );
  }

  function renderGoals(items) {
    bodyEl.innerHTML = `<div class="card-body stack-4">
      <div class="row-between">
        <p class="small muted">Savings goals track contributions you record. They do not move money by themselves.</p>
        <button class="btn btn-secondary btn-sm" type="button" id="add-goal">${icon('plus', 14)} Add goal</button>
      </div>
      ${items.length
        ? `<div class="grid-3">${items
            .map((goal) => `<div class="goal-card">
              <div class="row-between">
                <span class="strong small">${escapeHtml(goal.name)}</span>
                ${badge(goal.status, goal.status === 'achieved' ? 'success' : goal.status === 'archived' ? 'neutral' : 'brand')}
              </div>
              <div class="goal-amount">${PKR(goal.saved)} <span class="muted tiny">of ${PKR(goal.target_amount)}</span></div>
              ${progressBar(goal.percent, goal.percent >= 100 ? '' : 'gold')}
              <div class="row-between tiny muted">
                <span>${goal.percent}% saved</span>
                <span>${goal.target_date ? `Target ${escapeHtml(formatDate(goal.target_date))}` : 'No target date'}</span>
              </div>
              <div class="row" style="gap:6px;margin-top:4px">
                <button class="btn btn-secondary btn-sm" type="button" data-contribute="${goal.id}">Add savings</button>
                <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-goal="${goal.id}" aria-label="Delete goal">${icon('trash', 14)}</button>
              </div>
            </div>`)
            .join('')}</div>`
        : emptyState({ iconName: 'bank', title: 'No savings goals yet.', message: 'Create a goal such as a tractor deposit or a school fund, then record contributions as you save.' })}
    </div>`;

    bodyEl.querySelector('#add-goal').addEventListener('click', openGoalModal);
    bodyEl.querySelectorAll('[data-contribute]').forEach((button) =>
      button.addEventListener('click', () => openContributionModal(button.dataset.contribute))
    );
    bodyEl.querySelectorAll('[data-delete-goal]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete savings goal?', message: 'The goal and its recorded contributions will be removed.', confirmLabel: 'Delete', danger: true }))) return;
        await api.del(`/api/finance/goals/${button.dataset.deleteGoal}`);
        toast('Savings goal deleted.', 'success');
        load();
      })
    );
  }

  function renderCategories(items) {
    const group = (kind) => items.filter((category) => category.kind === kind);
    const list = (kind) => group(kind).length
      ? `<ul class="category-list">${group(kind)
          .map((category) => `<li>
            <span class="category-dot" style="background:${escapeHtml(category.color || (kind === 'income' ? '#1f7a54' : '#b4812a'))}"></span>
            <span class="grow small strong">${escapeHtml(category.name)}</span>
            ${category.is_archived ? badge('Archived', 'neutral') : ''}
            <button class="btn btn-ghost btn-icon btn-sm" type="button" data-delete-category="${category.id}" aria-label="Delete category">${icon('trash', 14)}</button>
          </li>`)
          .join('')}</ul>`
      : `<p class="small muted">No ${kind} categories yet.</p>`;

    bodyEl.innerHTML = `<div class="card-body grid-2">
      <div class="stack-3">
        <div class="row-between"><h3>Income categories</h3><button class="btn btn-secondary btn-sm" type="button" data-add-category="income">${icon('plus', 14)} Add</button></div>
        ${list('income')}
      </div>
      <div class="stack-3">
        <div class="row-between"><h3>Expense categories</h3><button class="btn btn-secondary btn-sm" type="button" data-add-category="expense">${icon('plus', 14)} Add</button></div>
        ${list('expense')}
      </div>
    </div>`;

    bodyEl.querySelectorAll('[data-add-category]').forEach((button) =>
      button.addEventListener('click', () => openCategoryModal(button.dataset.addCategory))
    );
    bodyEl.querySelectorAll('[data-delete-category]').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: 'Delete category?', message: 'Categories used by transactions or budgets cannot be deleted.', confirmLabel: 'Delete', danger: true }))) return;
        try {
          await api.del(`/api/finance/categories/${button.dataset.deleteCategory}`);
          toast('Category deleted.', 'success');
          load();
        } catch (error) {
          toast(errorMessage(error), 'error');
        }
      })
    );
  }

  // ------------------------------ Modals -----------------------------------

  function openTransactionModal(existing = null) {
    const isEdit = Boolean(existing);
    const initialType = existing?.type || 'expense';
    const body = `<form id="modal-form" class="form-grid">
      <div class="field span-2"><label>Type</label>
        <div class="segmented" role="group" aria-label="Transaction type">
          <button type="button" data-type-choice="expense" aria-pressed="${initialType === 'expense'}">Expense</button>
          <button type="button" data-type-choice="income" aria-pressed="${initialType === 'income'}">Income</button>
        </div>
        <input type="hidden" name="type" value="${initialType}" />
      </div>
      <div class="field"><label for="tx-amount">Amount (PKR)</label><input class="input" id="tx-amount" name="amount" inputmode="decimal" placeholder="0.00" value="${existing ? escapeHtml(String(existing.amount)) : ''}" required /></div>
      <div class="field"><label for="tx-date">Date</label><input class="input" id="tx-date" name="occurredOn" type="date" value="${existing ? String(existing.occurred_on).slice(0, 10) : todayISO()}" required /></div>
      <div class="field"><label for="tx-cat">Category</label>
        <select class="select" id="tx-cat" name="categoryId">
          <option value="">Choose…</option>
          ${categoryOptions(categories, initialType, existing?.category_id, true)}
        </select>
      </div>
      <div class="field" id="new-category-field" hidden><label for="tx-new-cat">New category name</label><input class="input" id="tx-new-cat" name="categoryName" maxlength="80" placeholder="e.g. Seeds" /></div>
      <div class="field"><label for="tx-method">Payment method</label><select class="select" id="tx-method" name="paymentMethod">
        <option value="">Not specified</option>
        ${PAYMENT_METHODS.map((method) => `<option ${existing?.payment_method === method ? 'selected' : ''}>${method}</option>`).join('')}
      </select></div>
      <div class="field span-2"><label for="tx-desc">Description</label><input class="input" id="tx-desc" name="description" maxlength="500" value="${existing ? escapeHtml(existing.description || '') : ''}" placeholder="What was this for?" /></div>
      <div class="field span-2"><label for="tx-notes">Notes <span class="optional">(optional)</span></label><textarea class="textarea" id="tx-notes" name="notes" maxlength="2000">${existing ? escapeHtml(existing.notes || '') : ''}</textarea></div>
      <div class="span-2" data-form-error></div>
    </form>`;

    const modal = modalForm({
      title: isEdit ? 'Edit transaction' : 'Add transaction',
      subtitle: 'Amounts are stored exactly as you enter them.',
      body,
      submitLabel: isEdit ? 'Save changes' : 'Add transaction',
      onSubmit: async (form, m) => {
        const data = fromForm(form);
        if (!data.categoryId && !data.categoryName) throw new Error('Choose a category or create a new one.');
        if (!data.amount) throw new Error('Enter an amount.');
        const payload = {
          type: data.type,
          amount: data.amount,
          occurredOn: data.occurredOn,
          categoryId: data.categoryId && data.categoryId !== '__new' ? data.categoryId : undefined,
          categoryName: data.categoryId === '__new' ? data.categoryName : undefined,
          description: data.description || undefined,
          paymentMethod: data.paymentMethod || undefined,
          notes: data.notes || undefined,
        };
        if (isEdit) await api.patch(`/api/finance/transactions/${existing.id}`, payload);
        else await api.post('/api/finance/transactions', payload);
        m.close();
        toast(isEdit ? 'Transaction updated.' : 'Transaction added.', 'success');
        load();
      },
    });

    const form = modal.element.querySelector('#modal-form');
    const catSelect = form.querySelector('#tx-cat');
    const newCatField = form.querySelector('#new-category-field');
    const syncCategories = () => {
      const kind = form.type.value;
      catSelect.innerHTML = `<option value="">Choose…</option>${categoryOptions(categories, kind, existing?.category_id, true)}`;
      newCatField.hidden = catSelect.value !== '__new';
    };
    modal.element.querySelectorAll('[data-type-choice]').forEach((button) =>
      button.addEventListener('click', () => {
        form.type.value = button.dataset.typeChoice;
        modal.element.querySelectorAll('[data-type-choice]').forEach((other) =>
          other.setAttribute('aria-pressed', String(other === button))
        );
        syncCategories();
      })
    );
    catSelect.addEventListener('change', () => {
      newCatField.hidden = catSelect.value !== '__new';
    });
    syncCategories();
  }

  function openBudgetModal(existing = null) {
    const body = `<form id="modal-form" class="stack-4">
      <div class="field"><label for="budget-category">Category</label>
        <select class="select" id="budget-category" name="categoryId" ${existing ? 'disabled' : ''}>
          <option value="">Overall monthly budget</option>
          ${categories.filter((c) => c.kind === 'expense').map((c) => `<option value="${c.id}" ${String(existing?.category_id) === String(c.id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label for="budget-amount">Amount (PKR)</label><input class="input" id="budget-amount" name="amount" inputmode="decimal" value="${existing ? escapeHtml(String(existing.amount)) : ''}" required /></div>
      ${existing ? '' : `<div class="field"><label for="budget-month">Month</label><input class="input" id="budget-month" name="month" type="month" value="${state.month.slice(0, 7)}" required /></div>`}
      <div data-form-error></div>
    </form>`;
    modalForm({
      title: existing ? 'Edit budget' : 'Add budget',
      body,
      submitLabel: existing ? 'Save' : 'Create budget',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        if (existing) {
          await api.patch(`/api/finance/budgets/${existing.id}`, { amount: data.amount });
        } else {
          await api.post('/api/finance/budgets', {
            month: `${data.month}-01`,
            categoryId: data.categoryId || undefined,
            amount: data.amount,
          });
        }
        modal.close();
        toast('Budget saved.', 'success');
        load();
      },
    });
  }

  function openGoalModal() {
    modalForm({
      title: 'Add savings goal',
      body: `<form id="modal-form" class="form-grid">
        <div class="field span-2"><label for="goal-name">Goal name</label><input class="input" id="goal-name" name="name" maxlength="120" placeholder="e.g. Tractor down payment" required /></div>
        <div class="field"><label for="goal-target">Target amount (PKR)</label><input class="input" id="goal-target" name="targetAmount" inputmode="decimal" required /></div>
        <div class="field"><label for="goal-date">Target date <span class="optional">(optional)</span></label><input class="input" id="goal-date" name="targetDate" type="date" /></div>
        <div class="field span-2"><label for="goal-notes">Notes <span class="optional">(optional)</span></label><textarea class="textarea" id="goal-notes" name="notes" maxlength="2000"></textarea></div>
        <div class="span-2" data-form-error></div>
      </form>`,
      submitLabel: 'Create goal',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        await api.post('/api/finance/goals', {
          name: data.name,
          targetAmount: data.targetAmount,
          targetDate: data.targetDate || undefined,
          notes: data.notes || undefined,
        });
        modal.close();
        toast('Savings goal created.', 'success');
        load();
      },
    });
  }

  function openContributionModal(goalId) {
    modalForm({
      title: 'Record savings contribution',
      subtitle: 'This records money you set aside; it does not move funds.',
      body: `<form id="modal-form" class="stack-4">
        <div class="field"><label for="contrib-amount">Amount (PKR)</label><input class="input" id="contrib-amount" name="amount" inputmode="decimal" required /></div>
        <div class="field"><label for="contrib-date">Date</label><input class="input" id="contrib-date" name="contributedOn" type="date" value="${todayISO()}" required /></div>
        <div class="field"><label for="contrib-note">Note <span class="optional">(optional)</span></label><input class="input" id="contrib-note" name="note" maxlength="500" /></div>
        <div data-form-error></div>
      </form>`,
      submitLabel: 'Add contribution',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        await api.post(`/api/finance/goals/${goalId}/contributions`, {
          amount: data.amount,
          contributedOn: data.contributedOn,
          note: data.note || undefined,
        });
        modal.close();
        toast('Savings contribution recorded.', 'success');
        load();
      },
    });
  }

  function openCategoryModal(kind) {
    modalForm({
      title: `Add ${kind} category`,
      body: `<form id="modal-form" class="form-grid">
        <div class="field span-2"><label for="cat-name">Name</label><input class="input" id="cat-name" name="name" maxlength="80" required /></div>
        <div class="field span-2"><label for="cat-color">Color <span class="optional">(optional)</span></label><input class="input" id="cat-color" name="color" placeholder="#0b5c46" maxlength="7" pattern="#[0-9a-fA-F]{6}" /></div>
        <div class="span-2" data-form-error></div>
      </form>`,
      submitLabel: 'Add category',
      onSubmit: async (form, modal) => {
        const data = fromForm(form);
        await api.post('/api/finance/categories', { kind, name: data.name, color: data.color || undefined });
        modal.close();
        toast('Category added.', 'success');
        load();
      },
    });
  }

  // ---------------------------- Toolbar events -----------------------------

  root.querySelector('#add-transaction').addEventListener('click', () => openTransactionModal());
  root.querySelector('#finance-month').addEventListener('change', (event) => {
    state.month = `${event.target.value}-01`;
    state.page = 0;
    load();
  });
  root.querySelectorAll('[data-month-shift]').forEach((button) =>
    button.addEventListener('click', () => {
      state.month = addMonths(state.month, Number(button.dataset.monthShift));
      state.page = 0;
      root.querySelector('#finance-month').value = state.month.slice(0, 7);
      load();
    })
  );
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
