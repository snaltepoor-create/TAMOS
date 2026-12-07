-- SQL, 016_public_usernames.sql, public handles are independent of immutable credential logins.
ALTER TABLE users ADD COLUMN public_username TEXT CHECK(public_username IS NULL OR (
 length(public_username) BETWEEN 5 AND 32 AND public_username NOT GLOB '*[^A-Za-z0-9_]*'
 AND public_username GLOB '[A-Za-z]*' AND public_username GLOB '*[A-Za-z0-9]'));
CREATE UNIQUE INDEX users_public_username ON users(public_username COLLATE NOCASE);
CREATE TABLE username_claims(
 username TEXT PRIMARY KEY COLLATE NOCASE,
 kind TEXT NOT NULL CHECK(kind IN ('user','channel')),
 owner_id TEXT NOT NULL,
 UNIQUE(kind,owner_id)
);
INSERT INTO username_claims SELECT lower(slug),'channel',chat_id FROM chat_profiles WHERE slug IS NOT NULL;
UPDATE users SET public_username=username WHERE length(username) BETWEEN 5 AND 32
 AND username NOT GLOB '*[^A-Za-z0-9_]*' AND username GLOB '[A-Za-z]*' AND username GLOB '*[A-Za-z0-9]';
-- A pre-existing user/channel collision aborts this transactional migration; ownership is never guessed.
INSERT INTO username_claims SELECT lower(public_username),'user',id FROM users WHERE public_username IS NOT NULL;
CREATE TRIGGER username_user_insert AFTER INSERT ON users WHEN NEW.public_username IS NOT NULL BEGIN
 INSERT INTO username_claims VALUES(lower(NEW.public_username),'user',NEW.id);
END;
CREATE TRIGGER username_user_update AFTER UPDATE OF public_username ON users WHEN OLD.public_username IS NOT NEW.public_username BEGIN
 DELETE FROM username_claims WHERE kind='user' AND owner_id=OLD.id;
 INSERT INTO username_claims SELECT lower(NEW.public_username),'user',NEW.id WHERE NEW.public_username IS NOT NULL;
END;
CREATE TRIGGER username_user_delete AFTER DELETE ON users BEGIN
 DELETE FROM username_claims WHERE kind='user' AND owner_id=OLD.id;
END;
CREATE TRIGGER username_channel_insert AFTER INSERT ON chat_profiles WHEN NEW.slug IS NOT NULL BEGIN
 INSERT INTO username_claims VALUES(lower(NEW.slug),'channel',NEW.chat_id);
END;
CREATE TRIGGER username_channel_update AFTER UPDATE OF slug ON chat_profiles WHEN OLD.slug IS NOT NEW.slug BEGIN
 DELETE FROM username_claims WHERE kind='channel' AND owner_id=OLD.chat_id;
 INSERT INTO username_claims SELECT lower(NEW.slug),'channel',NEW.chat_id WHERE NEW.slug IS NOT NULL;
END;
CREATE TRIGGER username_channel_delete AFTER DELETE ON chat_profiles BEGIN
 DELETE FROM username_claims WHERE kind='channel' AND owner_id=OLD.chat_id;
END;
