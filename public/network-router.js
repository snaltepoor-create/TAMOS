// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

// Shared transport contract. No sockets, credentials or second outbox here.
// send(row, onState) -> {state: 'accepted'|'delivered', message, transport}.
(function (root, factory) {
  const value = factory();
  if (typeof module === 'object' && module.exports) module.exports = value;else root.SferaNetwork = value;
})(globalThis, () => {
  const MODES = ['centralized', 'automatic', 'decentralized'];
  const failure = (code, message, retryable = false) => Object.assign(new Error(message), {
    code,
    retryable
  });
  const unavailable = e => e?.code === 'NETWORK_UNAVAILABLE' || [502, 503, 504].includes(e?.status);
  function eligible(row) {
    return (row.kind === 'direct' || row.kind === 'group' && row.community === true || row.kind === 'group' && Array.isArray(row.members) && row.members.length >= 3 && row.members.length <= 8) && typeof row.payload?.text === 'string' && row.payload.text.trim().length > 0 && Object.keys(row.payload).every(k => ['text', 'client_id'].includes(k));
  }
  class Router {
    constructor({
      central,
      p2p,
      enabled = false,
      mode = 'centralized',
      now = Date.now,
      cooldown = 60000,
      confirm = 2000,
      safeAccount = false,
      centralReady = () => true
    }) {
      Object.assign(this, {
        central,
        p2p,
        enabled,
        now,
        cooldown,
        confirm,
        safeAccount,
        centralReady
      });
      this.mode = enabled && MODES.includes(mode) ? mode : 'centralized';
      this.failures = 0;
      this.firstFailure = 0;
      this.fallbackUntil = 0;
    }
    setMode(mode) {
      if (!MODES.includes(mode) || !this.enabled && mode !== 'centralized') throw failure('UNSUPPORTED', __sferaText("\u042D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 \u044D\u0442\u043E\u0439 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0435"));
      this.mode = mode;
      this.failures = 0;
      this.fallbackUntil = 0;
    }
    async peer(row, emit) {
      if (!eligible(row) || !this.p2p) throw failure('UNSUPPORTED', __sferaText("P2P: \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u043B\u0438\u0447\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0438 \u0442\u0435\u043A\u0441\u0442 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u043E\u0439 \u043C\u0430\u043B\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u044B"));
      // Persist routing intent BEFORE any bytes leave. An uncertain send remains
      // on this transport across a restart, even if the central server recovers.
      await emit('sending', 'p2p');
      return this.p2p.send(row, emit);
    }
    async send(row, emit = async () => {}) {
      if (row.community === true) {
        if (!this.enabled || this.mode === 'centralized') throw failure('MODE_WAIT', __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0447\u0435\u0440\u0435\u0437 P2P; \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 Automatic \u0438\u043B\u0438 Decentralized"), true);
        return this.peer(row, emit);
      }
      if (this.safeAccount) {
        // A central attempt may have succeeded before its response was lost.
        // Never send that logical ID as plaintext/ciphertext on a second path.
        if (row.transport === 'central') {
          if (this.mode === 'decentralized') throw failure('MODE_WAIT', __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430; \u0436\u0434\u0451\u043C Centralized \u0438\u043B\u0438 Automatic"), true);
          return this.central.send(row, emit);
        }
        if (row.transport === 'p2p') {
          if (this.mode === 'centralized') throw failure('MODE_WAIT', __sferaText("\u0417\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430; \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 P2P"), true);
          return this.peer(row, emit);
        }
        if (this.mode === 'automatic') {
          const readiness = this.centralReady();
          if (readiness === null) throw failure('MODE_WAIT', __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u044C \u0446\u0435\u043D\u0442\u0440\u0430; \u0437\u0430\u0434\u0430\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E"), true);
          if (!readiness) return this.peer(row, emit);
        }
      }
      if (!this.enabled || this.mode === 'centralized') {
        if (row.transport === 'p2p') throw failure('MODE_CONFLICT', __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0443\u0436\u0435 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u0432 P2P. \u0412\u0435\u0440\u043D\u0438\u0442\u0435\u0441\u044C \u0432 \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0434\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438"));
        return this.central.send(row, emit);
      }
      if (this.mode === 'decentralized' || row.transport === 'p2p') return this.peer(row, emit);
      if (this.now() < this.fallbackUntil && eligible(row)) return this.peer(row, emit);
      try {
        const result = await this.central.send(row, emit);
        this.failures = 0;
        this.fallbackUntil = 0;
        return result;
      } catch (e) {
        // HTTP rejection, auth, throttling, malformed JSON and TLS trust errors
        // are NOT proof that central delivery is unavailable.
        if (this.safeAccount) throw e;
        if (!unavailable(e)) {
          this.failures = 0;
          this.fallbackUntil = 0;
          throw e;
        }
        if (!this.failures++) this.firstFailure = this.now();
        if (this.failures < 2 || this.now() - this.firstFailure < this.confirm) throw e;
        this.fallbackUntil = this.now() + this.cooldown;
        if (!eligible(row)) throw e;
        return this.peer(row, emit);
      }
    }
  }
  function centralAdapter(post) {
    return {
      async send(row, emit) {
        await emit('sending', 'central');
        const message = await post('/chats/' + row.chat + '/messages', row.payload);
        await emit('accepted', 'central');
        return {
          state: 'accepted',
          message,
          transport: 'central'
        };
      }
    };
  }
  function mergeRecipients(previous = [], current = []) {
    // An account may have several independently acknowledged devices. A legacy
    // account-only ACK must not become an ACK for a newly addressed device.
    const key = r => JSON.stringify([r.user, r.device || null, r.purpose || null]);
    const old = new Map(previous.map(r => [key(r), r]));
    return current.map(r => {
      const before = old.get(key(r));
      if (!before) return r;
      if (before.state === 'delivered') return before;
      return {
        ...r,
        copies: Math.max(before.copies || 0, r.copies || 0),
        expires: r.expires || before.expires
      };
    });
  }
  function groupDeliveryLabel(recipients = []) {
    const delivered = recipients.filter(r => r.state === 'delivered').length;
    const prefix = __sferaText("\u0414\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E {p0} \u0438\u0437 {p1}", delivered, recipients.length);
    if (recipients.some(r => r.state === 'expired')) return prefix + __sferaText(" \xB7 \u0447\u0430\u0441\u0442\u044C \u0441\u0440\u043E\u043A\u043E\u0432 \u0438\u0441\u0442\u0435\u043A\u043B\u0430");
    if (recipients.some(r => r.state === 'failed')) return prefix + __sferaText(" \xB7 \u043E\u0448\u0438\u0431\u043A\u0430 \u0443 \u0447\u0430\u0441\u0442\u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432");
    if (delivered === recipients.length) return prefix;
    return prefix + (recipients.some(r => r.state !== 'delivered' && r.copies >= 2) ? __sferaText(" \xB7 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0434\u043B\u044F \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0445") : __sferaText(" \xB7 \u0436\u0434\u0451\u043C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F"));
  }
  function resendRow(row, id, created = Date.now()) {
    // A new logical message cannot inherit recipient ACKs from the expired ID.
    return {
      ...row,
      id,
      created,
      status: 'queued',
      error: null,
      errorCode: null,
      storageCopies: 0,
      storageExpires: null,
      storageError: null,
      recipients: undefined,
      payload: {
        ...row.payload,
        client_id: id
      }
    };
  }
  // This drains the SAME <account>:outbox:<client_id> records used by reliable.js.
  class Outbox {
    constructor({
      store,
      router,
      user,
      onChange = async () => {},
      onResult = async () => {},
      active = () => true
    }) {
      Object.assign(this, {
        store,
        router,
        user,
        onChange,
        onResult,
        active
      });
      this.running = null;
    }
    drain() {
      if (this.running) return this.running;
      this.running = this.run().finally(() => this.running = null);
      return this.running;
    }
    async run() {
      const prefix = this.user + ':outbox:';
      const rows=(await this.store.list(prefix)).sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id));
      if(this.router.mode!=='centralized')return this.sendRows(prefix,rows);
      const byChat=new Map();
      for(const row of rows){
        if(!byChat.has(row.chat))byChat.set(row.chat,[]);
        byChat.get(row.chat).push(row);
      }
      const batches=[...byChat.values()];
      for(let i=0;i<batches.length&&this.active();i+=3){
        if(this.router.mode!=='centralized')break;
        const outcomes=await Promise.allSettled(batches.slice(i,i+3).map(chat=>this.sendRows(prefix,chat,'centralized')));
        const rejected=outcomes.find(result=>result.status==='rejected');
        if(rejected)throw rejected.reason;
      }
    }
    async sendRows(prefix, rows, mode) {
      for (const row of rows) {
        if (mode && this.router.mode !== mode) return;
        if (!this.active()) return;
        if (['failed', 'expired'].includes(row.status)) continue;
        const emit = async (status, transport) => {
          if (!this.active()) throw failure('SESSION_CHANGED', __sferaText("\u0421\u0435\u0430\u043D\u0441 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F"), true);
          if (row.kind === 'group' && row.recipients && status === 'sending') status = 'group-pending';
          if (row.storageCopies >= 2 && row.storageExpires > Date.now() && ['sending', 'storing', 'stored-1', 'relay-sent'].includes(status)) status = 'stored';
          if (row.status === status && row.transport === transport && !row.error) return;
          row.status = status;
          if (transport) row.transport = transport;
          row.error = null;
          await this.store.put(prefix + row.id, row);
          if (this.active()) await this.onChange(row);
        };
        try {
          const result = await this.router.send(row, emit);
          if (!this.active()) return;
          if (result.state === 'group-pending') {
            row.recipients = mergeRecipients(row.recipients, result.recipients);
            const terminal = row.recipients.every(r => ['delivered', 'expired', 'failed'].includes(r.state));
            row.status = terminal && row.recipients.some(r => r.state !== 'delivered') ? row.recipients.some(r => r.state === 'expired') ? 'expired' : 'failed' : 'group-pending';
            row.transport = 'p2p';
            row.error = null;
            await this.store.put(prefix + row.id, row);
            await this.onChange(row);
            continue;
          }
          if (result.state === 'stored') {
            row.status = result.copies >= 2 ? 'stored' : 'stored-1';
            row.storageCopies = result.copies;
            row.storageExpires = result.expires;
            row.storageError = result.error || null;
            row.error = result.copies < 2 ? __sferaText("\u041F\u043E\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 1 \u0438\u0437 2 \u043A\u043E\u043F\u0438\u0439 \xB7 ") + (result.error || __sferaText("\u043D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438")) : null;
            await this.store.put(prefix + row.id, row);
            await this.onChange(row);
            continue;
          }
          // Persist history before removing outbox, so a crash at any boundary
          // only replays the same id, never loses an accepted message.
          await this.onResult(row, result);
          await this.store.remove(prefix + row.id);
          await this.onChange(null, row.id);
        } catch (e) {
          if (!this.active()) return;
          row.status = e.retryable || unavailable(e) || !e.status && !e.code || e.status === 429 || e.status >= 500 ? 'queued' : 'failed';
          row.errorCode = e.code || null;
          if (e.code === 'STORAGE_EXPIRED' || e.code === 'MESSAGE_EXPIRED') row.status = 'expired';
          row.error = e.code === 'NETWORK_UNAVAILABLE' ? __sferaText("\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438. \u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0431\u0443\u0434\u0435\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0430.") : __sferaError(e.message);
          await this.store.put(prefix + row.id, row);
          await this.onChange(row);
          if (row.status === 'queued' && !(this.router.safeAccount && (e.code === 'MODE_WAIT' || unavailable(e)))) break;
        }
      }
    }
  }
  function mergeMessages(central, peer) {
    const result = new Map();
    for (const m of [...peer, ...central]) {
      const key = m.sender + ':' + (m.client_id || m.id),
        old = result.get(key);
      const preferred = old && old.transport !== 'p2p' && m.transport === 'p2p' ? old : m;
      // Keep server IDs/cursors for server actions, without downgrading a real
      // recipient ACK when an uncertain central attempt appears in history.
      const delivered = old?.peerDelivered || m.peerDelivered || [old, m].some(x => x?.transport === 'p2p' && x.delivery === 'delivered');
      result.set(key, delivered ? {
        ...preferred,
        peerDelivered: true
      } : preferred);
    }
    const rows = [...result.values()],
      mixed = rows.some(m => m.transport === 'p2p');
    return rows.sort((a, b) => (mixed ? a.created - b.created : 0) || (a.seq || 0) - (b.seq || 0) || a.id.localeCompare(b.id));
  }
  return {
    MODES,
    Router,
    Outbox,
    centralAdapter,
    eligible,
    failure,
    unavailable,
    mergeMessages,
    mergeRecipients,
    groupDeliveryLabel,
    resendRow
  };
});
