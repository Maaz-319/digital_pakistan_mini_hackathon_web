-- 0005_research_runtime.sql
-- Persistent research jobs, the 12-hour schedule singleton and admin settings.
-- Jobs are runtime records, never seeded with fake results.

CREATE TABLE research_jobs (
    id                  BIGSERIAL PRIMARY KEY,
    job_type            TEXT NOT NULL,
    trigger             TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'pending',
    scheduled_for       TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at          TIMESTAMPTZ,
    finished_at         TIMESTAMPTZ,
    heartbeat_at        TIMESTAMPTZ,
    sources_total       INTEGER NOT NULL DEFAULT 0,
    sources_checked     INTEGER NOT NULL DEFAULT 0,
    sources_failed      INTEGER NOT NULL DEFAULT 0,
    records_found       INTEGER NOT NULL DEFAULT 0,
    records_inserted    INTEGER NOT NULL DEFAULT 0,
    records_updated     INTEGER NOT NULL DEFAULT 0,
    records_skipped     INTEGER NOT NULL DEFAULT 0,
    stats               JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_summary       TEXT,
    triggered_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT research_jobs_type_check CHECK (
        job_type IN ('full', 'mandi', 'opportunities', 'manual')
    ),
    CONSTRAINT research_jobs_trigger_check CHECK (
        trigger IN ('schedule', 'manual', 'startup', 'cli')
    ),
    CONSTRAINT research_jobs_status_check CHECK (
        status IN ('pending', 'running', 'completed', 'partial', 'failed', 'cancelled')
    )
);

-- At most one running research job can exist, even across multiple processes.
CREATE UNIQUE INDEX research_jobs_single_running
    ON research_jobs (status) WHERE status = 'running';
CREATE INDEX research_jobs_status_idx ON research_jobs (status, scheduled_for);
CREATE INDEX research_jobs_created_idx ON research_jobs (created_at DESC);

CREATE TABLE research_schedule (
    id            SMALLINT PRIMARY KEY,
    interval_hours INTEGER NOT NULL DEFAULT 12,
    next_run_at   TIMESTAMPTZ,
    last_run_at   TIMESTAMPTZ,
    last_job_id   BIGINT REFERENCES research_jobs(id) ON DELETE SET NULL,
    is_paused     BOOLEAN NOT NULL DEFAULT false,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT research_schedule_singleton CHECK (id = 1),
    CONSTRAINT research_schedule_interval_check CHECK (interval_hours BETWEEN 1 AND 168)
);

-- Singleton configuration row; not business data.
INSERT INTO research_schedule (id, interval_hours) VALUES (1, 12)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE admin_settings (
    key         TEXT PRIMARY KEY,
    value       JSONB NOT NULL,
    updated_by  BIGINT REFERENCES users(id) ON DELETE SET NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT admin_settings_key_check CHECK (key ~ '^[a-z0-9_.-]+$')
);

CREATE TRIGGER research_schedule_set_updated_at
BEFORE UPDATE ON research_schedule
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
