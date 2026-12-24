-- 0009_research_coverage.sql
-- Per-cycle, per-source, per-location coverage evidence. This is what the
-- explorer shows as "sources checked" and "research coverage status".

CREATE TABLE research_coverage_logs (
    id            BIGSERIAL PRIMARY KEY,
    job_id        BIGINT NOT NULL REFERENCES research_jobs(id) ON DELETE CASCADE,
    source_id     BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    province_id   BIGINT REFERENCES provinces(id) ON DELETE SET NULL,
    district_id   BIGINT,
    tehsil_id     BIGINT,
    query         TEXT,
    records_found INTEGER NOT NULL DEFAULT 0,
    status        TEXT NOT NULL DEFAULT 'pending',
    notes         TEXT,
    started_at    TIMESTAMPTZ,
    finished_at   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT research_coverage_status_check CHECK (
        status IN ('completed', 'partial', 'no_results', 'source_unavailable',
                   'pending', 'failed')
    )
);

CREATE INDEX research_coverage_tehsil_idx
    ON research_coverage_logs (tehsil_id, created_at DESC);
CREATE INDEX research_coverage_district_idx
    ON research_coverage_logs (district_id, created_at DESC);
CREATE INDEX research_coverage_job_idx
    ON research_coverage_logs (job_id);
