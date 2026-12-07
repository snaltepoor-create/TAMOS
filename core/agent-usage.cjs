// JavaScript, core/agent-usage.cjs, model budgets and repeat-safe TAMOS actions.
'use strict';
const { createHash } = require('node:crypto');
const dayMs = 86400000;
const maxRunTokens = 1000000;
const maxDailyTokens = 10000000;
const today = () => Math.floor(Date.now() / dayMs);

function attachUsage({ db, one, run, error, validClient }) {
  function transaction(fn) {
    db.exec('SAVEPOINT agent_operation');
    try {
      const result = fn();
      db.exec('RELEASE agent_operation');
      return result;
    } catch (e) {
      db.exec('ROLLBACK TO agent_operation');
      db.exec('RELEASE agent_operation');
      throw e;
    }
  }

  function integer(value, min, max) {
    if (!Number.isSafeInteger(value) || value < min || value > max) error(400, 'INVALID_REQUEST', 'Неверное значение счётчика');
    return value;
  }

  function stats(agent, day = today()) {
    const row = one(`SELECT
       coalesce(sum(calls),0) AS calls,
       count(result) AS runs,
       coalesce(sum(CASE WHEN result='error' THEN 1 ELSE 0 END),0) AS errors,
       coalesce(sum(input_tokens),0) AS input_tokens,
       coalesce(sum(output_tokens),0) AS output_tokens,
       coalesce(sum(cached_tokens),0) AS cached_tokens,
       coalesce(sum(CASE WHEN result IS NULL THEN reserved ELSE 0 END),0) AS reserved_tokens,
       coalesce(sum(CASE WHEN result IS NULL THEN 1 ELSE 0 END),0) AS pending,
       round(avg(duration_ms)) AS average_ms
       FROM agent_model_runs WHERE agent_id=? AND day=?`, agent, day);
    return {
      day: new Date(day * dayMs).toISOString().slice(0, 10),
      reset_at: (day + 1) * dayMs,
      daily_tokens: one('SELECT daily_tokens FROM agent_model_limits WHERE agent_id=?', agent)?.daily_tokens ?? null,
      ...row,
    };
  }

  function setLimit(agent, value) {
    if (value === null) run('DELETE FROM agent_model_limits WHERE agent_id=?', agent);
    else run(`INSERT INTO agent_model_limits VALUES(?,?) ON CONFLICT(agent_id)
      DO UPDATE SET daily_tokens=excluded.daily_tokens`, agent, integer(value, 1, maxDailyTokens));
    return stats(agent);
  }

  function entry(user, id) {
    if (!validClient(id)) error(400, 'INVALID_REQUEST', 'Нужен постоянный client_id');
    return one('SELECT * FROM agent_model_runs WHERE agent_id=? AND request_id=?', user.id, id);
  }

  function reserve(user, body) {
    const requested = integer(body.tokens, 1, maxRunTokens);
    return transaction(() => {
      const previous = entry(user, body.client_id);
      if (previous) {
        if (previous.key_id !== user.agent_key.id || previous.reserved !== requested) {
          error(409, 'IDEMPOTENCY_CONFLICT', 'Идентификатор вызова уже использован');
        }
        return { acquired: false, completed: previous.result !== null };
      }
      const day = today();
      const s = stats(user.id, day);
      if (s.daily_tokens !== null && s.input_tokens + s.output_tokens + s.reserved_tokens + requested > s.daily_tokens) {
        error(429, 'MODEL_BUDGET_EXCEEDED', 'Дневной лимит модели исчерпан');
      }
      run('INSERT INTO agent_model_runs(agent_id,request_id,key_id,day,reserved) VALUES(?,?,?,?,?)',
        user.id, body.client_id, user.agent_key.id, day, requested);
      return { acquired: true, completed: false };
    });
  }

  function finish(user, body) {
    const input = integer(body.input_tokens, 0, maxRunTokens);
    const output = integer(body.output_tokens, 0, maxRunTokens);
    const cache = integer(body.cached_tokens ?? 0, 0, input);
    const ms = integer(body.duration_ms, 0, 24 * 60 * 60 * 1000);
    const calls = integer(body.calls ?? 1, 0, 1000);
    if (!['ok', 'error'].includes(body.result)) error(400, 'INVALID_REQUEST', 'Укажите результат вызова');
    return transaction(() => {
      const previous = entry(user, body.client_id);
      if (!previous || previous.key_id !== user.agent_key.id) error(404, 'NOT_FOUND', 'Резерв не найден');
      if (previous.result !== null) {
        if (previous.result !== body.result || previous.input_tokens !== input || previous.output_tokens !== output ||
            previous.cached_tokens !== cache || previous.duration_ms !== ms || previous.calls !== calls) {
          error(409, 'IDEMPOTENCY_CONFLICT', 'Счётчики завершённого вызова уже сохранены');
        }
        return { ok: true, duplicate: true };
      }
      run(`UPDATE agent_model_runs SET input_tokens=?,output_tokens=?,cached_tokens=?,duration_ms=?,calls=?,result=?
        WHERE agent_id=? AND request_id=?`, input, output, cache, ms, calls, body.result, user.id, body.client_id);
      return { ok: true, duplicate: false };
    });
  }

  function action(user, id, intent, change) {
    if (!validClient(id)) error(400, 'INVALID_REQUEST', 'Нужен постоянный client_id');
    const fingerprint = createHash('sha256').update(JSON.stringify(intent)).digest('hex');
    return transaction(() => {
      const previous = one('SELECT fingerprint FROM agent_action_receipts WHERE agent_id=? AND request_id=?', user.id, id);
      if (previous) {
        if (previous.fingerprint !== fingerprint) error(409, 'IDEMPOTENCY_CONFLICT', 'Идентификатор действия уже использован');
        return { duplicate: true, changed: false };
      }
      const changed = change();
      run('INSERT INTO agent_action_receipts VALUES(?,?,?,?)', user.id, id, fingerprint, Date.now());
      return { duplicate: false, changed };
    });
  }

  function prune() {
    run('DELETE FROM agent_model_runs WHERE day<?', today() - 30);
    run('DELETE FROM agent_action_receipts WHERE created<?', Date.now() - 30 * dayMs);
  }

  return { stats, setLimit, reserve, finish, action, prune };
}

module.exports = { attachUsage };
