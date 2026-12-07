// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  let info = {
      enabled: false,
      mode: 'centralized',
      supported: false
    },
    router,
    queue,
    user,
    queueEpoch,
    settingUp,
    polling = false,
    pollAgain = false,
    replacing = false,
    centralOutboxRevision = 0;
  const originalApi = api,
    originalConnect = connect;
  let binding = null,
    offlineAutomatic = false,
    probing = false,
    centralHealth = {
      available: true,
      failedAt: 0,
      successes: 0
    };
  const central = SferaNetwork.centralAdapter(async (route, body) => {
    try {
      return await post(route, body);
    } catch (e) {
      if (e.name === 'TimeoutError') throw SferaNetwork.failure('CENTRAL_REQUEST_TIMEOUT', __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440 \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0432\u043E\u0432\u0440\u0435\u043C\u044F. \u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0434\u043B\u044F \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0439 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438."), true);
      // Desktop lab uses loopback HTTP. Android HTTPS TypeError may also mean
      // a TLS trust failure: never turn that ambiguous error into P2P fallback.
      if (window.sfera?.platform !== 'android' && (e instanceof TypeError || e.name === 'TimeoutError')) throw SferaNetwork.failure('NETWORK_UNAVAILABLE', __sferaText("\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0441\u0435\u0440\u0432\u0435\u0440 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D"), true);
      throw e;
    }
  });
  async function native(action, value, onState) {
    const result = await window.sfera.network(action, value, onState);
    if (result?.error && typeof result.error === 'object') throw Object.assign(Error(result.error.message), result.error);
    return result;
  }
  const ready = (async () => {
    if (window.sfera?.network) {
      info = await native('status');
      if (info.accountModes) binding = await native('account', {
        op: 'state'
      }).catch(e => {
        if (e.code === 'UNSUPPORTED') return null;
        throw e;
      });
    }
  })();
  const strict = () => info.enabled && info.mode === 'decentralized';
  function stopCentralConnection() {
    clearTimeout(reconnectTimer);
    const ws = state.ws;
    state.ws = null;
    ws?.close();
  }
  api = async function (route, options) {
    await ready;
    if (binding && (strict() || offlineAutomatic) && window.sferaAccount) {
      if (offlineAutomatic && options?.method && options.method !== 'GET') throw SferaNetwork.failure('MODE_WAIT', __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440\u043D\u043E\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E; \u0436\u0434\u0451\u043C \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0446\u0435\u043D\u0442\u0440\u0430"), true);
      return sferaAccount.offlineApi(route, options);
    }
    if (strict()) throw SferaNetwork.failure('STRICT_MODE', __sferaText("\u0412 \u0440\u0435\u0436\u0438\u043C\u0435 Decentralized \u044D\u0442\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u0444\u0443\u043D\u043A\u0446\u0438\u044F \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430"));
    let result;
    try {
      result = await originalApi(route, route === '/me' && binding && info.mode === 'automatic' && !state.user ? {
        ...options,
        timeoutMs: 2500
      } : options);
    } catch (e) {
      if (!binding || info.mode !== 'automatic' || route !== '/me') throw e;
      if (e.code === 'SERVER_TRUST_FAILED' || [401, 403].includes(e.status)) throw e;
      if (![502, 503, 504].includes(e.status)) {
        try {
          result = await native('account', {
            op: 'probe'
          });
        } catch (nativeError) {
          throwOrRestore(nativeError);
        }
      }
      if (!result) {
        outage();
        offlineAutomatic = true;
        return sferaAccount.offlineApi(route, options);
      }
    }
    if (binding && route === '/me' && result.user?.id !== binding.user.id) throw SferaNetwork.failure('ACCOUNT_MISMATCH', __sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0446\u0435\u043D\u0442\u0440\u0430 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E\u043C"));
    if (binding && state.user && route === '/contacts') await localStore.put(state.user.id + ':contacts', result);
    return result;
  };
  connect = function () {
    if (strict() || offlineAutomatic) {
      stopCentralConnection();
      $('#connection-label').textContent = offlineAutomatic ? __sferaText("Automatic \xB7 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C, \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0446\u0435\u043D\u0442\u0440\u0430") : __sferaText("P2P \xB7 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442");
      return;
    }
    return originalConnect();
  };
  async function setup() {
    if (settingUp) return settingUp;
    settingUp = setupAccount().finally(() => settingUp = null);
    return settingUp;
  }
  async function repairUnsentRows(uid) {
    // Upgrade old queued rows in place from cached chat metadata; preserve IDs.
    for (const row of state.outbox.filter(r => r.user === uid && !r.transport && (!r.kind || r.status === 'failed' && r.errorCode === 'UNSUPPORTED'))) {
      const chat = state.chats.find(c => c.id === row.chat);
      if (chat) {
        row.kind = chat.community ? 'group' : chat.kind;
        row.peer = chat.peer?.id;
        if (chat.community) row.community = true;
        if (chat.kind === 'group') row.members = chat.members.map(m => m.id);
        if (row.status === 'failed' && row.errorCode === 'UNSUPPORTED' && SferaNetwork.eligible(row)) {
          row.status = 'queued';
          row.error = row.errorCode = null;
        }
        await localStore.put(uid + ':outbox:' + row.id, row);
      }
    }
  }
  async function setupAccount() {
    await ready;
    if (!state.user) return;
    const uid = state.user.id;
    if (user === uid && router && queueEpoch === state.authEpoch) {
      await repairUnsentRows(uid);
      return;
    }
    if (info.stage >= 3) {
      await localStore.migrate(uid);
      if (info.enabled) for (const plan of await native('plans')) {
        await localStore.replaceRows(uid, plan);
        await native('applied', {
          user: plan.user,
          id: plan.id
        });
      }
      state.outbox = await localStore.list(uid + ':outbox:');
    }
    if (binding && info.enabled) {
      // Native outgoing history is committed only after recipient ACK. Recover
      // a renderer interrupted between that commit and deleting its Outbox row.
      for (const cid of new Set(state.outbox.filter(r => r.transport === 'p2p').map(r => r.chat))) {
        const acknowledged = new Set((await native('history', cid)).filter(m => m.sender === uid && m.transport === 'p2p' && m.delivery === 'delivered').map(m => m.client_id));
        for (const r of state.outbox.filter(r => r.chat === cid && r.transport === 'p2p' && acknowledged.has(r.id))) await localStore.remove(uid + ':outbox:' + r.id);
        state.outbox = state.outbox.filter(r => r.chat !== cid || r.transport !== 'p2p' || !acknowledged.has(r.id));
      }
    }
    await repairUnsentRows(uid);
    user = uid;
    queueEpoch = state.authEpoch;
    const epoch = queueEpoch;
    router = new SferaNetwork.Router({
      enabled: info.enabled,
      mode: info.mode,
      safeAccount: !!binding,
      centralReady: () => offlineAutomatic && centralHealth.available ? null : centralHealth.available,
      central,
      p2p: info.supported || binding && info.enabled ? {
        send: async (row, emit) => {
          if (info.stage < 4) await emit('accepted', 'p2p');
          return native('send', row, emit);
        }
      } : null
    });
    queue = new SferaNetwork.Outbox({
      store: localStore,
      router,
      user: uid,
      active: () => state.user?.id === uid && state.authEpoch === epoch,
      onChange: async (row, id) => {
        if (row) state.outbox = state.outbox.filter(r => r.id !== row.id).concat(row);else state.outbox = state.outbox.filter(r => r.id !== id);
        if (state.active) renderMessages();
      },
      onResult: async (row, result) => {
        if (result.transport === 'p2p') {
          if (!(info.stage >= 3)) await localStore.put(uid + ':peer:' + row.id, result.message);
        } else if (!result.message.scheduled && !result.message.deleted) {
          const key = uid + ':cache:' + row.chat,
            cached = (await localStore.get(key)) || {
              chat: row.chat,
              messages: [],
              receipts: [],
              hasMore: false
            };
          cached.messages = SferaNetwork.mergeMessages(cached.messages, [result.message]).slice(-200);
          await localStore.put(key, cached);
          centralOutboxRevision++;
        }
        if (row.payload.scheduled) toast(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E"));
        if (state.user?.id === uid && state.authEpoch === epoch && state.active === row.chat && !result.message.scheduled && !result.message.deleted) {
          state.messages = SferaNetwork.mergeMessages(state.messages, [result.message]).slice(-200);
          renderMessages(true);
        }
      }
    });
  }
  async function drain() {
    if (replacing || (state.centralStatus === 'reauth' || state.centralStatus === 'offline' ||
       state.centralStatus === 'checking') && !peerMode()) return;
    await setup();
    if (!queue || replacing) return;
    // HTTP acceptance is independent of realtime WebSocket availability. The
    // durable client_id still deduplicates an uncertain HTTP retry.
    const instance = queue, revision = centralOutboxRevision, epoch = state.authEpoch;
    await instance.drain();
    if (queue === instance && state.authEpoch === epoch && centralOutboxRevision !== revision && !strict()) await refreshChats().catch(() => {});
  }
  async function peerHistory(chat) {
    await setup();
    if (!info.enabled || !state.user) return [];
    const uid = state.user.id,epoch=state.authEpoch;
    let received = [];
    if (info.supported || binding && info.protectedStorage) {
      received = await native('history', chat).catch(() => []);
      if(state.authEpoch!==epoch||state.user?.id!==uid)return [];
      if (!(info.stage >= 3)) for (const m of received) await localStore.put(uid + ':peer:' + m.sender + ':' + m.client_id, m);
    }
    const local = (await localStore.list(uid + ':peer:')).filter(m => m.chat_id === chat);
    if(state.authEpoch!==epoch||state.user?.id!==uid)return [];
    return SferaNetwork.mergeMessages(local,received);
  }
  async function history(chat, centralMessages) {
    const rows=await peerHistory(chat);
    return rows.length?SferaNetwork.mergeMessages(centralMessages,rows):centralMessages;
  }
  let lastPolledHistory=null;
  async function poll() {
    if (polling) {
      pollAgain = true;
      return;
    }
    if (!info.enabled || !state.user) return;
    polling = true;
    try {
      await drain();
      const uid = state.user?.id,
        cid = state.active;
      if (cid) {
        const snapshot=state.messages,generation=state.loading,epoch=state.authEpoch;
        const rows=await peerHistory(cid);
        if (state.user?.id !== uid || state.authEpoch !== epoch || state.active !== cid ||
            state.loading !== generation || state.messages !== snapshot) return;
        const signature=JSON.stringify(rows);
        if(lastPolledHistory?.snapshot===snapshot&&lastPolledHistory.epoch===epoch&&
          lastPolledHistory.cid===cid&&lastPolledHistory.signature===signature)return;
        const messages=rows.length?SferaNetwork.mergeMessages(snapshot,rows):snapshot;
        if(messages!==snapshot&&JSON.stringify(messages)!==JSON.stringify(snapshot)){
          state.messages=messages;
          renderMessages();
        }
        lastPolledHistory={snapshot:state.messages,epoch,cid,signature};
      }
    } finally {
      polling = false;
      if (pollAgain) {
        pollAgain = false;
        setTimeout(() => poll().catch(() => {}), 0);
      }
    }
  }
  async function settings() {
    await ready;
    const C = UIComponents;
    if (state.user?.local) return [C.group(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u044C"), [C.el('p', 'ui-group-hint', __sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0431\u0435\u0437 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u0432 \u0440\u0435\u0436\u0438\u043C\u0435 Decentralized. \u0423\u0437\u043B\u044B \u0438 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \xAB\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u044C\xBB.")), C.button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0443\u044E \u0441\u0435\u0442\u044C"), () => sferaLocal.hub(), 'secondary')])];
    if (window.SferaAndroid && info.available && info.stage >= 4 && !binding) {
      const hint = text => C.el('p', 'ui-group-hint', text),
        config = C.el('textarea', '');
      config.rows = 5;
      config.setAttribute('aria-label', __sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u044F relay"));
      config.placeholder = __sferaText("nodes.json: version 2, testOnly true, \u0434\u0432\u0430 WSS-\u0443\u0437\u043B\u0430 \u0441 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u043C\u0438 \u0441\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u0430\u043C\u0438");
      config.style.width = '100%';
      const toggle = C.el('button', 'button', info.enabled ? __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442") : __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442"));
      toggle.type = 'button';
      toggle.onclick = guard(async () => {
        toggle.disabled = true;
        try {
          const value = info.enabled ? {
            enabled: false
          } : {
            enabled: true,
            config: JSON.parse(config.value)
          };
          await native('enable', value);
          location.reload();
        } finally {
          toggle.disabled = false;
        }
      });
      const update = C.el('button', 'button', __sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u044E \u0443\u0437\u043B\u043E\u0432"));
      update.type = 'button';
      update.onclick = guard(async () => {
        update.disabled = true;
        try {
          await native('enable', {
            enabled: true,
            config: JSON.parse(config.value)
          });
          location.reload();
        } finally {
          update.disabled = false;
        }
      });
      const group = C.group(__sferaText("Android P2P \xB7 \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442"), [hint(__sferaText("\u041B\u0438\u0447\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442, \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0435 \u0433\u0440\u0443\u043F\u043F\u044B \u0438\u0437 3\u20138 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0438 \u0437\u0432\u043E\u043D\u043A\u0438 \u043C\u0435\u0436\u0434\u0443 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u043C\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F\u043C\u0438. \u041F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u043C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438. \u0421 storage: true \u0443\u0437\u043B\u044B \u0445\u0440\u0430\u043D\u044F\u0442 \u0437\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0434\u043E 7 \u0434\u043D\u0435\u0439; \u0434\u0432\u0435 \u043A\u043E\u043F\u0438\u0438 \u043D\u0435 \u043E\u0437\u043D\u0430\u0447\u0430\u044E\u0442 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0443. Android 10+; \u043D\u0438\u043A\u0430\u043A\u0438\u0445 \u043E\u0431\u0435\u0449\u0430\u043D\u0438\u0439 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438 \u0432\u043E \u0441\u043D\u0435. \u041F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 relay \u043D\u0435 \u0438\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u044E\u0442\u0441\u044F. \u0414\u043B\u044F \u0432\u043D\u0435\u0448\u043D\u0438\u0445 \u0443\u0437\u043B\u043E\u0432 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0439 nodes.json; \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442 \u043A\u043B\u044E\u0447\u0438, \u0434\u043E\u0432\u0435\u0440\u0438\u0435, \u043E\u0447\u0435\u0440\u0435\u0434\u044C \u0438 \u0440\u0435\u0436\u0438\u043C.")), config, ...(info.enabled && info.stage >= 6 ? [update] : []), toggle]);
      if (!info.enabled) return [...(window.sferaAccount ? [await sferaAccount.settings()] : []), group];
      var androidGroup = group;
    }
    if (!info.enabled) return window.sferaAccount ? [await sferaAccount.settings()] : [];
    info = await native('status');
    const select = document.createElement('select');
    select.setAttribute('aria-label', __sferaText("\u0420\u0435\u0436\u0438\u043C \u0441\u0435\u0442\u0438"));
    for (const value of SferaNetwork.MODES) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
    select.value = info.mode;
    select.onchange = guard(async () => {
      select.disabled = true;
      try {
        await switchMode(select.value);
      } finally {
        select.disabled = false;
      }
    });
    const hint = text => C.el('p', 'ui-group-hint', text);
    const button = (label, action) => {
      const b = C.el('button', 'button', label);
      b.type = 'button';
      b.onclick = guard(async () => {
        b.disabled = true;
        try {
          await action();
        } finally {
          b.disabled = false;
        }
      });
      return b;
    };
    const groups = [...(window.sferaAccount ? [await sferaAccount.settings()] : []), ...(androidGroup ? [androidGroup] : []), C.group(__sferaText("\u042D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u044C"), [select, hint(__sferaText("Olm E2EE \xB7 \u043B\u0438\u0447\u043D\u044B\u0439 \u0438 \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0442\u0435\u043A\u0441\u0442 (3\u20138 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432). \u041E\u0434\u043D\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043D\u0430 \u0438\u0434\u0435\u043D\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C. \u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0442 24 \u0447\u0430\u0441\u0430; \u0441\u0440\u043E\u043A \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438 30 \u0434\u043D\u0435\u0439. \u041F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044C \u043E\u0444\u043B\u0430\u0439\u043D \u2014 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0432 \u0435\u0434\u0438\u043D\u043E\u043C Outbox. \u0415\u0441\u043B\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0435 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435, \u0442\u0440\u0435\u0431\u0443\u044E\u0442\u0441\u044F \u0434\u0432\u0435 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u044B\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u044B\u0435 \u043A\u043E\u043F\u0438\u0438 \u0434\u043E 7 \u0434\u043D\u0435\u0439. \u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044F. ") + (info.error || ''))])];
    if (info.identity) {
      const identity = hint(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E: ") + info.identity.device + __sferaText("\n\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + info.identity.fingerprint + __sferaText("\n\u0418\u0434\u0435\u043D\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C: ") + info.identity.identity);
      identity.style.overflowWrap = 'anywhere';
      identity.style.whiteSpace = 'pre-wrap';
      groups.push(C.group(__sferaText("\u041C\u043E\u0451 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E"), [identity, hint(__sferaText("\u0418\u0434\u0435\u043D\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D\u0430 \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435. \u042D\u0442\u043E \u043D\u0435 \u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430; \u043A\u043B\u044E\u0447\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u0432 \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u043E\u043C \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u041E\u0421."))]));
      const chat = document.createElement('select');
      chat.setAttribute('aria-label', __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442 \u0434\u043B\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F"));
      for (const c of state.chats.filter(c => c.kind === 'direct' && c.peer?.id)) {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.title || c.name || c.peer.name || c.peer.username;
        chat.append(o);
      }
      const context = () => {
        const c = state.chats.find(c => c.id === chat.value);
        if (!c?.peer?.id) throw Error('Сначала откройте личный чат с локальным тестовым контактом');
        return {
          chat: c.id,
          peer: c.peer.id
        };
      };
      const card = document.createElement('textarea');
      card.setAttribute('aria-label', __sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F"));
      card.placeholder = __sferaText("\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0441\u0432\u043E\u0451 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430");
      card.rows = 6;
      card.style.width = '100%';
      card.style.overflowWrap = 'anywhere';
      const print = document.createElement('input');
      print.setAttribute('aria-label', __sferaText("\u0421\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430"));
      print.placeholder = __sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A, \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u0432\u043D\u0435 \u044D\u0442\u043E\u0433\u043E \u0447\u0430\u0442\u0430");
      print.autocomplete = 'off';
      print.style.width = '100%';
      const feedback = hint(__sferaText("\u041E\u0431\u043C\u0435\u043D\u044F\u0439\u0442\u0435\u0441\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430\u043C\u0438 \u0432 \u043E\u0431\u0435 \u0441\u0442\u043E\u0440\u043E\u043D\u044B. \u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043B\u0438\u0447\u043D\u043E \u0438\u043B\u0438 \u043F\u043E \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u043C\u0443 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u043C\u0443 \u043A\u0430\u043D\u0430\u043B\u0443. \u0418\u043C\u044F \u0432 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u0441\u0430\u043C\u043E \u043F\u043E \u0441\u0435\u0431\u0435 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0434\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442."));
      feedback.setAttribute('role', 'status');
      feedback.style.overflowWrap = 'anywhere';
      const create = button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), async () => {
        card.value = JSON.stringify(await native('invitation', context()));
        print.value = '';
        feedback.textContent = __sferaText("\u042D\u0442\u043E \u0432\u0430\u0448\u0430 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0434\u043B\u044F \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430. \u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u0435\u0451 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0443; \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0445 \u043A\u043B\u044E\u0447\u0435\u0439 \u0437\u0434\u0435\u0441\u044C \u043D\u0435\u0442.");
      });
      const inspect = button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443"), async () => {
        try {
          const p = await native('inspect', {
            card: card.value,
            context: context()
          });
          feedback.textContent = p.name + __sferaText(" \xB7 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A ") + p.fingerprint + __sferaText(". \u0421\u0440\u0430\u0432\u043D\u0438\u0442\u0435 \u0435\u0433\u043E \u0441 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043A\u043E\u043C \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0430.");
        } catch (e) {
          feedback.textContent = __sferaError(e.message);
          await refresh();
          throw e;
        }
      });
      const accept = button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A"), async () => {
        await native('accept', {
          card: card.value,
          context: context(),
          fingerprint: print.value
        });
        feedback.textContent = __sferaText("\u0414\u043E\u0432\u0435\u0440\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E. \u0421\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A \u0442\u0430\u043A\u0436\u0435 \u0434\u043E\u043B\u0436\u0435\u043D \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0432\u0430\u0448\u0443 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443.");
        await refresh();
      });
      const restore = button(__sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043A\u043B\u044E\u0447"), async () => {
        await native('restore', {
          card: card.value,
          context: context(),
          fingerprint: print.value
        });
        feedback.textContent = __sferaText("\u041F\u0440\u0435\u0436\u043D\u0438\u0439 \u043A\u043B\u044E\u0447 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E \u0441\u0432\u0435\u0440\u0435\u043D. \u0418\u0441\u0445\u043E\u0434\u043D\u044B\u0435 \u0441\u0435\u0441\u0441\u0438\u0438 \u0438 \u043E\u0447\u0435\u0440\u0435\u0434\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B.");
        await refresh();
      });
      const decision = document.createElement('select');
      decision.setAttribute('aria-label', __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0441\u0442\u0430\u0440\u043E\u043C\u0443 \u043A\u043B\u044E\u0447\u0443"));
      for (const [value, label] of [['', __sferaText("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0443\u0434\u044C\u0431\u0443 \u043E\u0436\u0438\u0434\u0430\u044E\u0449\u0438\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439")], ['cancel', __sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443 \u0441\u0442\u0430\u0440\u043E\u043C\u0443 \u043A\u043B\u044E\u0447\u0443")], ['resend', __sferaText("\u042F\u0432\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u043D\u043E\u0432\u043E \u0441 \u043D\u043E\u0432\u044B\u043C\u0438 ID")]]) {
        const o = document.createElement('option');
        o.value = value;
        o.textContent = label;
        decision.append(o);
      }
      const replace = button(__sferaText("\u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043A\u043B\u044E\u0447"), async () => {
        if (!decision.value) throw Error('Выберите отмену или повторную отправку');
        replacing = true;
        try {
          await queue?.running;
          const uid = state.user.id,
            peer = context().peer,
            rows = (await localStore.list(uid + ':outbox:')).filter(r => r.peer === peer && r.kind === 'direct' && r.transport !== 'central');
          const plan = await native('replace', {
            user: peer,
            fingerprint: print.value,
            decision: decision.value,
            rows
          });
          await localStore.replaceRows(uid, plan);
          await native('applied', {
            user: plan.user,
            id: plan.id
          });
          state.outbox = await localStore.list(uid + ':outbox:');
          feedback.textContent = __sferaText("\u042F\u0432\u043D\u043E\u0435 \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E. \u042D\u0442\u043E \u0437\u0430\u043C\u0435\u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430, \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u0442\u043E\u0440\u043E\u0433\u043E. \u0420\u0430\u043D\u0435\u0435 \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u0431\u0435\u0437 ACK \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043F\u0440\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0439 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0435 \u043C\u043E\u0433\u0443\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C\u0441\u044F.");
          await refresh();
        } finally {
          replacing = false;
        }
      });
      const sign = button(__sferaText("\u0421\u0442\u0430\u0440\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E: \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u0442\u044C \u043D\u043E\u0432\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443"), async () => {
        card.value = JSON.stringify(await native('sign-transition', {
          card: card.value,
          context: context()
        }));
        feedback.textContent = __sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u044C \u0441\u0442\u0430\u0440\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430. \u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0443; \u043E\u043D \u0432\u0441\u0451 \u0440\u0430\u0432\u043D\u043E \u0434\u043E\u043B\u0436\u0435\u043D \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C \u043D\u043E\u0432\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A.");
      });
      groups.push(C.group(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F"), [chat, card, create, inspect, feedback, print, accept, ...(info.restoreOriginalKey ? [restore] : []), ...(info.keyReplacement === false ? [hint(__sferaText("\u041F\u0440\u0438 \u0441\u043C\u0435\u043D\u0435 \u043A\u043B\u044E\u0447\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0431\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442\u0441\u044F. \u0417\u0430\u043C\u0435\u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043D\u0430 Android \u2014 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u044D\u0442\u0430\u043F."))] : [decision, replace, sign])]));
    }
    const peers = C.el('div', ''),
      nodes = C.el('div', ''),
      networkError = hint('');
    networkError.setAttribute('role', 'status');
    async function refresh() {
      info = await native('status');
      peers.replaceChildren(...(info.peers?.length ? info.peers.map(p => hint((p.name || p.user) + ' — ' + (p.blocked ? __sferaText("\u041A\u041B\u042E\u0427 \u0418\u0417\u041C\u0415\u041D\u0418\u041B\u0421\u042F \xB7 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u0430\n\u0421\u0442\u0430\u0440\u044B\u0439: ") + p.fingerprint + __sferaText("\n\u041D\u043E\u0432\u044B\u0439: ") + (p.candidateFingerprint || __sferaText("\u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438")) + '\n' + (p.transitionVerified ? __sferaText("\u0421\u043C\u0435\u043D\u0430 \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u0430 \u0441\u0442\u0430\u0440\u044B\u043C \u043A\u043B\u044E\u0447\u043E\u043C.") : __sferaText("\u0421\u0442\u0430\u0440\u044B\u0439 \u043A\u043B\u044E\u0447 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u0441\u043C\u0435\u043D\u0443.")) + __sferaText(" \u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E.") : __sferaText("\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D")))) : [hint(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0445 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442."))]));
      nodes.replaceChildren(...(info.nodes?.length ? info.nodes.map(n => hint(n.url + ' — ' + (n.available ? __sferaText("\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \xB7 ") + n.latency + __sferaText(" \u043C\u0441") : n.error || __sferaText("\u043D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438")) + __sferaText(" \xB7 \u044D\u0442\u0430\u043F: ") + (n.phase || 'WSS') + __sferaText(" \xB7 \u043E\u0448\u0438\u0431\u043E\u043A: ") + n.errors)) : [hint(info.error || __sferaText("\u0423\u0437\u043B\u044B \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u044B"))]));
      networkError.textContent = info.lastError ? __sferaText("\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0439 \u0437\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043A\u043E\u043D\u0432\u0435\u0440\u0442 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D; \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0434\u043E\u0432\u0435\u0440\u0438\u0435 \u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0443.") : '';
    }
    await refresh();
    groups.push(C.group(__sferaText("\u0414\u043E\u0432\u0435\u0440\u0438\u0435 \u0438 \u0443\u0437\u043B\u044B"), [peers, nodes, networkError, button(__sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435"), refresh)]));
    if (info.stage >= 7 && window.sferaNetworkFeatures) groups.push(...(await sferaNetworkFeatures.settings()));
    return groups;
  }
  const fileEnqueues = new Map();
  function enqueueFile(value, cid, id = crypto.randomUUID()) {
    if (fileEnqueues.has(id)) return fileEnqueues.get(id);
    const task = enqueueFileOnce(value, cid, id).finally(() => fileEnqueues.delete(id));
    fileEnqueues.set(id, task);
    return task;
  }
  async function enqueueFileOnce(value, cid, id) {
    await setup();
    const uid = state.user?.id,
      chat = state.chats.find(c => c.id === cid);
    if (!peerMode() || !uid || !chat || !value.text?.startsWith('@sfera-attachment-v1:')) throw Error('Выберите локальный чат');
    if (await localStore.get(uid + ':outbox:' + id)) return id;
    const delivered = await native('history', cid);
    if (delivered.some(m => m.client_id === id && m.sender === uid)) return id;
    const row = {
      id,
      user: uid,
      chat: cid,
      kind: chat.community ? 'group' : chat.kind,
      ...(chat.community ? {
        community: true
      } : {}),
      peer: chat.peer?.id,
      ...(chat.kind === 'group' ? {
        members: chat.members.map(m => m.id)
      } : {}),
      created: Date.now(),
      payload: {
        text: value.text,
        client_id: id
      },
      attachment: null,
      transport: 'p2p',
      status: 'queued',
      error: null
    };
    await localStore.put(uid + ':outbox:' + id, row);
    if (state.user?.id !== uid) return;
    state.outbox.push(row);
    if (state.active === cid) renderMessages(true);
    void drain();
    return id;
  }
  const storage = {
    protects: key => !!info.protectedStorage &&
      (typeof info.storageOwner !== 'string' || key.startsWith(info.storageOwner + ':')) &&
      /^[^:]+:(outbox:|peer:|cache:|community-create:(group|channel)$|drafts$|synced-drafts$|chats$|profile$|contacts$|cursor$)/.test(key),
    seal: (key, value) => native('seal', {
      key,
      value
    }),
    open: (key, ref) => native('open', {
      key,
      ref
    }),
    reconcile: refs => native('reconcile', {
      refs
    })
  };
  async function refreshStatus() {
    info = await native('status');
    binding = info.accountModes ? await native('account', {
      op: 'state'
    }).catch(e => {
      if (e.code === 'UNSUPPORTED') return null;
      throw e;
    }) : null;
    user = null;
    router = null;
    queue = null;
    queueEpoch = null;
  }
  let switching = false;
  async function switchMode(mode) {
    if (switching || mode === info.mode) return;
    switching = true;
    const epoch = state.authEpoch;
    try {
      if (state.call) throw Error('Завершите звонок перед сменой режима');
      // Retire the old queue before native policy changes. Its in-flight result
      // may arrive during reload, but must not rewrite the new mode's durable rows.
      state.authEpoch++;
      stopCentralConnection();
      window.sferaAccount?.abortCentral();
      clearInterval(backgroundTimer);
      info = await native('mode', mode);
      location.reload();
    } catch (e) {
      state.authEpoch = epoch;
      throw e;
    } finally {
      switching = false;
    }
  }
  const peerMode = () => strict() || !!binding && info.mode === 'automatic';
  function outage() {
    centralHealth.successes = 0;
    const now = Date.now();
    if (!centralHealth.failedAt) centralHealth.failedAt = now;else if (now - centralHealth.failedAt >= 2000) centralHealth.available = false;
  }
  function throwOrRestore(e) {
    if (e.code !== 'CENTRAL_UNAVAILABLE') {
      if (e.code === 'CENTRAL_AUTH_DENIED') e.status = 401;
      throw e;
    }
    outage();
    offlineAutomatic = true;
  }
  async function probe() {
    if (probing || !binding || info.mode !== 'automatic' || !state.user) return;
    const epoch = state.authEpoch,
      uid = state.user.id,
      currentProbe = () => state.user?.id === uid && state.authEpoch === epoch;
    probing = true;
    try {
      await native('account', {
        op: 'probe'
      });
      if (!currentProbe()) return;
      centralHealth.successes++;
      centralHealth.failedAt = 0;
      if (centralHealth.successes >= 2) {
        centralHealth.available = true;
        if (offlineAutomatic) {
          offlineAutomatic = false;
          connect();
          void refreshChats().catch(() => {});
        }
        void drain().catch(() => {});
      }
    } catch (e) {
      if (!currentProbe()) return;
      centralHealth.successes = 0;
      if (e.code === 'CENTRAL_UNAVAILABLE') {
        outage();
      } else {
        centralHealth.failedAt = 0;
        if (['CENTRAL_AUTH_DENIED', 'ACCOUNT_MISMATCH', 'SECURE_STORAGE_LOCKED'].includes(e.code)) {
          offlineAutomatic = false;
          if (e.code === 'CENTRAL_AUTH_DENIED' || e.code === 'ACCOUNT_MISMATCH') requireSessionAuthentication();
          else setCentralStatus('offline');
        }
      }
    } finally {
      probing = false;
    }
  }
  setInterval(() => probe().catch(() => {}), 2500);
  window.sferaNetwork = {
    ready,
    strict,
    peerMode,
    setup,
    get mode() {
      return info.mode;
    },
    get offlineAutomatic() {
      return offlineAutomatic;
    },
    drain,
    history,
    settings,
    enqueueFile,
    rpc: native,
    refreshStatus,
    switchMode,
    get accountBinding() {
      return binding;
    },
    get centralHealth() {
      return {
        ...centralHealth
      };
    },
    get available() {
      return !!info.available;
    },
    get stage() {
      return info.stage || 0;
    },
    get enabled() {
      return info.enabled;
    },
    get storage() {
      if (info.stage < 3 || !info.protectedStorage) return null;
      // The Android P2P store has one owner. Central accounts can use their
      // own IndexedDB namespace without obtaining access to that store.
      if (typeof info.storageOwner === 'string' &&
          (!info.storageOwner || (state.user && state.user.id !== info.storageOwner))) return null;
      return storage;
    }
  };
  window.addEventListener('online', () => {
    if (info.enabled) native('resume').catch(() => {});
  });
  window.sferaNetworkEvents?.subscribe(() => poll().catch(() => {}));
  window.addEventListener('sfera-network-change', () => poll().catch(() => {}));
  setInterval(() => poll().catch(() => {}), 3000);
})();
