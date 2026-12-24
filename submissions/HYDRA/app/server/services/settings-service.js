'use strict';

const { query } = require('../db/pool');

/** Full export of one user's own records. Never includes other users' data. */
async function exportUserData(userId) {
  const profile = await query(
    `SELECT id, email, display_name, role, created_at, last_login_at FROM users WHERE id = $1`,
    [userId]
  );

  const [
    categories,
    transactions,
    budgets,
    goals,
    contributions,
    farms,
    land,
    crops,
    expenses,
    sales,
    payments,
  ] = await Promise.all([
    query('SELECT * FROM finance_categories WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM finance_transactions WHERE user_id = $1 ORDER BY occurred_on, id', [userId]),
    query('SELECT * FROM finance_budgets WHERE user_id = $1 ORDER BY month, id', [userId]),
    query('SELECT * FROM savings_goals WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM savings_goal_contributions WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM farms WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM land_records WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM crops WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM crop_expenses WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM crop_sales WHERE user_id = $1 ORDER BY id', [userId]),
    query('SELECT * FROM crop_payments WHERE user_id = $1 ORDER BY id', [userId]),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    format: 'hisaabhub-user-export-v1',
    note: 'Contains only records owned by the authenticated user. Amounts are stored as decimal strings.',
    profile: profile.rows[0] || null,
    personalFinance: {
      categories: categories.rows,
      transactions: transactions.rows,
      budgets: budgets.rows,
      savingsGoals: goals.rows,
      savingsGoalContributions: contributions.rows,
    },
    dehat: {
      farms: farms.rows,
      landRecords: land.rows,
      crops: crops.rows,
      cropExpenses: expenses.rows,
      cropSales: sales.rows,
      cropPayments: payments.rows,
    },
  };
}

module.exports = { exportUserData };
