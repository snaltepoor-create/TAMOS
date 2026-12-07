CREATE TABLE recognized_devices(hash TEXT PRIMARY KEY,created INTEGER NOT NULL);
CREATE TABLE device_registrations(device_hash TEXT NOT NULL REFERENCES recognized_devices(hash),user_id TEXT NOT NULL REFERENCES users(id),PRIMARY KEY(device_hash,user_id));
CREATE TABLE trusted_devices(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,device_hash TEXT NOT NULL REFERENCES recognized_devices(hash),PRIMARY KEY(user_id,device_hash));
CREATE TABLE recovery_keys(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,active_hash TEXT,pending_hash TEXT);
CREATE TABLE login_challenges(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,device_hash TEXT NOT NULL,code TEXT NOT NULL,expires INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,device_name TEXT NOT NULL);
