ALTER TABLE uploads ADD COLUMN metadata TEXT;
CREATE TABLE sticker_packs(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), name TEXT NOT NULL, type TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, cover TEXT, created INTEGER NOT NULL);
CREATE TABLE stickers(id TEXT PRIMARY KEY, pack_id TEXT NOT NULL REFERENCES sticker_packs(id), file_id TEXT NOT NULL REFERENCES uploads(id), emoji TEXT NOT NULL, position INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0);
CREATE INDEX stickers_pack ON stickers(pack_id,position);
CREATE TABLE installed_packs(user_id TEXT NOT NULL REFERENCES users(id), pack_id TEXT NOT NULL REFERENCES sticker_packs(id), created INTEGER NOT NULL, PRIMARY KEY(user_id,pack_id));
CREATE TABLE favorite_stickers(user_id TEXT NOT NULL REFERENCES users(id), sticker_id TEXT NOT NULL REFERENCES stickers(id), created INTEGER NOT NULL, PRIMARY KEY(user_id,sticker_id));
CREATE UNIQUE INDEX stickers_active_file ON stickers(pack_id,file_id) WHERE removed=0;
