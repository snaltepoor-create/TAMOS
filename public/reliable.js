// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

let syncing,
  backgroundTimer,
  credentialUserId = null;
const reconnectSnapshotMs = 12000;
const connectedSnapshotMs = 60000;
const accountKey = name => `${state.user.id}:${name}`;
async function storeCredentials(token, userId) {
  credentialUserId = userId;
  localStorage.removeItem('sfera.token');
  if (window.sfera?.credentials) {
    const result = await window.sfera.credentials('save', {
      token,
      userId,
      name: state.user?.name,
      username: state.user?.username
    });
    if (!result.persisted) toast(__sferaText("\u0417\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u043E\u0435 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u041E\u0421 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E: \u0432\u0445\u043E\u0434 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u044F \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F"));
  }
}
async function restoreCredentials() {
  // Upgrade an existing v1 session once; remove its plaintext storage immediately.
  const legacy = localStorage.getItem('sfera.token');
  localStorage.removeItem('sfera.token');
  if (legacy) {
    state.token = legacy;
    return;
  }
  if (window.sfera?.credentials) {
    const value = await window.sfera.credentials('load');
    state.token = value?.token || null;
    credentialUserId = value?.userId || null;
  }
}
async function forgetCredentials(uid) {
  const musicCleanup = window.sferaMusic?.forget(uid);
  clearInterval(backgroundTimer);
  credentialUserId = null;
  if (window.sfera?.credentials) await window.sfera.credentials('clear');
  await musicCleanup;
  if (uid) await localStore.clear(uid + ':');
}
// Deferred scripts execute at readyState=interactive, before DOMContentLoaded.
// Keep one completed readiness promise so repeat boot calls do not wait for an event that already fired.
const uiModulesReady = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {
  once: true
}));
const startup = window.sferaStartup = {
  restoring() {
    const screen = $('#session-startup');
    screen.hidden = false;
    screen.dataset.state = 'restoring';
    $('#startup-status').textContent = __sferaText('Восстановление входа…');
    $('#startup-error').textContent = '';
    $('#startup-retry').hidden = true;
    $('#auth').hidden = true;
    $('#app').hidden = true;
  },
  ready() { $('#session-startup').hidden = true; },
  signedOut() {
    this.ready();
    $('#app').hidden = true;
    $('#auth').hidden = false;
  },
  failed(error) {
    const screen = $('#session-startup');
    screen.hidden = false;
    screen.dataset.state = 'error';
    $('#auth').hidden = true;
    $('#startup-status').textContent = __sferaText('Не удалось восстановить вход');
    $('#startup-error').textContent = __sferaError(error.message || __sferaText('Проверьте подключение и повторите попытку.'));
    $('#startup-retry').hidden = false;
  }
};
$('#startup-retry').onclick = () => { $('#startup-retry').disabled = true; location.reload(); };
const reauthLabel = __sferaText('Войти для синхронизации');
const reauthButton = UIComponents.button(reauthLabel, () => window.sferaUI.switchAccount(null), 'secondary');
const startupReauth = UIComponents.button(reauthLabel, () => window.sferaUI.switchAccount(null), 'secondary');
reauthButton.hidden = startupReauth.hidden = true;
$('#connection-label').parentElement.append(reauthButton);
$('#startup-retry').after(startupReauth);

function setCentralStatus(status) {
  const verified = status === 'online' && state.centralStatus !== 'online';
  state.centralStatus = status;
  reauthButton.hidden = status !== 'reauth';
  if (status === 'online') {
    if (verified) window.dispatchEvent(new Event('tamos-session-verified'));
    return;
  }
  $('#connection-label').textContent = status === 'reauth' ? __sferaText('Требуется подтверждение входа')
    : status === 'offline' ? __sferaText('Нет сети · доступна сохранённая история')
    : __sferaText('Подключение…');
  $('#connection-dot').style.background = '#e6a76d';
  $('#connection-label').parentElement.classList.toggle('connection-needed', status === 'reauth' || status === 'offline');
}

function requireSessionAuthentication() {
  setCentralStatus('reauth');
  clearTimeout(reconnectTimer);
  const ws = state.ws;
  state.ws = state.realtimeSocket = null;
  ws?.close();
}

let booting = null;
function boot() {
  if (booting) return booting;
  if (state.user && !$('#app').hidden) { startup.ready(); return Promise.resolve(); }
  startup.restoring();
  booting = (async () => {
    try {
      await uiModulesReady;
      await window.sferaNetwork?.ready;
      if (await window.sferaLocal?.restore()) { startup.ready(); return; }
      if (!state.token) await restoreCredentials();
      if (!state.token) {
        startup.signedOut();
        void window.TamosVpnSettings?.unavailable(true);
        return;
      }
      await start({ restore: true });
      startup.ready();
    } catch (e) {
      // A stale request belongs to the previous account, never to this login.
      if (e.code === 'SESSION_CHANGED') return;
      if (state.user && !$('#app').hidden) {
        startup.ready();
        toast(e.message);
      } else {
        startup.failed(e);
        startupReauth.hidden = e.status !== 401;
      }
    }
  })().finally(() => { booting = null; });
  return booting;
}
window.addEventListener('offline', () => {
  if (state.user && state.token && state.centralStatus !== 'reauth' && !window.sferaNetwork?.strict()) {
    setCentralStatus('offline');
  }
});
window.addEventListener('online', () => {
  if (!$('#session-startup').hidden && $('#session-startup').dataset.state === 'error') void boot();
  else if(state.token&&state.user&&!window.sferaNetwork?.strict()&&!window.sferaNetwork?.offlineAutomatic){
    if (state.centralStatus !== 'online') void verifyCentralSession();
    else {
      void syncChanges({snapshot:true,history:true}).catch(()=>{});
      void window.sferaCache?.resumePending();
    }
  }
});
let sessionProbe;
async function verifyCentralSession() {
  const uid = state.user?.id, epoch = state.authEpoch;
  if (!uid || !state.token || window.sferaNetwork?.strict() || state.centralStatus === 'reauth') return false;
  if (sessionProbe?.epoch === epoch) return sessionProbe.promise;
  const same = () => state.authEpoch === epoch && state.user?.id === uid;
  if (!navigator.onLine || window.TamosVpnRead?.blocked()) {
    setCentralStatus('offline');
    return false;
  }
  const job = { epoch };
  job.promise = (async () => {
    try {
      const me = await api('/me', {timeoutMs:6000});
      if (!same()) return false;
      if (me.user?.id !== uid) throw Object.assign(Error('Аккаунт изменился'), {code:'ACCOUNT_MISMATCH'});
      if (window.sferaNetwork?.offlineAutomatic) return false;
      await localStore.put(uid + ':profile', me.user);
      if (!same()) return false;
      state.user = me.user;
      state.iceServers = me.iceServers || [];
      setCentralStatus('online');
      connect();
      void Promise.allSettled([syncChanges({snapshot:true,history:true}), window.sferaUI?.refreshAccount(true),
        drainOutbox(), window.sferaCache?.resumePending()]);
      return true;
    } catch (error) {
      if (!same() || error.code === 'SESSION_CHANGED') return false;
      if (error.status === 401 || error.code === 'ACCOUNT_MISMATCH') {
        requireSessionAuthentication();
      } else setCentralStatus('offline');
      return false;
    }
  })().finally(() => { if (sessionProbe === job) sessionProbe = null; });
  sessionProbe = job;
  return job.promise;
}

async function start({ restore = false } = {}) {
  const local = restore && credentialUserId && !window.sferaNetwork?.strict()
    ? await localStore.get(credentialUserId + ':profile') : null;
  const cached = !!local && local.id === credentialUserId;
  const me = cached ? {user:local,iceServers:[]} : await api('/me');
  if (credentialUserId && me.user?.id !== credentialUserId) {
    throw Object.assign(Error('Аккаунт изменился'), {status:401,code:'ACCOUNT_MISMATCH'});
  }
  state.user = me.user;
  state.iceServers = me.iceServers || [];
  state.authEpoch = (state.authEpoch || 0) + 1;
  const uid = me.user.id, epoch = state.authEpoch;
  const [outbox, [chats, cursor]] = await Promise.all([
    localStore.list(uid + ':outbox:'),
    localStore.getMany([uid + ':chats', uid + ':cursor']),
    cached ? undefined : localStore.put(uid + ':profile', me.user),
    cached ? undefined : storeCredentials(state.token, uid)
  ]);
  if (state.authEpoch !== epoch) return;
  state.outbox = outbox;
  state.chats = chats || [];
  state.syncCursor = cursor || 0;
  $('#auth').hidden = true;
  $('#app').hidden = false;
  $('#my-avatar').textContent = initials(me.user.name);
  await window.sferaUI?.loadAccount({localOnly:true});
  if (state.authEpoch !== epoch) return;
  renderChats();
  startup.ready();
  setCentralStatus(cached ? 'checking' : 'online');
  let lastSnapshot = Date.now(), lastProbe = Date.now();
  let syncingInBackground = false;
  if (cached) void verifyCentralSession();
  else {
    void window.sferaUI?.refreshAccount(true);
    connect();
    await refreshChats().catch(e => {
      if (e.status === 401) void verifyCentralSession();
      else if (!e.status || e.status >= 500) setCentralStatus('offline');
    });
  }
  clearInterval(backgroundTimer);
  backgroundTimer = setInterval(guard(async () => {
    if (state.authEpoch !== epoch || !state.user) return;
    if (state.centralStatus === 'reauth') return;
    if (state.centralStatus !== 'online' && !window.sferaNetwork?.peerMode()) {
      if (Date.now() - lastProbe >= reconnectSnapshotMs) {
        lastProbe = Date.now();
        await verifyCentralSession();
      }
      return;
    }
    const jobs = [];
    const connected = state.realtimeSocket && state.realtimeSocket === state.ws && state.ws.readyState === WebSocket.OPEN;
    const snapshotDue = Date.now() - lastSnapshot >= (connected ? connectedSnapshotMs : reconnectSnapshotMs);
    if (!syncingInBackground && (!connected || snapshotDue) && !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic) {
      syncingInBackground = true;
      jobs.push(syncChanges({snapshot:snapshotDue}).then(() => {
        if (state.authEpoch !== epoch || window.sferaNetwork?.strict() || window.sferaNetwork?.offlineAutomatic) return;
        if (snapshotDue) {
          lastSnapshot = Date.now();
          void window.sferaUI?.refreshAccount(true);
        }
        if (state.ws?.readyState !== WebSocket.OPEN) $('#connection-label').textContent = __sferaText("\u041D\u0430 \u0441\u0432\u044F\u0437\u0438 \xB7 HTTP");
      }).catch(e => {
        if (state.authEpoch !== epoch) return;
        if (e.status === 401) void verifyCentralSession();
        else if (!e.status || e.status >= 500) setCentralStatus('offline');
      }).finally(() => { syncingInBackground = false; }));
    }
    if (state.outbox.some(r => !['failed', 'expired'].includes(r.status))) jobs.push(drainOutbox());
    await Promise.all(jobs);
  }), 4000);
}
async function syncChanges({snapshot = false, history = false} = {}) {
  if (!state.user) return;
  const uid = state.user.id, epoch = state.authEpoch;
  if (syncing?.epoch === epoch) {
    if (!snapshot && !history) return syncing.promise;
    await syncing.promise;
    if (state.authEpoch !== epoch) return;
    return syncChanges({snapshot, history});
  }
  const job = {epoch, promise: syncAccount(uid, epoch, snapshot, history)};
  syncing = job;
  try {
    await job.promise;
  } finally {
    if (syncing === job) syncing = null;
  }
}
async function syncAccount(uid, epoch, snapshot, history) {
  const sameAccount = () => state.authEpoch === epoch && state.user?.id === uid;
  const originalCursor = state.syncCursor || 0;
  let cursor = originalCursor;
  let activeChanged = false;
  let changed = false;
  for (let pages = 0; pages < 20; pages++) {
    const data = await api('/sync?after=' + cursor);
    if (!sameAccount()) return;
    const chats = new Set(data.changes.map(c => c.chat_id));
    changed ||= data.reset || chats.size > 0;
    // Include topic snapshots. Keep stale snapshots available for offline reading.
    activeChanged ||= data.reset || chats.has(state.active);
    cursor = data.cursor;
    if (!data.hasMore) break;
  }
  if (!sameAccount()) return;
  if (changed || snapshot) await refreshChats();
  if (!sameAccount()) return;
  if ((activeChanged || history) && state.active) await loadMessages();
  if (sameAccount() && cursor !== originalCursor) {
    await localStore.put(uid + ':cursor', cursor);
    if (sameAccount()) state.syncCursor = cursor;
  }
}
let chatSnapshotEpoch, chatSnapshotTail = Promise.resolve();
async function refreshChats(affected) {
  const uid = state.user?.id, epoch = state.authEpoch;
  if (!uid) return;
  if (chatSnapshotEpoch !== epoch) { chatSnapshotEpoch = epoch; chatSnapshotTail = Promise.resolve(); }
  const request = chatSnapshotTail.then(() => {
    if (state.authEpoch === epoch && state.user?.id === uid) return loadChatSnapshot(uid,epoch,affected);
  });
  chatSnapshotTail = request.catch(() => {});
  return request;
}
async function loadChatSnapshot(uid, epoch, affected) {
  const partial = affected?.size > 0 && affected.size <= 4;
  let chats;
  if (partial) {
    const changes = await Promise.all([...affected].map(async id => {
      try { return [id, await api('/chats/' + id)]; }
      catch (error) {
        if ([403,404,410].includes(error.status)) return [id,null];
        throw error;
      }
    }));
    const merged = new Map(state.chats.map(c => [c.id,c]));
    for (const [id, chat] of changes) if (chat) merged.set(id,chat); else merged.delete(id);
    chats = [...merged.values()].sort((a,b) => b.pinned-a.pinned || (b.latest?.created||b.created)-(a.latest?.created||a.created));
  } else chats = await api('/chats');
  if (state.user?.id !== uid || state.authEpoch !== epoch) return;
  const previous = state.chats;
  state.chats = chats;
  await localStore.put(uid + ':chats', chats);
  const chatIds = new Set(chats.map(c => c.id));
  for (const c of previous) if (!chatIds.has(c.id)) {
    const key = uid + ':cache:' + c.id;
    await localStore.remove(key);
    await localStore.clear(key + ':');
    if (state.authEpoch !== epoch) return;
    if (c.id === state.active) {
      state.active = null;
      state.messages = [];
      $('#message-list').replaceChildren();
      $('#active-conversation').hidden = true;
      $('#empty-conversation').hidden = false;
    }
  }
  if (state.authEpoch !== epoch) return;
  renderChats();
  renderHeader();
}
async function queueMessage(extra = {}) {
  const cid = state.active;
  if (!cid) return;
  const text = extra.poll ? '' : $('#message-input').value.trim();
  if (!text && !state.attachment && !extra.poll) return;
  if (state.edit && !extra.poll) {
    await api('/messages/' + state.edit.id, {
      method: 'PATCH',
      body: {
        text
      }
    });
    clearComposer(cid);
    await loadMessages();
    return;
  }
  if (!state.user) throw Error('Сначала войдите в аккаунт');
  const uid = state.user.id;
  const clientId = crypto.randomUUID();
  const payload = {
    text,
    client_id: clientId
  };
  if (state.attachment && !extra.poll) payload.attachment = state.attachment.id;
  if (state.reply) payload.reply = state.reply.id;
  Object.assign(payload, extra);const topic=window.tamosGroups?.topicFor(cid);if(topic)payload.topic_id=topic;
  const row = {
    id: clientId,
    chat: cid,
    user: uid,
    kind: current()?.community ? 'group' : current()?.kind,
    ...(current()?.community ? {
      community: true
    } : {}),
    peer: current()?.peer?.id,
    ...(current()?.kind === 'group' ? {
      members: current().members.map(m => m.id)
    } : {}),
    payload,
    created: Date.now(),
    status: 'queued',
    attachment: extra.poll ? null : state.attachment,
    error: null
  };
  await localStore.put(uid + ':outbox:' + clientId, row);
  if (state.user?.id !== uid) return;
  state.outbox.push(row);
  if (!extra.poll) clearComposer(cid);
  renderMessages(true);
  await drainOutbox();
}
window.sferaSendTo = async function (cid, payload) {
  const topic=window.tamosGroups?.topicFor(cid);if(topic&&payload.topic_id===undefined)payload={...payload,topic_id:topic};
  const chat = state.chats.find(c => c.id === cid),
    user = state.user?.id;
  if (!chat || !user) throw Error('Чат недоступен');
  const id = payload.client_id || crypto.randomUUID();
  if (state.outbox.some(r => r.id === id)) return id;
  const row = {
    id,
    chat: cid,
    user,
    kind: chat.community ? 'group' : chat.kind,
    ...(chat.community ? {
      community: true
    } : {}),
    peer: chat.peer?.id,
    ...(chat.kind === 'group' ? {
      members: chat.members.map(m => m.id)
    } : {}),
    payload: {
      ...payload,
      client_id: id
    },
    created: Date.now(),
    status: 'queued',
    attachment: null,
    error: null
  };
  await localStore.put(user + ':outbox:' + id, row);
  if (state.user?.id !== user) throw Error('Аккаунт изменился');
  state.outbox.push(row);
  renderMessages();
  void drainOutbox();
  return id;
};
function clearComposer(cid) {
  $('#message-input').value = '';
  $('#message-input').style.height = 'auto';
  sessionStorage.removeItem('draft:' + cid);
  window.sferaUI?.saveDraft(cid, '');
  state.attachment = null;
  $('#attachment-bar').hidden = true;
  clearReply();
}
async function drainOutbox() {
  if ((state.centralStatus && state.centralStatus !== 'online') && !window.sferaNetwork?.peerMode()) return;
  return window.sferaNetwork.drain();
}
function drawOutbox() {
  const list = $('#message-list');
  for (const row of state.outbox.filter(r => r.chat === state.active)) {
    if (state.messages.some(m => m.client_id === row.id)) continue;
    const article = document.createElement('article');
    article.className = 'message-row own queued-message';
    article.dataset.outbox = row.id;
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    const content = document.createElement('div');
    content.className = 'message-text';
    content.textContent = window.sferaNetworkFiles?.summary(row.payload.text) || row.payload.text || row.payload.poll?.question || row.attachment?.name || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435");
    bubble.append(content);
    const status = document.createElement('div');
    status.className = 'message-meta outbox-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.classList.toggle('is-working',['sending','storing'].includes(row.status));
    status.textContent = row.status !== 'expired' && row.status === 'queued' && row.errorCode?.startsWith('STORAGE_') ? __sferaText("\u26A0 \u041E\u0448\u0438\u0431\u043A\u0430 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \xB7 \u0436\u0434\u0451\u043C \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044F") : row.status === 'expired' ? __sferaText("\u0421\u0440\u043E\u043A \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u0438\u0441\u0442\u0451\u043A \xB7 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0430") : row.recipients ? SferaNetwork.groupDeliveryLabel(row.recipients) : row.status === 'stored' ? __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u043D\u0430 2 \u0443\u0437\u043B\u0430\u0445 \xB7 \u0436\u0434\u0451\u043C \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044F") : row.status === 'stored-1' ? __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u043D\u0430 1 \u0438\u0437 2 \u0443\u0437\u043B\u043E\u0432 \xB7 \u043D\u0443\u0436\u043D\u0430 \u0432\u0442\u043E\u0440\u0430\u044F \u043A\u043E\u043F\u0438\u044F") : row.status === 'storing' ? __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u043C \u0437\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043A\u043E\u043F\u0438\u0438\u2026") : row.status === 'failed' ? __sferaText("\u26A0 \u041D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E") : row.status === 'sending' ? __sferaText("\u25CC \u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430\u2026") : row.status === 'relay-sent' ? __sferaText("\u25CC \u041F\u0435\u0440\u0435\u0434\u0430\u043D\u043E \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044E relay \xB7 \u0436\u0434\u0451\u043C ACK") : row.status === 'accepted' ? row.transport === 'p2p' ? __sferaText("\u25CC \u0417\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043E \xB7 \u0436\u0434\u0451\u043C ACK") : __sferaText("\u2713 \u041F\u0440\u0438\u043D\u044F\u0442\u043E \u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043E\u043C") : __sferaText("\u25F7 \u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438");
    bubble.append(status);
    if (row.recipients) {
      const details = document.createElement('div');
      details.className = 'message-meta';
      details.textContent = row.recipients.map(r => (current()?.members.find(m => m.id === r.user)?.name || r.user) + ': ' + (r.state === 'delivered' ? __sferaText("\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E") : r.state === 'expired' ? __sferaText("\u0441\u0440\u043E\u043A \u0438\u0441\u0442\u0451\u043A") : r.state === 'failed' ? __sferaText("\u043E\u0448\u0438\u0431\u043A\u0430") : r.copies >= 2 ? __sferaText("2 \u043A\u043E\u043F\u0438\u0438 \xB7 \u0436\u0434\u0451\u043C ACK") : r.copies === 1 ? __sferaText("1 \u043A\u043E\u043F\u0438\u044F") : __sferaText("\u0436\u0434\u0451\u043C \u0441\u0435\u0442\u044C"))).join(' · ');
      bubble.append(details);
    }
    if (row.error) {
      const error = document.createElement('div');
      error.className = 'outbox-error';
      error.textContent = __sferaError(row.error);
      bubble.append(error);
    }
    if (row.storageExpires) {
      const expiry = document.createElement('div');
      expiry.className = 'message-meta';
      expiry.textContent = __sferaText("\u0425\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u0434\u043E ") + new Date(row.storageExpires).toLocaleString();
      bubble.append(expiry);
    }
    if (row.status === 'expired') {
      const resend = document.createElement('button');
      resend.className = 'secondary';
      resend.textContent = __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u043D\u043E\u0432\u043E");
      resend.onclick = guard(async () => {
        const id = crypto.randomUUID(),
          next = SferaNetwork.resendRow(row, id);
        await localStore.put(accountKey('outbox:') + id, next);
        await localStore.remove(accountKey('outbox:') + row.id);
        state.outbox = state.outbox.filter(x => x.id !== row.id);
        state.outbox.push(next);
        renderMessages();
        await drainOutbox();
      });
      bubble.append(resend);
    }
    if (row.status === 'failed' || row.status === 'queued' && row.error) {
      const retry = UIComponents.button(__sferaText('Повторить'),null,'secondary');
      retry.textContent = __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C");
      retry.onclick = guard(async () => {
        row.status = 'queued';
        row.error = null;delete row.errorCode;retry.disabled=true;
        await localStore.put(accountKey('outbox:') + row.id, row);
        renderMessages();await drainOutbox();
      });
      bubble.append(retry);
    }
    if (!['sending', 'accepted', 'relay-sent', 'storing', 'stored', 'stored-1'].includes(row.status)) {
      const cancel = document.createElement('button');
      cancel.className = 'queue-cancel';
      cancel.textContent = __sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C");
      cancel.title = __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0438\u0437 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E\u0439 \u043E\u0447\u0435\u0440\u0435\u0434\u0438. \u0415\u0441\u043B\u0438 \u0441\u0435\u0440\u0432\u0435\u0440 \u0443\u0436\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435, \u043E\u043D\u043E \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432 \u0438\u0441\u0442\u043E\u0440\u0438\u0438.");
      cancel.onclick = guard(async () => {
        await localStore.remove(accountKey('outbox:') + row.id);
        state.outbox = state.outbox.filter(x => x.id !== row.id);
        renderMessages();
      });
      bubble.append(cancel);
    }
    article.append(bubble);
    list.append(article);
  }
}
function deliveryLabel(m) {
  if (m.transport === 'p2p') return m.delivery === 'delivered' ? __sferaText("\u2713\u2713 \u0414\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E \xB7 P2P") : __sferaText("\u2713 \u041F\u0440\u0438\u043D\u044F\u0442\u043E \u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043E\u043C \xB7 P2P");
  if (m.scheduled) return __sferaText("\u25F7 \u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E");
  const peers = state.receipts.filter(r => r.user_id !== state.user.id);
  if (peers.some(r => r.read_seq >= m.seq)) return __sferaText("\u2713\u2713 \u041F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043E");
  if (m.peerDelivered || peers.some(r => r.delivered_seq >= m.seq)) return __sferaText("\u2713\u2713 \u0414\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E");
  return __sferaText("\u2713 \u041E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E");
}
const receiptBatches = new Map();
async function acknowledge(chat, seq, read = false) {
  if (!seq || !state.user) return;
  const epoch=state.authEpoch, uid=state.user.id, key=epoch+':'+chat;
  let batch=receiptBatches.get(key);
  if(!batch){
    batch={ack:0,read:0,waiters:[]};
    receiptBatches.set(key,batch);
    setTimeout(async()=>{
      receiptBatches.delete(key);
      if(state.authEpoch!==epoch||state.user?.id!==uid){
        for(const waiter of batch.waiters)waiter.resolve(false);
        return;
      }
      const outcomes=await Promise.allSettled([
        batch.read?sendReceipt(chat,batch.read,true):false,
        batch.ack?sendReceipt(chat,batch.ack,false):false
      ]);
      for(const {read,resolve,reject} of batch.waiters){
        const outcome=outcomes[read?0:1];
        if(outcome.status==='rejected')reject(outcome.reason);else resolve(outcome.value);
      }
    },25);
  }
  const field=read?'read':'ack';
  batch[field]=Math.max(batch[field],seq);
  return new Promise((resolve,reject)=>batch.waiters.push({read,resolve,reject}));
}
async function sendReceipt(chat, seq, read) {
  try {
    await post('/chats/' + chat + (read ? '/read' : '/ack'), {
      through_seq: seq
    });
    return true;
  } catch (e) {
    if (e.status && e.status !== 401) throw e;
    return false;
  }
}
function archiveBounds(data, before) {
  const first = data.messages[0]?.seq, last = data.messages.at(-1)?.seq;
  if (data.hasMore && !first) return null;
  return {
    low: data.hasMore ? first : 1,
    high: before ? before - 1 : data.hasNewer ? last : Number.MAX_SAFE_INTEGER,
  };
}
async function saveArchivedPage(cacheKey, chat, data, before) {
  const bounds = archiveBounds(data, before);
  if (!bounds || !Number.isSafeInteger(bounds.low) || !Number.isSafeInteger(bounds.high) || bounds.high < bounds.low) return;
  const key = cacheKey + ':page:' + (before || 0) + ':' + (data.hasNewer ? bounds.high : bounds.low);
  await localStore.put(key, {...data, chat, cacheKey, ...bounds, stored: Date.now()});
}
function archiveMatches(message, query) {
  return !query || [message.text, message.attachment?.name, message.poll?.question]
    .some(value => typeof value === 'string' && value.toLocaleLowerCase().includes(query));
}
async function archivedMessages(cacheKey, before, query) {
  const [legacy, downloaded] = await Promise.all([localStore.get(cacheKey), localStore.list(cacheKey + ':page:')]);
  if (!legacy && !downloaded.length) return null;
  const pages = [...(legacy ? [legacy] : []), ...downloaded].sort((a,b) => (a.stored || 0) - (b.stored || 0));
  const messages = new Map();
  for (const page of pages) {
    if (page.low !== undefined) {
      for (const [seq] of messages) if (seq >= page.low && seq <= page.high) messages.delete(seq);
    }
    for (const m of page.messages || []) if (m.seq > 0 && (!before || m.seq < before)) messages.set(m.seq,m);
  }
  const matches = [...messages.values()].filter(m => archiveMatches(m,query)).sort((a,b) => a.seq - b.seq);
  return {messages:matches.slice(-80), receipts:pages.findLast(p => Array.isArray(p.receipts))?.receipts || [],
    hasMore:matches.length > 80};
}
async function loadMessages(bottom = false, older = false) {
  const cid = state.active,
    uid = state.user?.id,
    epoch = state.authEpoch,
    ws = state.realtimeSocket;
  if (!cid || !uid) return;
  const generation = ++state.loading;
  if (bottom || older) state.followLatest = bottom;
  const list = $('#message-list'),
    hold = !older && !state.followLatest && !state.search && !state.scheduled && state.messages.length > 0 && list.scrollHeight - list.clientHeight - list.scrollTop > 120;
  const anchor = hold ? [...list.querySelectorAll('[data-message]')].find(r => r.getBoundingClientRect().bottom > list.getBoundingClientRect().top) : null;
  const anchorId = anchor?.dataset.message,
    anchorTop = anchor?.getBoundingClientRect().top;
  const opening = !!state.unreadOpening && !older;
  state.unreadOpening = false;
  const sequenced = state.messages.filter(m => m.seq > 0);
  const groupTopic=window.tamosGroups?.topicFor(cid),cacheKey=uid+':cache:'+cid+(groupTopic?':topic:'+groupTopic:'');
  const before = older && sequenced.length ? sequenced[0].seq : hold && sequenced.length ? sequenced.at(-1).seq + 1 : 0;
  const route = `/chats/${cid}/messages?${groupTopic?'topic='+encodeURIComponent(groupTopic)+'&':''}${opening ? 'unread=1&' : ''}q=${encodeURIComponent(state.search)}${state.scheduled ? '&scheduled=1' : ''}${before ? '&cursor=' + before : ''}${hold && before ? '&limit=' + state.messages.length : ''}`;
  const query = state.search.trim().toLocaleLowerCase();
  const central = !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic;
  let data, fromCache = central && ['offline','reauth','checking'].includes(state.centralStatus), missingCache = false;
  try {
    if (!fromCache) data = await api(route);
  } catch (e) {
    if (e.code === 'SESSION_CHANGED' || (e.status && e.status !== 401 && e.status < 500)) throw e;
    if (e.status === 401) void verifyCentralSession();
    fromCache = true;
  }
  if (fromCache) {
    data = state.scheduled ? {messages:[], receipts:[], hasMore:false}
      : await archivedMessages(cacheKey, older ? before : 0, query);
    if (!data) {
      data = {
        messages: [],
        receipts: [],
        hasMore: false
      };
      missingCache = true;
    }
  }
  if (cid !== state.active || uid !== state.user?.id || epoch !== state.authEpoch || generation !== state.loading) return;
  let merged = await window.sferaNetwork.history(cid, data.messages);merged=window.tamosGroups?.filterMessages(cid,merged)||merged;
  if (fromCache && query) merged = merged.filter(m => archiveMatches(m,query));
  if (cid !== state.active || uid !== state.user?.id || epoch !== state.authEpoch || generation !== state.loading) return;
  state.messages = older ? [...merged, ...state.messages] : merged;
  state.messages = SferaNetwork.mergeMessages([], state.messages);
  if (missingCache && !merged.length && !window.sferaNetwork.strict()) toast(__sferaText("\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u044D\u0442\u043E\u0433\u043E \u0447\u0430\u0442\u0430 \u0435\u0449\u0451 \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430. \u041E\u043D\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F."));
  if (state.messages.length > 200) state.messages = older ? state.messages.slice(0, 200) : state.messages.slice(-200);
  if (opening) state.unreadSeq = data.firstUnreadSeq || null;
  state.receipts = data.receipts;
  state.hasMore = data.hasMore;
  // A page around the first unread message can end before the live tail.
  state.realtimeHistory = !fromCache && !older && !hold && !state.search && !state.scheduled &&
    (!data.firstUnreadSeq || data.hasNewer === false) &&
    state.realtimeSocket === ws && state.ws === ws && ws?.readyState === WebSocket.OPEN
    ? { chat: cid, topic: groupTopic, generation, epoch, ws } : null;
  renderMessages(bottom || state.followLatest, older);
  state.followLatest = false;
  if (hold && anchorId) {
    const row = list.querySelector('[data-message="' + anchorId + '"]');
    if (row) list.scrollTop += row.getBoundingClientRect().top - anchorTop;
  }
  if (opening && state.unreadSeq) {
    list.querySelector('[data-unread-divider]')?.scrollIntoView({
      block: 'start'
    });
  }
  window.sferaMessages?.notice();
  if (central && !query && !state.scheduled && !fromCache) {
    try {
      const legacy = await localStore.get(cacheKey);
      if (legacy && !legacy.archived) await saveArchivedPage(cacheKey,cid,legacy,0);
      await saveArchivedPage(cacheKey,cid,data,before);
      if (!before) await localStore.put(cacheKey, {...data,chat:cid,cacheKey,archived:true,stored:Date.now()});
    } catch (error) {
      if (state.authEpoch === epoch) console.warn('TAMOS: offline history was not saved', error.name);
    }
  }
  if (!state.scheduled && !fromCache) {
    const seq = data.messages.at(-1)?.seq;
    await acknowledge(cid, seq);
    if (document.hasFocus() && !opening) await window.sferaReadVisible?.();else if (opening) requestAnimationFrame(() => window.sferaReadVisible?.().catch(() => {}));
  }
}
async function sessionsModal() {
  const sessions = await api('/sessions');
  modal(__sferaText("\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B"), '');
  const body = $('#modal-body');
  const hint = document.createElement('p');
  hint.className = 'modal-info';
  hint.textContent = __sferaText("\u041E\u0442\u0437\u044B\u0432 \u0441\u0435\u0430\u043D\u0441\u0430 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0435\u0433\u043E \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u0438 \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442 \u043F\u043E\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0437\u0430\u043F\u0440\u043E\u0441\u044B. \u041D\u0430 \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u043E\u0442\u0437\u044B\u0432 \u043F\u0440\u0438\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438.");
  body.append(hint);
  for (const s of sessions) {
    const row = document.createElement('div');
    row.className = 'session-row';
    const title = document.createElement('strong');
    title.textContent = s.current ? __sferaText("\u042D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E") : s.device;
    const info = document.createElement('small');
    info.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u043D: {p0} \xB7 \u0410\u043A\u0442\u0438\u0432\u0435\u043D: {p1}", new Date(s.created).toLocaleString(__sferaLocaleTag()), new Date(s.last_seen).toLocaleString(__sferaLocaleTag()));
    row.append(title, info);
    if (!s.current) {
      const button = document.createElement('button');
      button.className = 'danger-button';
      button.textContent = __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C");
      button.onclick = guard(async () => {
        await api('/sessions/' + s.id, {
          method: 'DELETE'
        });
        await sessionsModal();
      });
      row.append(button);
    }
    body.append(row);
  }
  const others = document.createElement('button');
  others.className = 'secondary';
  others.textContent = __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0432\u0441\u0435 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435");
  others.disabled = !sessions.some(s => !s.current);
  others.onclick = guard(async () => {
    await api('/sessions?others=1', {
      method: 'DELETE'
    });
    await sessionsModal();
  });
  body.append(others);
}
async function sendMessage(extra = {}) {
  if ($('#send-button').disabled) return;
  $('#send-button').disabled = true;
  try {
    await queueMessage(extra);
  } finally {
    $('#send-button').disabled = false;
  }
}
window.sferaUI?.init();
boot();
