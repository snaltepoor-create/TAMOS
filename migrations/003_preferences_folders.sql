CREATE TABLE account_preferences(user_id TEXT PRIMARY KEY REFERENCES users(id), data TEXT NOT NULL DEFAULT '{}');
CREATE TABLE chat_folders(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), position INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL);
CREATE INDEX folders_owner_order ON chat_folders(user_id,position);
