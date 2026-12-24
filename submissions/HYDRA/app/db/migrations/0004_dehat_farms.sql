-- 0004_dehat_farms.sql
-- Farmer-owned records: farms, land, crops, expenses, sales and payments.
-- Every row originates from authenticated user input.

CREATE TABLE farms (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    province_id      BIGINT REFERENCES provinces(id) ON DELETE RESTRICT,
    district_id      BIGINT,
    tehsil_id        BIGINT,
    village          TEXT,
    total_area_acres NUMERIC(12, 2),
    notes            TEXT,
    is_archived      BOOLEAN NOT NULL DEFAULT false,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT farms_name_check CHECK (btrim(name) <> '' AND length(name) <= 120),
    CONSTRAINT farms_area_check CHECK (total_area_acres IS NULL OR total_area_acres > 0),
    CONSTRAINT farms_district_hierarchy_fk
        FOREIGN KEY (district_id, province_id)
        REFERENCES districts (id, province_id) ON DELETE RESTRICT,
    CONSTRAINT farms_tehsil_hierarchy_fk
        FOREIGN KEY (tehsil_id, district_id)
        REFERENCES tehsils (id, district_id) ON DELETE RESTRICT,
    UNIQUE (id, user_id)
);

CREATE INDEX farms_user_idx ON farms (user_id, is_archived);
CREATE INDEX farms_tehsil_idx ON farms (tehsil_id);

CREATE TABLE land_records (
    id            BIGSERIAL PRIMARY KEY,
    farm_id       BIGINT NOT NULL,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    khasra_number TEXT,
    area_acres    NUMERIC(12, 2) NOT NULL,
    ownership     TEXT NOT NULL DEFAULT 'owned',
    lease_amount  NUMERIC(14, 2),
    lease_start   DATE,
    lease_end     DATE,
    notes         TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT land_records_area_check CHECK (area_acres > 0),
    CONSTRAINT land_records_ownership_check CHECK (
        ownership IN ('owned', 'leased', 'shared', 'other')
    ),
    CONSTRAINT land_records_lease_check CHECK (
        lease_amount IS NULL OR lease_amount >= 0
    ),
    CONSTRAINT land_records_lease_dates_check CHECK (
        lease_start IS NULL OR lease_end IS NULL OR lease_end >= lease_start
    ),
    CONSTRAINT land_records_farm_fk
        FOREIGN KEY (farm_id, user_id)
        REFERENCES farms (id, user_id) ON DELETE CASCADE
);

CREATE INDEX land_records_farm_idx ON land_records (farm_id);

CREATE TABLE crops (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farm_id       BIGINT NOT NULL,
    name          TEXT NOT NULL,
    variety       TEXT,
    season        TEXT NOT NULL DEFAULT 'other',
    sown_on       DATE,
    harvested_on  DATE,
    area_acres    NUMERIC(12, 2),
    expected_yield NUMERIC(14, 3),
    actual_yield  NUMERIC(14, 3),
    yield_unit    TEXT,
    status        TEXT NOT NULL DEFAULT 'planned',
    notes         TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT crops_name_check CHECK (btrim(name) <> '' AND length(name) <= 120),
    CONSTRAINT crops_season_check CHECK (
        season IN ('kharif', 'rabi', 'zaid', 'perennial', 'other')
    ),
    CONSTRAINT crops_status_check CHECK (
        status IN ('planned', 'growing', 'harvested', 'sold', 'closed', 'failed')
    ),
    CONSTRAINT crops_area_check CHECK (area_acres IS NULL OR area_acres > 0),
    CONSTRAINT crops_yield_check CHECK (
        (expected_yield IS NULL OR expected_yield >= 0)
        AND (actual_yield IS NULL OR actual_yield >= 0)
    ),
    CONSTRAINT crops_dates_check CHECK (
        sown_on IS NULL OR harvested_on IS NULL OR harvested_on >= sown_on
    ),
    CONSTRAINT crops_farm_fk
        FOREIGN KEY (farm_id, user_id)
        REFERENCES farms (id, user_id) ON DELETE CASCADE,
    UNIQUE (id, user_id)
);

CREATE INDEX crops_farm_idx ON crops (farm_id, season);
CREATE INDEX crops_user_status_idx ON crops (user_id, status);

CREATE TABLE crop_expenses (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_id      BIGINT NOT NULL,
    category     TEXT NOT NULL,
    amount       NUMERIC(14, 2) NOT NULL,
    incurred_on  DATE NOT NULL,
    description  TEXT,
    vendor       TEXT,
    receipt_ref  TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT crop_expenses_amount_check CHECK (amount > 0),
    CONSTRAINT crop_expenses_category_check CHECK (
        category IN ('seeds', 'fertilizer', 'pesticide', 'labour', 'irrigation',
                     'machinery', 'transport', 'land_preparation', 'harvesting', 'other')
    ),
    CONSTRAINT crop_expenses_crop_fk
        FOREIGN KEY (crop_id, user_id)
        REFERENCES crops (id, user_id) ON DELETE CASCADE
);

CREATE INDEX crop_expenses_crop_idx ON crop_expenses (crop_id, incurred_on DESC);
CREATE INDEX crop_expenses_user_idx ON crop_expenses (user_id, incurred_on DESC);

CREATE TABLE crop_sales (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_id      BIGINT NOT NULL,
    buyer_name   TEXT,
    quantity     NUMERIC(14, 3) NOT NULL,
    unit         TEXT NOT NULL DEFAULT 'kg',
    unit_price   NUMERIC(14, 2),
    total_amount NUMERIC(14, 2) NOT NULL,
    sold_on      DATE NOT NULL,
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT crop_sales_quantity_check CHECK (quantity > 0),
    CONSTRAINT crop_sales_total_check CHECK (total_amount > 0),
    CONSTRAINT crop_sales_unit_price_check CHECK (unit_price IS NULL OR unit_price >= 0),
    CONSTRAINT crop_sales_crop_fk
        FOREIGN KEY (crop_id, user_id)
        REFERENCES crops (id, user_id) ON DELETE CASCADE,
    UNIQUE (id, user_id)
);

CREATE INDEX crop_sales_crop_idx ON crop_sales (crop_id, sold_on DESC);

CREATE TABLE crop_payments (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sale_id     BIGINT NOT NULL,
    amount      NUMERIC(14, 2) NOT NULL,
    received_on DATE NOT NULL,
    method      TEXT,
    reference   TEXT,
    notes       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT crop_payments_amount_check CHECK (amount > 0),
    CONSTRAINT crop_payments_sale_fk
        FOREIGN KEY (sale_id, user_id)
        REFERENCES crop_sales (id, user_id) ON DELETE CASCADE
);

CREATE INDEX crop_payments_sale_idx ON crop_payments (sale_id, received_on DESC);

-- Defense in depth: a recorded payment can never exceed the sale total.
CREATE OR REPLACE FUNCTION hh_check_sale_payment_total()
RETURNS TRIGGER AS $$
DECLARE
    sale_total NUMERIC(14, 2);
    already_paid NUMERIC(14, 2);
BEGIN
    SELECT total_amount INTO sale_total
    FROM crop_sales
    WHERE id = NEW.sale_id
    FOR UPDATE;

    IF sale_total IS NULL THEN
        RAISE EXCEPTION 'Crop sale % does not exist', NEW.sale_id
            USING ERRCODE = '23503';
    END IF;

    SELECT COALESCE(SUM(amount), 0) INTO already_paid
    FROM crop_payments
    WHERE sale_id = NEW.sale_id
      AND id <> COALESCE(NEW.id, -1);

    IF already_paid + NEW.amount > sale_total THEN
        RAISE EXCEPTION 'Payment total (%) exceeds sale total (%) for sale %',
            already_paid + NEW.amount, sale_total, NEW.sale_id
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER crop_payments_total_guard
BEFORE INSERT OR UPDATE OF amount ON crop_payments
FOR EACH ROW EXECUTE FUNCTION hh_check_sale_payment_total();

CREATE TRIGGER farms_set_updated_at
BEFORE UPDATE ON farms
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER land_records_set_updated_at
BEFORE UPDATE ON land_records
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER crops_set_updated_at
BEFORE UPDATE ON crops
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER crop_sales_set_updated_at
BEFORE UPDATE ON crop_sales
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
