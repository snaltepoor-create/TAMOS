ALTER TABLE users ADD COLUMN avatar_original TEXT REFERENCES uploads(id);
CREATE INDEX users_avatar_original ON users(avatar_original) WHERE avatar_original IS NOT NULL;
