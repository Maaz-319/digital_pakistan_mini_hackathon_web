'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler, badRequest } = require('../lib/errors');
const { requireAuth, csrfProtection } = require('../middleware/auth');
const { currentMonth } = require('../lib/dates');
const finance = require('../services/finance-service');

const router = express.Router();
router.use(requireAuth, csrfProtection);

function rangeFilters(q) {
  return {
    from: v.date(q, 'from', {}),
    to: v.date(q, 'to', {}),
  };
}

// --- Overview / reports -----------------------------------------------------

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const filters = rangeFilters(req.query);
    const [totals, months, budgets, goals, recent] = await Promise.all([
      finance.summary(req.auth.userId, filters),
      finance.monthlySeries(req.auth.userId, filters),
      finance.listBudgets(req.auth.userId, currentMonth()),
      finance.listGoals(req.auth.userId),
      finance.listTransactions(req.auth.userId, { ...filters, limit: 5 }),
    ]);
    res.json({
      summary: totals,
      monthlySeries: months,
      budgetsThisMonth: budgets,
      goals,
      recentTransactions: recent.items,
    });
  })
);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    res.json(await finance.summary(req.auth.userId, rangeFilters(req.query)));
  })
);

router.get(
  '/reports',
  asyncHandler(async (req, res) => {
    const filters = rangeFilters(req.query);
    const [totals, months, categories] = await Promise.all([
      finance.summary(req.auth.userId, filters),
      finance.monthlySeries(req.auth.userId, filters),
      finance.categoryBreakdown(req.auth.userId, filters),
    ]);
    res.json({ summary: totals, monthlySeries: months, categories });
  })
);

// --- Categories ------------------------------------------------------------

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const includeArchived = v.bool(req.query, 'includeArchived', { fallback: false });
    res.json({ items: await finance.listCategories(req.auth.userId, { includeArchived }) });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const category = await finance.createCategory(req.auth.userId, {
      kind: v.str(body, 'kind', { required: true, enum: ['income', 'expense'] }),
      name: v.str(body, 'name', { required: true, min: 1, max: 80 }),
      color: v.str(body, 'color', { max: 20, pattern: /^#[0-9a-fA-F]{6}$/, patternMessage: 'Color must be a hex value like #0e5a46.' }),
      icon: v.str(body, 'icon', { max: 40 }),
    });
    res.status(201).json(category);
  })
);

router.patch(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const categoryId = v.id(req.params, 'id');
    const patch = {
      name: v.str(body, 'name', { min: 1, max: 80 }),
      color: v.str(body, 'color', { max: 20 }),
      icon: v.str(body, 'icon', { max: 40 }),
      isArchived: v.bool(body, 'isArchived', {}),
    };
    res.json(await finance.updateCategory(req.auth.userId, categoryId, patch));
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    await finance.deleteCategory(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Transactions ----------------------------------------------------------

router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const q = req.query;
    res.json(
      await finance.listTransactions(req.auth.userId, {
        from: v.date(q, 'from', {}),
        to: v.date(q, 'to', {}),
        type: v.str(q, 'type', { enum: ['income', 'expense'] }),
        categoryId: v.id(q, 'categoryId', {}),
        search: v.str(q, 'search', { max: 100 }),
        limit: v.num(q, 'limit', { integer: true, min: 1, max: 200, fallback: 50 }),
        offset: v.num(q, 'offset', { integer: true, min: 0, fallback: 0 }),
      })
    );
  })
);

router.post(
  '/transactions',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const categoryId = v.id(body, 'categoryId', {});
    const categoryName = v.str(body, 'categoryName', { max: 80 });
    if (!categoryId && !categoryName) {
      throw badRequest('Provide categoryId or categoryName.', { field: 'categoryId' });
    }
    const transaction = await finance.createTransaction(req.auth.userId, {
      type: v.str(body, 'type', { required: true, enum: ['income', 'expense'] }),
      amount: v.decimal(body, 'amount', { required: true }),
      occurredOn: v.date(body, 'occurredOn', { required: true }),
      categoryId,
      categoryName,
      description: v.str(body, 'description', { max: 500 }),
      paymentMethod: v.str(body, 'paymentMethod', { max: 60 }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(transaction);
  })
);

router.patch(
  '/transactions/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const transactionId = v.id(req.params, 'id');
    const patch = {
      type: v.str(body, 'type', { enum: ['income', 'expense'] }),
      amount: v.decimal(body, 'amount', {}),
      occurredOn: v.date(body, 'occurredOn', {}),
      categoryId: v.id(body, 'categoryId', {}),
      categoryName: v.str(body, 'categoryName', { max: 80 }),
      description: v.str(body, 'description', { max: 500 }),
      paymentMethod: v.str(body, 'paymentMethod', { max: 60 }),
      notes: v.str(body, 'notes', { max: 2000 }),
    };
    res.json(await finance.updateTransaction(req.auth.userId, transactionId, patch));
  })
);

router.delete(
  '/transactions/:id',
  asyncHandler(async (req, res) => {
    await finance.deleteTransaction(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Budgets ---------------------------------------------------------------

router.get(
  '/budgets',
  asyncHandler(async (req, res) => {
    const month = v.month(req.query, 'month', { fallback: currentMonth() });
    res.json({ month, items: await finance.listBudgets(req.auth.userId, month) });
  })
);

router.post(
  '/budgets',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const budget = await finance.createBudget(req.auth.userId, {
      month: v.month(body, 'month', { required: true }),
      categoryId: v.id(body, 'categoryId', {}),
      amount: v.decimal(body, 'amount', { required: true }),
    });
    res.status(201).json(budget);
  })
);

router.patch(
  '/budgets/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    res.json(
      await finance.updateBudget(req.auth.userId, v.id(req.params, 'id'), {
        amount: v.decimal(body, 'amount', { required: true }),
      })
    );
  })
);

router.delete(
  '/budgets/:id',
  asyncHandler(async (req, res) => {
    await finance.deleteBudget(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Savings goals ---------------------------------------------------------

router.get(
  '/goals',
  asyncHandler(async (req, res) => {
    res.json({ items: await finance.listGoals(req.auth.userId) });
  })
);

router.post(
  '/goals',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const goal = await finance.createGoal(req.auth.userId, {
      name: v.str(body, 'name', { required: true, min: 1, max: 120 }),
      targetAmount: v.decimal(body, 'targetAmount', { required: true }),
      targetDate: v.date(body, 'targetDate', {}),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(goal);
  })
);

router.patch(
  '/goals/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    res.json(
      await finance.updateGoal(req.auth.userId, v.id(req.params, 'id'), {
        name: v.str(body, 'name', { min: 1, max: 120 }),
        targetAmount: v.decimal(body, 'targetAmount', {}),
        targetDate: v.date(body, 'targetDate', {}),
        status: v.str(body, 'status', { enum: ['active', 'achieved', 'archived'] }),
        notes: v.str(body, 'notes', { max: 2000 }),
      })
    );
  })
);

router.delete(
  '/goals/:id',
  asyncHandler(async (req, res) => {
    await finance.deleteGoal(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

router.post(
  '/goals/:id/contributions',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const contribution = await finance.addGoalContribution(req.auth.userId, v.id(req.params, 'id'), {
      amount: v.decimal(body, 'amount', { required: true }),
      contributedOn: v.date(body, 'contributedOn', { required: true }),
      note: v.str(body, 'note', { max: 500 }),
    });
    res.status(201).json(contribution);
  })
);

router.delete(
  '/goals/:id/contributions/:contributionId',
  asyncHandler(async (req, res) => {
    await finance.deleteGoalContribution(
      req.auth.userId,
      v.id(req.params, 'id'),
      v.id(req.params, 'contributionId')
    );
    res.status(204).end();
  })
);

module.exports = router;
