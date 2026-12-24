'use strict';

const { query, withTransaction } = require('../db/pool');
const { notFound, conflict } = require('../lib/errors');
const { defaultRange, currentMonth } = require('../lib/dates');

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

async function listCategories(userId, { includeArchived = false } = {}) {
  const { rows } = await query(
    `SELECT id, kind, name, color, icon, is_archived, created_at
       FROM finance_categories
      WHERE user_id = $1 AND ($2::boolean OR is_archived = false)
      ORDER BY kind, name`,
    [userId, includeArchived]
  );
  return rows;
}

async function createCategory(userId, { kind, name, color, icon }) {
  const { rows } = await query(
    `INSERT INTO finance_categories (user_id, kind, name, color, icon)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, kind, name, color, icon, is_archived, created_at`,
    [userId, kind, name, color || null, icon || null]
  );
  return rows[0];
}

async function updateCategory(userId, categoryId, patch) {
  const { rows } = await query(
    `UPDATE finance_categories
        SET name = COALESCE($3, name),
            color = COALESCE($4, color),
            icon = COALESCE($5, icon),
            is_archived = COALESCE($6, is_archived)
      WHERE id = $1 AND user_id = $2
      RETURNING id, kind, name, color, icon, is_archived, created_at`,
    [categoryId, userId, patch.name ?? null, patch.color ?? null, patch.icon ?? null, patch.isArchived ?? null]
  );
  if (rows.length === 0) throw notFound('Category not found.');
  return rows[0];
}

async function deleteCategory(userId, categoryId) {
  try {
    const result = await query('DELETE FROM finance_categories WHERE id = $1 AND user_id = $2', [
      categoryId,
      userId,
    ]);
    if (result.rowCount === 0) throw notFound('Category not found.');
  } catch (error) {
    if (error.code === '23503') {
      throw conflict('This category is used by transactions or budgets. Archive it instead.');
    }
    throw error;
  }
}

async function resolveCategory(client, userId, { categoryId, categoryName, kind }) {
  if (categoryId) {
    const { rows } = await client.query(
      'SELECT id, kind, name FROM finance_categories WHERE id = $1 AND user_id = $2',
      [categoryId, userId]
    );
    if (rows.length === 0) throw notFound('Category not found.');
    if (rows[0].kind !== kind) {
      throw conflict(`The selected category is a ${rows[0].kind} category, not ${kind}.`);
    }
    return rows[0];
  }
  const { rows } = await client.query(
    `INSERT INTO finance_categories (user_id, kind, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, kind, name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, kind, name`,
    [userId, kind, categoryName]
  );
  return rows[0];
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

async function createTransaction(userId, input) {
  return withTransaction(async (client) => {
    const category = await resolveCategory(client, userId, {
      categoryId: input.categoryId,
      categoryName: input.categoryName,
      kind: input.type,
    });
    const { rows } = await client.query(
      `INSERT INTO finance_transactions
         (user_id, category_id, type, amount, occurred_on, description, payment_method, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        category.id,
        input.type,
        input.amount,
        input.occurredOn,
        input.description || null,
        input.paymentMethod || null,
        input.notes || null,
      ]
    );
    return rows[0];
  });
}

async function updateTransaction(userId, transactionId, input) {
  return withTransaction(async (client) => {
    const existing = await client.query(
      'SELECT id, category_id, type FROM finance_transactions WHERE id = $1 AND user_id = $2',
      [transactionId, userId]
    );
    if (existing.rows.length === 0) throw notFound('Transaction not found.');

    let categoryId = existing.rows[0].category_id;
    if (input.categoryId || input.categoryName) {
      const category = await resolveCategory(client, userId, {
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        kind: input.type || existing.rows[0].type,
      });
      categoryId = category.id;
    } else if (input.type) {
      const category = await client.query(
        'SELECT kind FROM finance_categories WHERE id = $1',
        [categoryId]
      );
      if (category.rows[0] && category.rows[0].kind !== input.type) {
        throw conflict('Changing the type requires choosing a matching category.');
      }
    }

    const { rows } = await client.query(
      `UPDATE finance_transactions
          SET category_id = $3,
              type = COALESCE($4, type),
              amount = COALESCE($5, amount),
              occurred_on = COALESCE($6, occurred_on),
              description = COALESCE($7, description),
              payment_method = COALESCE($8, payment_method),
              notes = COALESCE($9, notes)
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
      [
        transactionId,
        userId,
        categoryId,
        input.type ?? null,
        input.amount ?? null,
        input.occurredOn ?? null,
        input.description ?? null,
        input.paymentMethod ?? null,
        input.notes ?? null,
      ]
    );
    return rows[0];
  });
}

async function deleteTransaction(userId, transactionId) {
  const result = await query('DELETE FROM finance_transactions WHERE id = $1 AND user_id = $2', [
    transactionId,
    userId,
  ]);
  if (result.rowCount === 0) throw notFound('Transaction not found.');
}

async function listTransactions(userId, filters = {}) {
  const range = defaultRange(filters.from, filters.to);
  const conditions = ['t.user_id = $1', 't.occurred_on BETWEEN $2 AND $3'];
  const params = [userId, range.from, range.to];

  if (filters.type) {
    params.push(filters.type);
    conditions.push(`t.type = $${params.length}`);
  }
  if (filters.categoryId) {
    params.push(filters.categoryId);
    conditions.push(`t.category_id = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${filters.search}%`);
    conditions.push(`(t.description ILIKE $${params.length} OR c.name ILIKE $${params.length})`);
  }

  const limit = filters.limit || 50;
  const offset = filters.offset || 0;
  const where = conditions.join(' AND ');

  const [{ rows }, count] = await Promise.all([
    query(
      `SELECT t.*, c.name AS category_name, c.kind AS category_kind
         FROM finance_transactions t
         JOIN finance_categories c ON c.id = t.category_id
        WHERE ${where}
        ORDER BY t.occurred_on DESC, t.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query(
      `SELECT count(*)::int AS total
         FROM finance_transactions t
         JOIN finance_categories c ON c.id = t.category_id
        WHERE ${where}`,
      params
    ),
  ]);

  return {
    items: rows,
    total: count.rows[0].total,
    limit,
    offset,
    from: range.from,
    to: range.to,
  };
}

// ---------------------------------------------------------------------------
// Summaries and reports
// ---------------------------------------------------------------------------

async function summary(userId, filters = {}) {
  const range = defaultRange(filters.from, filters.to);
  const { rows } = await query(
    `SELECT
        COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::numeric(14,2) AS income,
        COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::numeric(14,2) AS expenses,
        (COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)
         - COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0))::numeric(14,2) AS savings,
        count(*)::int AS transaction_count
       FROM finance_transactions
      WHERE user_id = $1 AND occurred_on BETWEEN $2 AND $3`,
    [userId, range.from, range.to]
  );
  const row = rows[0];
  return {
    from: range.from,
    to: range.to,
    income: row.income,
    expenses: row.expenses,
    savings: row.savings,
    transactionCount: row.transaction_count,
    hasData: row.transaction_count > 0,
  };
}

async function categoryBreakdown(userId, filters = {}) {
  const range = defaultRange(filters.from, filters.to);
  const { rows } = await query(
    `SELECT c.id, c.name, c.kind, SUM(t.amount)::numeric(14,2) AS total, count(*)::int AS count
       FROM finance_transactions t
       JOIN finance_categories c ON c.id = t.category_id
      WHERE t.user_id = $1 AND t.occurred_on BETWEEN $2 AND $3
      GROUP BY c.id, c.name, c.kind
      ORDER BY total DESC`,
    [userId, range.from, range.to]
  );
  return { from: range.from, to: range.to, items: rows };
}

async function monthlySeries(userId, filters = {}) {
  const range = defaultRange(filters.from, filters.to);
  const hasData = await query(
    'SELECT 1 FROM finance_transactions WHERE user_id = $1 AND occurred_on BETWEEN $2 AND $3 LIMIT 1',
    [userId, range.from, range.to]
  );
  if (hasData.rowCount === 0) {
    return { from: range.from, to: range.to, items: [], hasData: false };
  }

  const { rows } = await query(
    `WITH months AS (
       SELECT generate_series(
         date_trunc('month', $2::date),
         date_trunc('month', $3::date),
         interval '1 month'
       )::date AS month
     ),
     agg AS (
       SELECT date_trunc('month', occurred_on)::date AS month,
              SUM(amount) FILTER (WHERE type = 'income') AS income,
              SUM(amount) FILTER (WHERE type = 'expense') AS expenses
         FROM finance_transactions
        WHERE user_id = $1 AND occurred_on BETWEEN $2 AND $3
        GROUP BY 1
     )
     SELECT m.month,
            COALESCE(a.income, 0)::numeric(14,2) AS income,
            COALESCE(a.expenses, 0)::numeric(14,2) AS expenses,
            (COALESCE(a.income, 0) - COALESCE(a.expenses, 0))::numeric(14,2) AS savings
       FROM months m
       LEFT JOIN agg a ON a.month = m.month
      ORDER BY m.month`,
    [userId, range.from, range.to]
  );
  return { from: range.from, to: range.to, items: rows, hasData: true };
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

async function listBudgets(userId, month) {
  const target = month || currentMonth();
  const { rows } = await query(
    `SELECT b.id, b.month, b.category_id, b.amount, c.name AS category_name,
            COALESCE((
              SELECT SUM(t.amount)
                FROM finance_transactions t
               WHERE t.user_id = b.user_id
                 AND t.type = 'expense'
                 AND date_trunc('month', t.occurred_on)::date = b.month
                 AND (b.category_id IS NULL OR t.category_id = b.category_id)
            ), 0)::numeric(14,2) AS spent
       FROM finance_budgets b
       LEFT JOIN finance_categories c ON c.id = b.category_id
      WHERE b.user_id = $1 AND b.month = $2
      ORDER BY b.category_id NULLS FIRST`,
    [userId, target]
  );

  return rows.map((row) => {
    const amount = Number(row.amount);
    const spent = Number(row.spent);
    return {
      ...row,
      remaining: (amount - spent).toFixed(2),
      percentUsed: amount > 0 ? Math.round((spent / amount) * 1000) / 10 : 0,
      isOverspent: spent > amount,
    };
  });
}

async function createBudget(userId, { month, categoryId, amount }) {
  const { rows } = await query(
    `INSERT INTO finance_budgets (user_id, month, category_id, amount)
     VALUES ($1, $2, $3, $4)
     RETURNING id, month, category_id, amount`,
    [userId, month, categoryId || null, amount]
  );
  return rows[0];
}

async function updateBudget(userId, budgetId, { amount }) {
  const { rows } = await query(
    `UPDATE finance_budgets SET amount = $3
      WHERE id = $1 AND user_id = $2
      RETURNING id, month, category_id, amount`,
    [budgetId, userId, amount]
  );
  if (rows.length === 0) throw notFound('Budget not found.');
  return rows[0];
}

async function deleteBudget(userId, budgetId) {
  const result = await query('DELETE FROM finance_budgets WHERE id = $1 AND user_id = $2', [
    budgetId,
    userId,
  ]);
  if (result.rowCount === 0) throw notFound('Budget not found.');
}

// ---------------------------------------------------------------------------
// Savings goals
// ---------------------------------------------------------------------------

async function listGoals(userId) {
  const { rows } = await query(
    `SELECT g.id, g.name, g.target_amount, g.target_date, g.status, g.notes, g.created_at,
            COALESCE(SUM(c.amount), 0)::numeric(14,2) AS saved
       FROM savings_goals g
       LEFT JOIN savings_goal_contributions c ON c.goal_id = g.id
      WHERE g.user_id = $1
      GROUP BY g.id
      ORDER BY g.status, g.created_at DESC`,
    [userId]
  );
  return rows.map((row) => {
    const target = Number(row.target_amount);
    const saved = Number(row.saved);
    return {
      ...row,
      remaining: Math.max(0, target - saved).toFixed(2),
      percent: target > 0 ? Math.round((saved / target) * 1000) / 10 : 0,
    };
  });
}

async function createGoal(userId, { name, targetAmount, targetDate, notes }) {
  const { rows } = await query(
    `INSERT INTO savings_goals (user_id, name, target_amount, target_date, notes)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, target_amount, target_date, status, notes, created_at`,
    [userId, name, targetAmount, targetDate || null, notes || null]
  );
  return rows[0];
}

async function updateGoal(userId, goalId, patch) {
  const { rows } = await query(
    `UPDATE savings_goals
        SET name = COALESCE($3, name),
            target_amount = COALESCE($4, target_amount),
            target_date = COALESCE($5, target_date),
            status = COALESCE($6, status),
            notes = COALESCE($7, notes)
      WHERE id = $1 AND user_id = $2
      RETURNING id, name, target_amount, target_date, status, notes, created_at`,
    [
      goalId,
      userId,
      patch.name ?? null,
      patch.targetAmount ?? null,
      patch.targetDate ?? null,
      patch.status ?? null,
      patch.notes ?? null,
    ]
  );
  if (rows.length === 0) throw notFound('Savings goal not found.');
  return rows[0];
}

async function deleteGoal(userId, goalId) {
  const result = await query('DELETE FROM savings_goals WHERE id = $1 AND user_id = $2', [goalId, userId]);
  if (result.rowCount === 0) throw notFound('Savings goal not found.');
}

async function addGoalContribution(userId, goalId, { amount, contributedOn, note }) {
  const goal = await query('SELECT id FROM savings_goals WHERE id = $1 AND user_id = $2', [goalId, userId]);
  if (goal.rowCount === 0) throw notFound('Savings goal not found.');
  const { rows } = await query(
    `INSERT INTO savings_goal_contributions (goal_id, user_id, amount, contributed_on, note)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, goal_id, amount, contributed_on, note, created_at`,
    [goalId, userId, amount, contributedOn, note || null]
  );
  return rows[0];
}

async function deleteGoalContribution(userId, goalId, contributionId) {
  const result = await query(
    'DELETE FROM savings_goal_contributions WHERE id = $1 AND goal_id = $2 AND user_id = $3',
    [contributionId, goalId, userId]
  );
  if (result.rowCount === 0) throw notFound('Contribution not found.');
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  listTransactions,
  summary,
  categoryBreakdown,
  monthlySeries,
  listBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
  listGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  addGoalContribution,
  deleteGoalContribution,
};
