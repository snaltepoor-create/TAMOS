-- SQL, 018_system_chat_directory.sql, private TAMOS conversations and authoritative bot classification.
ALTER TABLE users ADD COLUMN account_type TEXT NOT NULL DEFAULT 'user' CHECK(account_type IN ('user','bot','system'));
CREATE TABLE system_inboxes(user_id TEXT PRIMARY KEY REFERENCES users(id),chat_id TEXT NOT NULL UNIQUE REFERENCES chats(id),thread_id TEXT REFERENCES support_threads(id));
CREATE TABLE system_message_meta(message_id TEXT PRIMARY KEY REFERENCES messages(id),kind TEXT NOT NULL,source_id TEXT,payload TEXT NOT NULL);
CREATE TABLE system_deliveries(user_id TEXT NOT NULL REFERENCES users(id),source TEXT NOT NULL,source_id TEXT NOT NULL,message_id TEXT NOT NULL REFERENCES messages(id),PRIMARY KEY(user_id,source,source_id));
CREATE TABLE system_commands(user_id TEXT NOT NULL REFERENCES users(id),client_id TEXT NOT NULL,request_hash TEXT NOT NULL,message_id TEXT NOT NULL REFERENCES messages(id),reply_id TEXT NOT NULL REFERENCES messages(id),PRIMARY KEY(user_id,client_id));
CREATE INDEX system_message_source ON system_message_meta(kind,source_id);
