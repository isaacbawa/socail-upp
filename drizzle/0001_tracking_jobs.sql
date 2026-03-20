CREATE TYPE tracking_job_status AS ENUM ('SCHEDULED', 'STARTED', 'SUCCEEDED', 'FAILED', 'RETRYING');

ALTER TABLE submissions
  ADD COLUMN tracking_next_run_at TIMESTAMPTZ,
  ADD COLUMN tracking_last_run_at TIMESTAMPTZ;

CREATE TABLE tracking_jobs (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  status tracking_job_status NOT NULL,
  queue_job_id TEXT,
  attempts_made INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ,
  error_message TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX tracking_jobs_submission_idx ON tracking_jobs (submission_id, scheduled_for DESC);
CREATE INDEX submissions_tracking_next_run_idx ON submissions (tracking_next_run_at);
