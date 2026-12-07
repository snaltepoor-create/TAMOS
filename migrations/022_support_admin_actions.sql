-- SQL, 022_support_admin_actions.sql, durable idempotency for platform verification decisions.
CREATE TABLE support_admin_actions(actor TEXT NOT NULL REFERENCES users(id), client_id TEXT NOT NULL, request_hash TEXT NOT NULL, result TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(actor,client_id));
