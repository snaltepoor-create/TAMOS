-- Bind uploads to the key that created them until the file becomes visible in a permitted chat.
CREATE TABLE agent_upload_keys (
  upload_id TEXT PRIMARY KEY REFERENCES uploads(id) ON DELETE CASCADE,
  key_id TEXT NOT NULL REFERENCES agent_keys(id)
);
