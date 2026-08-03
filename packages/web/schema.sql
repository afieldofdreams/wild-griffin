-- Wild Griffin landing-page signups.
-- Applied automatically on server start (idempotent, safe to re-run).
CREATE TABLE IF NOT EXISTS signups (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  role        TEXT        NOT NULL,
  region      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One signup per email address; a repeat submit updates the existing row
-- rather than inflating the supporter count.
CREATE UNIQUE INDEX IF NOT EXISTS signups_email_key
  ON signups (lower(email));
