CREATE TABLE push_devices(session_hash TEXT PRIMARY KEY REFERENCES sessions(hash) ON DELETE CASCADE,token TEXT NOT NULL,updated INTEGER NOT NULL);
CREATE INDEX push_devices_token ON push_devices(token);
