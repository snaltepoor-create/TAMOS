-- SQL, migrations/023_agent_api.sql, owned AI principals, hashed keys and content-free durable events.
CREATE TABLE agent_accounts(user_id TEXT PRIMARY KEY REFERENCES users(id), owner_id TEXT NOT NULL REFERENCES users(id), enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)), created INTEGER NOT NULL, client_id TEXT NOT NULL, UNIQUE(owner_id,client_id));
CREATE TABLE agent_keys(id TEXT PRIMARY KEY, agent_id TEXT NOT NULL REFERENCES agent_accounts(user_id), token_hash TEXT NOT NULL UNIQUE, label TEXT NOT NULL, permissions TEXT NOT NULL, chat_ids TEXT, created INTEGER NOT NULL, expires INTEGER NOT NULL, revoked INTEGER, last_used INTEGER, ack_seq INTEGER NOT NULL DEFAULT 0, client_id TEXT NOT NULL, UNIQUE(agent_id,client_id));
CREATE INDEX agent_keys_account ON agent_keys(agent_id,revoked,expires);
CREATE TABLE agent_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,owner_id TEXT NOT NULL,agent_id TEXT NOT NULL,action TEXT NOT NULL,key_id TEXT,created INTEGER NOT NULL);
CREATE TABLE agent_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
INSERT INTO agent_meta VALUES('cursor_secret',lower(hex(randomblob(32))));
INSERT INTO agent_meta VALUES('pruned_through','0');
CREATE TABLE agent_events(seq INTEGER PRIMARY KEY AUTOINCREMENT,chat_id TEXT NOT NULL,message_id TEXT,kind TEXT NOT NULL,actor_id TEXT,target_id TEXT,created INTEGER NOT NULL);
CREATE INDEX agent_events_chat ON agent_events(chat_id,seq);
CREATE TABLE agent_membership_positions(chat_id TEXT NOT NULL REFERENCES chats(id),user_id TEXT NOT NULL REFERENCES agent_accounts(user_id),joined_seq INTEGER NOT NULL,PRIMARY KEY(chat_id,user_id));
CREATE TRIGGER agent_message_created AFTER INSERT ON messages WHEN NEW.scheduled=0 AND NEW.deleted=0 AND EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=NEW.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) VALUES(NEW.chat_id,NEW.id,'message.created',NEW.sender,CAST(unixepoch('subsec')*1000 AS INTEGER)); END;
CREATE TRIGGER agent_message_published AFTER UPDATE OF scheduled ON messages WHEN OLD.scheduled>0 AND NEW.scheduled=0 AND NEW.deleted=0 AND EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=NEW.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) VALUES(NEW.chat_id,NEW.id,'message.created',NEW.sender,CAST(unixepoch('subsec')*1000 AS INTEGER)); END;
CREATE TRIGGER agent_message_updated AFTER UPDATE OF text,attachment,pinned ON messages WHEN NEW.scheduled=0 AND OLD.scheduled=0 AND NEW.deleted=0 AND EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=NEW.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) VALUES(NEW.chat_id,NEW.id,'message.updated',NEW.sender,CAST(unixepoch('subsec')*1000 AS INTEGER)); END;
CREATE TRIGGER agent_message_deleted AFTER UPDATE OF deleted ON messages WHEN NEW.deleted=1 AND OLD.deleted=0 AND OLD.scheduled=0 AND EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=NEW.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) VALUES(NEW.chat_id,NEW.id,'message.deleted',NEW.sender,CAST(unixepoch('subsec')*1000 AS INTEGER)); END;
CREATE TRIGGER agent_member_joined AFTER INSERT ON members WHEN EXISTS(SELECT 1 FROM agent_accounts WHERE user_id=NEW.user_id AND enabled=1) OR EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=NEW.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,kind,target_id,created) VALUES(NEW.chat_id,'member.joined',NEW.user_id,CAST(unixepoch('subsec')*1000 AS INTEGER));
 INSERT INTO agent_membership_positions SELECT NEW.chat_id,NEW.user_id,(SELECT max(seq) FROM agent_events) WHERE EXISTS(SELECT 1 FROM agent_accounts WHERE user_id=NEW.user_id) ON CONFLICT(chat_id,user_id) DO UPDATE SET joined_seq=excluded.joined_seq; END;
CREATE TRIGGER agent_member_left AFTER DELETE ON members WHEN EXISTS(SELECT 1 FROM agent_accounts WHERE user_id=OLD.user_id AND enabled=1) OR EXISTS(SELECT 1 FROM members m JOIN agent_accounts a ON a.user_id=m.user_id WHERE m.chat_id=OLD.chat_id AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,kind,target_id,created) VALUES(OLD.chat_id,'member.left',OLD.user_id,CAST(unixepoch('subsec')*1000 AS INTEGER)); END;
CREATE TRIGGER agent_reaction_added AFTER INSERT ON reactions WHEN EXISTS(SELECT 1 FROM messages x JOIN members m ON m.chat_id=x.chat_id JOIN agent_accounts a ON a.user_id=m.user_id WHERE x.id=NEW.message_id AND x.scheduled=0 AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) SELECT chat_id,id,'message.reactions',NEW.user_id,CAST(unixepoch('subsec')*1000 AS INTEGER) FROM messages WHERE id=NEW.message_id; END;
CREATE TRIGGER agent_reaction_removed AFTER DELETE ON reactions WHEN EXISTS(SELECT 1 FROM messages x JOIN members m ON m.chat_id=x.chat_id JOIN agent_accounts a ON a.user_id=m.user_id WHERE x.id=OLD.message_id AND x.scheduled=0 AND a.enabled=1) BEGIN
 INSERT INTO agent_events(chat_id,message_id,kind,actor_id,created) SELECT chat_id,id,'message.reactions',OLD.user_id,CAST(unixepoch('subsec')*1000 AS INTEGER) FROM messages WHERE id=OLD.message_id; END;
