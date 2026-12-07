-- SQL, 019_community_creation.sql, retry-safe owner-only community creation.
CREATE TABLE community_creations (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  chat_id TEXT NOT NULL UNIQUE REFERENCES chats(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id,request_id)
);
