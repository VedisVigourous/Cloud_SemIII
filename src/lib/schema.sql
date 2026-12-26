-- CloudWise schema for Neon Serverless Postgres
-- Idempotent: safe to run repeatedly on empty or existing databases.

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  template_key TEXT,
  inputs_json JSONB NOT NULL,
  result_json JSONB NOT NULL,
  recommended_service TEXT NOT NULL,
  recommended_deployment TEXT NOT NULL,
  monthly_best_cost NUMERIC(12, 2) NOT NULL,
  peak_rps NUMERIC(10, 2) NOT NULL,
  sla_breach_hours INTEGER NOT NULL,
  users_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
