ALTER TABLE login_challenges ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','denied','consumed'));
ALTER TABLE login_challenges ADD COLUMN decided_by_device TEXT;
ALTER TABLE login_challenges ADD COLUMN decided_at INTEGER;
ALTER TABLE sessions ADD COLUMN device_hash TEXT;
ALTER TABLE sessions ADD COLUMN platform TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN os TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN location TEXT NOT NULL DEFAULT '';
CREATE TABLE security_events(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL,created INTEGER NOT NULL,device TEXT NOT NULL DEFAULT '',platform TEXT NOT NULL DEFAULT '',
 os TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',request_id TEXT NOT NULL,
 session_id TEXT,read_at INTEGER,response TEXT,responded_at INTEGER,notified_at INTEGER,
 UNIQUE(user_id,kind,request_id)
);
CREATE INDEX security_events_user_created ON security_events(user_id,created DESC);
ALTER TABLE push_events ADD COLUMN security_id TEXT;
CREATE INDEX push_events_security ON push_events(security_id,user_id);
CREATE TABLE security_push_outbox(
 event_id TEXT PRIMARY KEY REFERENCES security_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL
);
