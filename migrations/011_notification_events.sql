CREATE TABLE push_events (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 device_key TEXT NOT NULL, kind TEXT NOT NULL, created INTEGER NOT NULL,
 provider_at INTEGER, received_at INTEGER, posted_at INTEGER, acted_at INTEGER,
 status TEXT NOT NULL DEFAULT 'queued', client_status TEXT, error TEXT
);
CREATE INDEX push_events_user_created ON push_events(user_id,created);
