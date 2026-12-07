CREATE INDEX IF NOT EXISTS members_user_chat ON members(user_id, chat_id);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
