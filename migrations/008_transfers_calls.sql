CREATE TABLE upload_transfers(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,offset INTEGER NOT NULL DEFAULT 0,updated INTEGER NOT NULL,finished INTEGER NOT NULL DEFAULT 0);
CREATE INDEX upload_transfers_owner ON upload_transfers(user_id,updated);
CREATE TABLE call_sessions(id TEXT PRIMARY KEY,chat_id TEXT NOT NULL REFERENCES chats(id),caller TEXT NOT NULL REFERENCES users(id),callee TEXT NOT NULL REFERENCES users(id),caller_session TEXT NOT NULL,accepted_session TEXT,state TEXT NOT NULL,offer TEXT NOT NULL,video INTEGER NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL);
CREATE INDEX call_sessions_recipient ON call_sessions(callee,state,expires);
