CREATE TABLE chat_profiles(chat_id TEXT PRIMARY KEY REFERENCES chats(id),avatar TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',visibility TEXT NOT NULL DEFAULT 'private',slug TEXT UNIQUE);
ALTER TABLE votes RENAME TO votes_old;
CREATE TABLE votes(message_id TEXT REFERENCES messages(id),user_id TEXT REFERENCES users(id),option_idx INTEGER,PRIMARY KEY(message_id,user_id,option_idx));
INSERT INTO votes SELECT * FROM votes_old;
DROP TABLE votes_old;
CREATE TRIGGER votes_insert_change AFTER INSERT ON votes BEGIN INSERT INTO changes(chat_id,kind,created) SELECT chat_id,'messages',CAST(unixepoch('subsec')*1000 AS INTEGER) FROM messages WHERE id=NEW.message_id AND scheduled=0; END;
CREATE TRIGGER votes_update_change AFTER UPDATE ON votes BEGIN INSERT INTO changes(chat_id,kind,created) SELECT chat_id,'messages',CAST(unixepoch('subsec')*1000 AS INTEGER) FROM messages WHERE id=NEW.message_id AND scheduled=0; END;
CREATE TRIGGER votes_delete_change AFTER DELETE ON votes BEGIN INSERT INTO changes(chat_id,kind,created) SELECT chat_id,'messages',CAST(unixepoch('subsec')*1000 AS INTEGER) FROM messages WHERE id=OLD.message_id AND scheduled=0; END;
