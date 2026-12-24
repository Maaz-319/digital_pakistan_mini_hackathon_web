-- 0001_geography.sql
-- Geographical reference data only. Rows are imported from a documented
-- public dataset with `npm run geo:import`; this migration seeds nothing.

CREATE TABLE provinces (
    id          BIGSERIAL PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    name_ur     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT provinces_code_format CHECK (code ~ '^[A-Z]{2,4}$'),
    CONSTRAINT provinces_name_not_blank CHECK (btrim(name) <> '')
);

CREATE TABLE districts (
    id          BIGSERIAL PRIMARY KEY,
    province_id BIGINT NOT NULL REFERENCES provinces(id) ON DELETE RESTRICT,
    code        TEXT,
    name        TEXT NOT NULL,
    name_ur     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT districts_name_not_blank CHECK (btrim(name) <> ''),
    UNIQUE (province_id, name),
    -- Composite key used by child tables to enforce that a tehsil's district
    -- actually belongs to the referenced province.
    UNIQUE (id, province_id)
);

CREATE UNIQUE INDEX districts_code_key ON districts (code) WHERE code IS NOT NULL;
CREATE INDEX districts_province_idx ON districts (province_id);

CREATE TABLE tehsils (
    id          BIGSERIAL PRIMARY KEY,
    district_id BIGINT NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
    code        TEXT,
    name        TEXT NOT NULL,
    name_ur     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tehsils_name_not_blank CHECK (btrim(name) <> ''),
    UNIQUE (district_id, name),
    UNIQUE (id, district_id)
);

CREATE UNIQUE INDEX tehsils_code_key ON tehsils (code) WHERE code IS NOT NULL;
CREATE INDEX tehsils_district_idx ON tehsils (district_id);

-- Audit trail for imported reference datasets (geography, etc.).
CREATE TABLE reference_data_imports (
    id          BIGSERIAL PRIMARY KEY,
    dataset     TEXT NOT NULL,
    source_name TEXT,
    source_url  TEXT,
    license     TEXT,
    stats       JSONB NOT NULL DEFAULT '{}'::jsonb,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

