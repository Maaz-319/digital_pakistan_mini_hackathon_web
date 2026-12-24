CREATE TABLE IF NOT EXISTS deployment_policy (
 id integer PRIMARY KEY CHECK (id=1),
 real_delivery boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
 id integer GENERATED ALWAYS AS IDENTITY (START WITH 100) PRIMARY KEY,
 display_name text NOT NULL,
 password_hash text NOT NULL,
 role text NOT NULL CHECK(role IN ('applicant','student','senior','alumni','facilities','cafe','organizer','admin')),
 enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mailboxes (
 email text PRIMARY KEY,
 member_id integer NOT NULL REFERENCES members ON DELETE CASCADE,
 is_primary boolean NOT NULL,
 university boolean NOT NULL,
 verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_login ON mailboxes(member_id) WHERE is_primary;
CREATE UNIQUE INDEX IF NOT EXISTS one_university ON mailboxes(member_id) WHERE university;
CREATE TABLE IF NOT EXISTS challenges (
 email text NOT NULL, purpose text NOT NULL, owner integer NOT NULL, digest text NOT NULL,
 expires timestamptz NOT NULL, tries integer NOT NULL DEFAULT 0,
 PRIMARY KEY(email,purpose,owner)
);
CREATE TABLE IF NOT EXISTS sessions (
 digest text PRIMARY KEY, member_id integer NOT NULL REFERENCES members ON DELETE CASCADE,
 expires timestamptz NOT NULL, last_used timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_member ON sessions(member_id);
CREATE TABLE IF NOT EXISTS rate_limits (
 bucket text PRIMARY KEY, until_at timestamptz NOT NULL, hits integer NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor integer, event text NOT NULL, target integer, at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS campus_data (
 id integer PRIMARY KEY CHECK (id=1), version bigint NOT NULL DEFAULT 0, body jsonb NOT NULL
);
