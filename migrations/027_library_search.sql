CREATE TABLE library_documents (
  id INTEGER PRIMARY KEY,
  message_id TEXT NOT NULL UNIQUE
);
CREATE VIRTUAL TABLE library_search USING fts5(
  body, filename, tokenize='trigram case_sensitive 1', content='', contentless_delete=1
);
CREATE TABLE library_search_pending (message_id TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TABLE library_search_progress (
  singleton INTEGER PRIMARY KEY CHECK (singleton=1),
  after_id TEXT NOT NULL,
  complete INTEGER NOT NULL CHECK (complete IN (0,1))
);
INSERT INTO library_search_progress VALUES (1,'',0);

CREATE TRIGGER library_search_insert AFTER INSERT ON messages BEGIN
  INSERT OR IGNORE INTO library_search_pending VALUES (NEW.id);
END;
CREATE TRIGGER library_search_update AFTER UPDATE OF text,attachment,deleted,scheduled ON messages BEGIN
  INSERT OR IGNORE INTO library_search_pending VALUES (NEW.id);
END;
CREATE TRIGGER library_search_delete AFTER DELETE ON messages BEGIN
  INSERT OR IGNORE INTO library_search_pending VALUES (OLD.id);
END;
