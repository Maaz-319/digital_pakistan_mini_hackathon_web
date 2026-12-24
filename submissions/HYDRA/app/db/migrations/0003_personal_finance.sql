-- 0003_personal_finance.sql
-- Household financial records. All rows belong to a user and originate from
-- user input. No categories, transactions or budgets are preloaded.

CREATE TABLE finance_categories (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind        TEXT NOT NULL,
    name        TEXT NOT NULL,
    color       TEXT,
    icon        TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT finance_categories_kind_check CHECK (kind IN ('income', 'expense')),
    CONSTRAINT finance_categories_name_check CHECK (
        btrim(name) <> '' AND length(name) <= 80
    ),
    UNIQUE (user_id, kind, name),
    UNIQUE (id, user_id)
);

CREATE INDEX finance_categories_user_idx ON finance_categories (user_id, kind);

CREATE TABLE finance_transactions (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id    BIGINT NOT NULL,
    type           TEXT NOT NULL,
    amount         NUMERIC(14, 2) NOT NULL,
    occurred_on    DATE NOT NULL,
    description    TEXT,
    payment_method TEXT,
    notes          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT finance_transactions_type_check CHECK (type IN ('income', 'expense')),
    CONSTRAINT finance_transactions_amount_check CHECK (amount > 0),
    CONSTRAINT finance_transactions_description_check CHECK (
        description IS NULL OR length(description) <= 500
    ),
    CONSTRAINT finance_transactions_category_owner_fk
        FOREIGN KEY (category_id, user_id)
        REFERENCES finance_categories (id, user_id) ON DELETE RESTRICT
);

CREATE INDEX finance_transactions_user_date_idx
    ON finance_transactions (user_id, occurred_on DESC);
CREATE INDEX finance_transactions_user_type_idx
    ON finance_transactions (user_id, type, occurred_on DESC);
CREATE INDEX finance_transactions_category_idx
    ON finance_transactions (category_id);

CREATE TABLE finance_budgets (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    month       DATE NOT NULL,
    category_id BIGINT,
    amount      NUMERIC(14, 2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT finance_budgets_month_check CHECK (month = date_trunc('month', month)::date),
    CONSTRAINT finance_budgets_amount_check CHECK (amount > 0),
    CONSTRAINT finance_budgets_category_owner_fk
        FOREIGN KEY (category_id, user_id)
        REFERENCES finance_categories (id, user_id) ON DELETE CASCADE
);

-- One overall budget per user/month and one budget per category/month.
CREATE UNIQUE INDEX finance_budgets_overall_key
    ON finance_budgets (user_id, month) WHERE category_id IS NULL;
CREATE UNIQUE INDEX finance_budgets_category_key
    ON finance_budgets (user_id, month, category_id) WHERE category_id IS NOT NULL;

CREATE TABLE savings_goals (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    target_amount NUMERIC(14, 2) NOT NULL,
    target_date   DATE,
    status        TEXT NOT NULL DEFAULT 'active',
    notes         TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT savings_goals_status_check CHECK (status IN ('active', 'achieved', 'archived')),
    CONSTRAINT savings_goals_target_check CHECK (target_amount > 0),
    CONSTRAINT savings_goals_name_check CHECK (btrim(name) <> '' AND length(name) <= 120),
    UNIQUE (id, user_id)
);

CREATE INDEX savings_goals_user_idx ON savings_goals (user_id, status);

CREATE TABLE savings_goal_contributions (
    id             BIGSERIAL PRIMARY KEY,
    goal_id        BIGINT NOT NULL,
    user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount         NUMERIC(14, 2) NOT NULL,
    contributed_on DATE NOT NULL,
    note           TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT savings_goal_contributions_amount_check CHECK (amount > 0),
    CONSTRAINT savings_goal_contributions_goal_fk
        FOREIGN KEY (goal_id, user_id)
        REFERENCES savings_goals (id, user_id) ON DELETE CASCADE
);

CREATE INDEX savings_goal_contributions_goal_idx
    ON savings_goal_contributions (goal_id, contributed_on DESC);

CREATE TRIGGER finance_categories_set_updated_at
BEFORE UPDATE ON finance_categories
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER finance_transactions_set_updated_at
BEFORE UPDATE ON finance_transactions
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER finance_budgets_set_updated_at
BEFORE UPDATE ON finance_budgets
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER savings_goals_set_updated_at
BEFORE UPDATE ON savings_goals
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
