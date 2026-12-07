'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
function migrate(db) {
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)');
  for (const file of fs.readdirSync(path.join(__dirname, '../migrations')).filter(f=>/^\d+.*\.sql$/.test(f)).sort()) {
    if (db.prepare('SELECT 1 FROM schema_migrations WHERE version=?').get(file)) continue;
    db.exec('BEGIN IMMEDIATE');
    try { db.exec(fs.readFileSync(path.join(__dirname, '../migrations',file),'utf8')); db.prepare('INSERT INTO schema_migrations VALUES(?,?)').run(file,Date.now());db.exec('COMMIT'); }
    catch(e) { db.exec('ROLLBACK');throw e; }
  }
  for(const s of db.prepare('SELECT hash FROM sessions WHERE session_id IS NULL').all()) db.prepare('UPDATE sessions SET session_id=?,created=?,last_seen=? WHERE hash=?').run(crypto.randomUUID(),Date.now(),Date.now(),s.hash);
}
module.exports={migrate};
