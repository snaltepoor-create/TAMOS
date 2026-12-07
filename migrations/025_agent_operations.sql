CREATE TABLE agent_model_limits (
  agent_id TEXT PRIMARY KEY REFERENCES agent_accounts(user_id),
  daily_tokens INTEGER NOT NULL CHECK(daily_tokens > 0)
);

CREATE TABLE agent_model_runs (
  agent_id TEXT NOT NULL REFERENCES agent_accounts(user_id),
  request_id TEXT NOT NULL,
  key_id TEXT NOT NULL REFERENCES agent_keys(id),
  day INTEGER NOT NULL,
  reserved INTEGER NOT NULL CHECK(reserved > 0),
  input_tokens INTEGER,
  output_tokens INTEGER,
  cached_tokens INTEGER,
  duration_ms INTEGER,
  calls INTEGER,
  result TEXT CHECK(result IN ('ok', 'error')),
  PRIMARY KEY(agent_id, request_id)
);
CREATE INDEX agent_model_runs_day ON agent_model_runs(agent_id, day);
CREATE INDEX agent_model_runs_retention ON agent_model_runs(day);

CREATE TABLE agent_action_receipts (
  agent_id TEXT NOT NULL REFERENCES agent_accounts(user_id),
  request_id TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY(agent_id, request_id)
);
CREATE INDEX agent_action_receipts_retention ON agent_action_receipts(created);
