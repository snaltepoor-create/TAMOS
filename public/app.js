// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
const paths = {
  chat: 'M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  bookmark: 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z',
  archive: 'M3 3h18v4H3z M5 7v14h14V7 M10 11h4',
  sun: 'M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.93 4.93l1.42 1.42 M17.65 17.65l1.42 1.42 M4.93 19.07l1.42-1.42 M17.65 6.35l1.42-1.42 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  settings: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1Z',
  compose: 'M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M16 3l5 5 M9 15l-1 4 4-1L22 8a2 2 0 0 0-5-5Z',
  search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  phone: 'M22 16.9v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.91.69 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.33 1.85.56 2.81.69A2 2 0 0 1 22 16.9Z',
  video: 'M23 7l-7 5 7 5V7Z M3 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  clip: 'M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l10-10a4 4 0 0 1 5.66 5.66l-10 10a2 2 0 0 1-2.83-2.83l9.19-9.19',
  smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M8 14s1.5 2 4 2 4-2 4-2 M8 8h.01 M16 8h.01',
  plus: 'M12 5v14 M5 12h14',
  mic: 'M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3Z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v4 M8 23h8',
  send: 'm22 2-7 20-4-9-9-4 20-7Z M22 2 11 13',
  close: 'M18 6 6 18 M6 6l12 12',
  back: 'm15 18-6-6 6-6',
  screen: 'M3 3h18v14H3z M8 21h8 M12 17v4',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6 M8 13h8 M8 17h5',
  channel: 'M3 10v4h4l12 6V4L7 10H3Z M7 14l2 7h4'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.chat}"/></svg>`;
$$('[data-icon]').forEach(e => e.innerHTML = icon(e.dataset.icon));
const state = {
  token: null,
  outbox: [],
  syncCursor: 0,
  authEpoch: 0,
  user: null,
  chats: [],
  active: null,
  messages: [],
  receipts: [],
  filter: 'all',
  nav: 'all',
  reply: null,
  edit: null,
  attachment: null,
  scheduled: false,
  search: '',
  ws: null,
  realtimeSocket: null,
  call: null,
  iceServers: [],
  loading: 0,
  blobs: new Map()
};
let register = false,
  pendingRealtimeRefresh,
  realtimeRefreshTimer,
  realtimeRefreshRunning = false,
  typingTimer,
  typingSent = 0,
  toastTimer,
  reconnectTimer,
  recorder = null;
function toast(text) {
  text=__sferaError(text);
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').hidden = true, 4500);
}
function guard(fn) {
  return (...args) => {
    try {
      return Promise.resolve(fn(...args)).catch(e => toast(e.message || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435")));
    } catch (e) {
      toast(__sferaError(e.message) || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435"));
    }
  };
}
async function api(route, options = {}) {
  if (state.centralStatus === 'reauth' && !['/me', '/login', '/register', '/registration'].includes(route)) {
    throw Object.assign(Error(__sferaText('Для синхронизации подтвердите вход.')), {status:401, code:'SESSION_REAUTH'});
  }
  const headers = {
    ...(state.token ? {
      Authorization: 'Bearer ' + state.token
    } : {}),
    ...options.headers
  };
  if (options.body && !(options.body instanceof Blob)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  headers['X-Device-Name'] = window.sfera?.platform === 'android' ? 'TAMOS Android' : window.sfera ? 'TAMOS Desktop' : 'TAMOS Browser';
  const epoch = state.authEpoch;
  const authRequest = ['/login', '/register', '/registration', '/me'].includes(route);
  const unavailable = details => {
    const host = new URL(window.TamosTransport?.endpoint || location.origin).host;
    return Object.assign(Error(__sferaText('Нет связи с сервером {p0}. Проверьте подключение и повторите.', host)), {
      code: 'SERVER_UNREACHABLE', ...details
    });
  };
  const { timeoutMs = 15000, ...request } = options;
  const timeout = !options.signal && typeof AbortSignal.timeout !== 'function' ? new AbortController() : null;
  const timer = timeout ? setTimeout(() => timeout.abort(), timeoutMs) : null;
  let res;
  try {
    res = await fetch('/api' + route, {
      ...request, headers, signal: options.signal || timeout?.signal || AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    if (epoch !== state.authEpoch) throw Object.assign(Error('Сеанс изменился'), {
      status: 401, code: 'SESSION_CHANGED'
    });
    if (authRequest && !window.TamosVpnRead?.blocked() &&
        (error instanceof TypeError || error.name === 'TimeoutError' || timeout?.signal.aborted)) {
      window.TamosVpnSettings?.unavailable();
      throw unavailable({ cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
  if (epoch !== state.authEpoch) throw Object.assign(Error('Сеанс изменился'), {
    status: 401, code: 'SESSION_CHANGED'
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({
      error: __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D")
    }));
    if (error.code === 'TAMOS_NETWORK_UNAVAILABLE') window.TamosVpnSettings?.unavailable();
    else if (res.status < 500 || error.code === 'TAMOS_TLS_UNTRUSTED') window.TamosVpnSettings?.reachable();
    if (authRequest && error.code === 'TAMOS_NETWORK_UNAVAILABLE') throw unavailable({ status: res.status });
    if (authRequest && error.code === 'TAMOS_TLS_UNTRUSTED') {
      throw Object.assign(Error(__sferaText('Не удалось подтвердить сертификат сервера TAMOS. Проверьте дату и время устройства.')), {
        code: 'SERVER_TRUST_FAILED', status: res.status
      });
    }
    throw Object.assign(new Error(error.error), {
      status: res.status, code: error.code
    });
  }
  const result = await (options.binary ? res.blob() : res.json());
  if (epoch !== state.authEpoch) throw Object.assign(Error('Сеанс изменился'), {
    status: 401, code: 'SESSION_CHANGED'
  });
  state.httpLastOkAt = Date.now();
  window.TamosVpnSettings?.reachable();
  return result;
}
const post = (route, body = {}) => api(route, {
  method: 'POST',
  body
});
const initials = s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function avatar(name, kind, online = false, photo = '') {
  return `<div class="avatar ${kind === 'saved' ? 'saved' : ''} ${online ? 'online' : ''}">${kind === 'system' ? '<img alt="" src="/logo.svg">' : /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) ? '<img alt="" src="' + photo + '">' : kind === 'saved' ? icon('bookmark') : kind === 'channel' ? icon('channel') : esc(initials(name))}</div>`;
}
const time = n => new Date(n).toLocaleTimeString(__sferaLocaleTag(), {
  hour: '2-digit',
  minute: '2-digit'
});
const bytes = n => n > 1048576 ? (n / 1048576).toFixed(1) + __sferaText(" \u041C\u0411") : Math.ceil(n / 1024) + __sferaText(" \u041A\u0411");
function current() {
  return state.chats.find(c => c.id === state.active);
}
function modal(title, html) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  if (!$('#modal').open) $('#modal').showModal();
}
$('#modal-close').onclick = () => $('#modal').close();
$('#modal').onclick = e => {
  if (e.target === $('#modal') && (e.clientX < e.target.getBoundingClientRect().left || e.clientX > e.target.getBoundingClientRect().right)) e.target.close();
};
function authMode(mode) {
  register = mode;
  $('#name-label').hidden = !mode;
  $('#auth-name').required = mode;
  const login = $('#auth-username');
  login.maxLength = mode ? 32 : 33;
  login.pattern = mode ? '[a-zA-Z0-9_]{3,32}' : '@?[a-zA-Z0-9_]{3,32}';
  $('#login-tab').classList.toggle('selected', !mode);
  $('#register-tab').classList.toggle('selected', mode);
  $('#auth-title').textContent = mode ? __sferaText("\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0441\u0432\u043E\u044E \u0421\u0444\u0435\u0440\u0443") : __sferaText("\u0414\u043E\u0431\u0440\u043E \u043F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C");
  $('#auth-subtitle').textContent = mode ? __sferaText("\u041E\u0434\u0438\u043D \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0434\u043B\u044F \u0432\u0441\u0435\u0445 \u0432\u0430\u0448\u0438\u0445 \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440\u043E\u0432.") : __sferaText("\u0412\u043E\u0439\u0434\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440.");
  $('.auth-submit').innerHTML = (mode ? __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442") : __sferaText("\u0412\u043E\u0439\u0442\u0438 \u0432 \u0421\u0444\u0435\u0440\u0443")) + ' <span>↗</span>';
  $('#auth-password').autocomplete = mode ? 'new-password' : 'current-password';
  $('#auth-error').textContent = '';
}
$('#login-tab').onclick = () => authMode(false);
$('#register-tab').onclick = () => authMode(true);
$('#auth-form').onsubmit = async e => {
  e.preventDefault();
  $('.auth-submit').disabled = true;
  $('#auth-error').textContent = '';
  try {
    const result = await post(register ? '/register' : '/login', {
      username: $('#auth-username').value,
      name: $('#auth-name').value,
      password: $('#auth-password').value
    });
    state.token = result.token;
    await storeCredentials(result.token, result.user.id);
    $('#auth-password').value = '';
    await start();
  } catch (err) {
    $('#auth-error').textContent = __sferaError(err.message);
  } finally {
    $('.auth-submit').disabled = false;
  }
};
function showAuth() {
  UIComponents.clearUndo();
  window.tamosSupport?.reset();window.tamosDiscovery?.reset();
  const uid = state.user?.id || credentialUserId;
  state.authEpoch++;
  if (recorder) {
    recorder.onstop = null;
    recorder.stream.getTracks().forEach(t => t.stop());
    if (recorder.state !== 'inactive') recorder.stop();
    recorder = null;
  }
  forgetCredentials(uid).catch(() => {});
  state.messages = [];
  state.realtimeHistory = null;
  clearTimeout(realtimeRefreshTimer);
  realtimeRefreshTimer = null;
  pendingRealtimeRefresh = null;
  state.chats = [];
  state.outbox = [];
  state.active = null;
  $('#message-list').replaceChildren();
  $('#chat-list').replaceChildren();
  if ($('#settings-panel').open) $('#settings-panel').close();
  if ($('#main-menu').open) $('#main-menu').close();
  for (const key of Object.keys(sessionStorage)) if (key.startsWith('draft:')) sessionStorage.removeItem(key);
  clearTimeout(reconnectTimer);
  state.ws?.close();
  state.ws = null;
  state.realtimeSocket = null;
  state.user = null;
  state.token = null;
  state.centralStatus = null;
  window.sferaUI?.resetAccount();
  localStorage.removeItem('sfera.token');
  endCall(false);
  for (const u of state.blobs.values()) if (typeof u === 'string') URL.revokeObjectURL(u);
  state.blobs.clear();
  $('#app').hidden = true;
  $('#auth').hidden = false;
  window.sferaStartup?.signedOut();
  if ($('#modal').open) $('#modal').close();
}
$('#server-label').textContent = __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440: ") + location.host;
$('#server-button').onclick = () => {
  modal(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443"), __sferaText("<p class=\"modal-info\">\u0414\u043B\u044F \u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0441 \u0434\u0440\u0443\u0433\u0438\u043C\u0438 \u043B\u044E\u0434\u044C\u043C\u0438 \u0432\u0441\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0434\u043E\u043B\u0436\u043D\u044B \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0442\u044C\u0441\u044F \u043A \u043E\u0434\u043D\u043E\u043C\u0443 \u0441\u0435\u0440\u0432\u0435\u0440\u0443 \u0421\u0444\u0435\u0440\u044B. \u041D\u0430 \u044D\u0442\u043E\u043C \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435 \u0441\u0435\u0440\u0432\u0435\u0440 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438.</p><label>\u0410\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430<input id=\"server-url\" value=\"{p0}\" placeholder=\"https://chat.example.com\"></label><p class=\"modal-info\">\u0414\u043B\u044F \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0433\u043E \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u043D\u0443\u0436\u0435\u043D HTTPS. \u041B\u043E\u043A\u0430\u043B\u044C\u043D\u043E \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D http://127.0.0.1:4310.</p><div class=\"modal-actions\"><button class=\"primary\" id=\"connect-server\">\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C\u0441\u044F</button></div>", esc(location.origin)));
  $('#connect-server').onclick = guard(async () => {
    let url;
    try {
      url = new URL($('#server-url').value);
    } catch {
      throw Error('Введите полный адрес сервера');
    }
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) throw Error('Для удалённого подключения требуется HTTPS');
    if (window.sfera) await window.sfera.connect(url.origin);else location.href = url.origin;
  });
};
function sendWS(data) {
  if (state.ws?.readyState === WebSocket.OPEN) state.ws.send(JSON.stringify(data));
}
function queueRealtimeRefresh(ws, chat, historyChat) {
  const epoch = state.authEpoch;
  let batch = pendingRealtimeRefresh;
  if (!batch || batch.ws !== ws || batch.epoch !== epoch) {
    batch = { ws, epoch, chats: new Set(), history: new Set() };
    pendingRealtimeRefresh = batch;
  }
  if (historyChat) batch.history.add(historyChat);
  if (chat) batch.chats.add(chat);
  scheduleRealtimeRefresh();
}
function scheduleRealtimeRefresh() {
  if (realtimeRefreshTimer || realtimeRefreshRunning || !pendingRealtimeRefresh) return;
  realtimeRefreshTimer = setTimeout(guard(async () => {
    realtimeRefreshTimer = null;
    const batch = pendingRealtimeRefresh;
    pendingRealtimeRefresh = null;
    if (!batch || state.ws !== batch.ws || state.authEpoch !== batch.epoch || !state.user) return;
    realtimeRefreshRunning = true;
    try {
      await refreshChats(batch.chats);
      if (state.ws === batch.ws && state.authEpoch === batch.epoch && batch.history.has(state.active)) await loadMessages();
    } finally {
      realtimeRefreshRunning = false;
      scheduleRealtimeRefresh();
    }
  }), 70);
}
function appendRealtimeMessage(ws, chat, message) {
  const view = state.realtimeHistory;
  if (!view || view.ws !== ws || view.epoch !== state.authEpoch || view.generation !== state.loading ||
      view.chat !== chat || state.active !== chat || view.topic !== window.tamosGroups?.topicFor(chat) ||
      state.selectingChat || state.search || state.scheduled || !$('#app').classList.contains('chat-open') ||
      window.sferaNetwork?.strict() || window.sferaNetwork?.offlineAutomatic) return false;
  const list = $('#message-list');
  if (list.scrollHeight - list.clientHeight - list.scrollTop >= 110 || state.messages.some(row => row.transport === 'p2p')) return false;
  if (!message || message.chat_id !== chat || message.deleted || message.scheduled ||
      typeof message.id !== 'string' || !Number.isSafeInteger(message.seq) || message.seq < 1) return false;
  if (window.tamosGroups?.filterMessages(chat, [message]).length === 0) return true;
  if (state.messages.some(row => row.id === message.id)) return true;
  // Global message sequences can skip over other chats. Older inserts may be
  // scheduled sends or indicate stale history and use the authoritative path.
  if (message.seq <= (state.messages.at(-1)?.seq || 0)) return false;
  const messages = SferaNetwork.mergeMessages([message], state.messages);
  if (messages.length > 200) state.hasMore = true;
  state.messages = messages.slice(-200);
  renderMessages(false);
  if (document.hasFocus()) requestAnimationFrame(() => {
    if (state.ws === ws && state.authEpoch === view.epoch && state.active === chat && state.loading === view.generation) {
      void window.sferaReadVisible?.().catch(() => {});
    }
  });
  return true;
}
function connect() {
  clearTimeout(reconnectTimer);
  state.realtimeSocket = null;
  const previous = state.ws;
  state.ws = null;
  previous?.close();
  if (!state.token || state.centralStatus === 'reauth' || state.centralStatus === 'offline' || window.TamosVpnRead?.blocked()) return;
  const ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws');
  state.ws = ws;
  ws.onopen = () => ws.send(JSON.stringify({
    type: 'auth',
    token: state.token
  }));
  ws.onmessage = guard(async e => {
    if (ws !== state.ws || !state.user) return;
    const data = JSON.parse(e.data);
    if(data.type.startsWith('channel-')){await window.tamosChannels?.event(data);return;}if(data.type==='group-removed')window.tamosChannels?.removed(data.chat);if(data.type.startsWith('group-')){await window.tamosGroups?.event(data);return;}
    if (data.type === 'support-changed') await window.tamosSupport?.refresh();
    if (['security', 'security-updated'].includes(data.type)) await window.sferaSecurity?.receive(data);
    if (data.type === 'draft') await window.sferaDrafts?.receive(data.draft);
    if (data.type === 'ready') {
      state.realtimeSocket = ws;
      window.TamosVpnSettings?.reachable();
      window.sferaSecurity?.badge().catch(() => {});
      await syncChanges({snapshot:true, history:true});
      await drainOutbox();
      if (state.realtimeSocket !== ws) return;
      $('#connection-label').textContent = __sferaText("\u0412\u044B \u043D\u0430 \u0441\u0432\u044F\u0437\u0438");
      $('#connection-dot').style.background = 'var(--accent)';
    }
    if (data.type === 'account-updated') void window.sferaUI?.refreshAccount(true);
    if (['changed', 'message'].includes(data.type)) {
      const applied = data.type === 'message' && appendRealtimeMessage(ws, data.chat, data.message);
      queueRealtimeRefresh(ws, data.chat, applied ? null : data.chat);
      if (data.type === 'message') {
        const epoch = state.authEpoch;
        await acknowledge(data.chat, data.message.seq);
        if (state.ws === ws && state.authEpoch === epoch && state.user && data.message.sender !== state.user.id &&
            (state.active !== data.chat || !document.hasFocus())) {
          const c = state.chats.find(c => c.id === data.chat);
          window.sferaUI?.notify(c, data.message);
        }
      }
    }
    if (data.type === 'receipt' && data.chat === state.active) {
      const previous = state.receipts.find(r => r.user_id === data.receipt.user_id);
      if (!previous || previous.read_seq < data.receipt.read_seq || previous.delivered_seq < data.receipt.delivered_seq) {
        const receipt = {...data.receipt};
        if (previous) {
          receipt.read_seq = Math.max(receipt.read_seq, previous.read_seq);
          receipt.delivered_seq = Math.max(receipt.delivered_seq, previous.delivered_seq);
        }
        state.receipts = state.receipts.filter(r => r.user_id !== receipt.user_id).concat(receipt);
        scheduleReceiptRender();
      }
    }
    if (data.type === 'presence') {
      let listChanged = false, activeChanged = false;
      for (const c of state.chats) {
        if (c.peer?.id === data.user && c.peer.online !== data.online) {
          c.peer.online = data.online;
          listChanged = true;
          activeChanged ||= c.id === state.active;
        }
        for (const u of c.members) if (u.id === data.user && u.online !== data.online) {
          u.online = data.online;
          activeChanged ||= c.id === state.active;
        }
      }
      if (listChanged) renderChats();
      if (activeChanged) renderHeader();
    }
    if (data.type === 'typing' && data.chat === state.active && data.user !== state.user.id) {
      $('#typing').textContent = data.name + __sferaText(" \u043F\u0435\u0447\u0430\u0442\u0430\u0435\u0442\u2026");
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => $('#typing').textContent = '', 2500);
    }
    if (data.type === 'signal') await signal(data);
    if (data.type === 'error') toast(data.error);
  });
  ws.onclose = e => {
    if (state.ws !== ws) return;
    state.realtimeSocket = null;
    if (state.centralStatus === 'reauth' || state.centralStatus === 'offline') return;
    $('#connection-label').textContent = Date.now() - (state.httpLastOkAt || 0) < 10000 ? __sferaText("\u041D\u0430 \u0441\u0432\u044F\u0437\u0438 \xB7 HTTP") : __sferaText("\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \xB7 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435");
    $('#connection-dot').style.background = '#e6a76d';
    if (e.code === 4001) {
      void verifyCentralSession();
      return;
    }
    if (e.code === 1006) window.TamosVpnSettings?.unavailable();
    if (state.token) reconnectTimer = setTimeout(connect, 2000);
  };
  ws.onerror = () => {};
}
function renderChats() {
  window.sferaUI?.renderChats();
}
// The input belongs to the global discovery dialog; typing never filters the underlying chat list.
$$('[data-filter]').forEach(e => e.onclick = () => {
  state.filter = e.dataset.filter;
  $$('[data-filter]').forEach(b => b.classList.toggle('active', b === e));
  renderChats();
});
$$('[data-nav]').forEach(e => e.onclick = guard(async () => {
  const nav = e.dataset.nav;
  if (nav === 'contacts') return contacts();
  if (nav === 'saved') {
    const saved = state.chats.find(c => c.kind === 'saved');
    if (saved) await selectChat(saved.id);
    return;
  }
  state.nav = nav;
  $('#list-heading').firstChild.textContent = nav === 'archive' ? __sferaText("\u0410\u0440\u0445\u0438\u0432") : __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F");
  $$('[data-nav]').forEach(b => b.classList.toggle('active', b === e));
  renderChats();
}));
function renderHeader() {
  queueMicrotask(()=>window.tamosSupport?.decorate());
  const c = current();
  if (!c) return;
  $('#chat-title').textContent = c.title;
  $('#header-avatar').innerHTML = avatar(c.title, c.kind, false, c.peer?.avatar || c.avatar).replace(/^<div[^>]*>|<\/div>$/g, '');
  $('#chat-subtitle').textContent = c.kind === 'direct' ? c.peer?.online ? __sferaText("\u0432 \u0441\u0435\u0442\u0438") : __sferaText("\u043D\u0435 \u0432 \u0441\u0435\u0442\u0438") : c.kind === 'saved' ? __sferaText("\u0412\u0430\u0448\u0435 \u043B\u0438\u0447\u043D\u043E\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E") : UIComponents.count(c.members.length,c.kind==='channel'?'subscribers':'members');
  $('#voice-call').hidden = $('#video-call').hidden = c.kind !== 'direct' || !!c.peer?.ai;
  const readonly = c.kind === 'channel' && c.owner !== state.user.id;
  $('#composer').hidden = readonly;
  $('#composer-status').textContent = readonly ? __sferaText("\u041F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C \u0432 \u043A\u0430\u043D\u0430\u043B\u0435 \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446") : __sferaText("Enter \u2014 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \xB7 Shift + Enter \u2014 \u043D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430");
}
async function selectChat(cid) {
  if (state.active) window.sferaUI?.saveDraft(state.active, $('#message-input').value);
  state.realtimeHistory = null;
  state.active = cid;
  state.unreadOpening = (state.chats.find(c => c.id === cid)?.unread || 0) > 0;
  state.unreadSeq = null;
  state.messages = [];
  state.reply = null;
  state.edit = null;
  state.attachment = null;
  state.search = '';
  state.scheduled = false;
  $('#message-query').value = '';
  $('#message-search').hidden = true;
  $('#reply-bar').hidden = $('#attachment-bar').hidden = true;
  $('#message-input').value = window.sferaUI?.drafts[cid] || '';
  $('#app').classList.add('chat-open');
  $('#empty-conversation').hidden = true;
  $('#active-conversation').hidden = false;
  renderChats();
  renderHeader();
  if (!matchMedia('(max-width:780px)').matches) $('#message-input').focus();
  await loadMessages(true);
}
$('#chat-back').onclick = () => $('#app').classList.remove('chat-open');
function linkify(s) {
  return esc(s).replace(/(?:https?:\/\/[^\s<]+|tamos:\/\/invite\/[a-f0-9-]{36}\.[A-Za-z0-9_-]{43})/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
}
function attachmentHtml(a) {
  if (!a) return '';
  if (a.mime.startsWith('image/')) return `<img class="attachment-image" data-file="${a.id}" alt="${esc(a.name)}">`;
  if (a.mime.startsWith('audio/')) return __sferaText("<div class=\"voice-player\" data-voice=\"{p0}\"><audio class=\"attachment-audio\" data-file=\"{p1}\" preload=\"metadata\"></audio><button type=\"button\" class=\"voice-play\" aria-label=\"\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435\">\u25B6</button><div class=\"voice-track\"><canvas width=\"240\" height=\"40\" aria-hidden=\"true\"></canvas><input type=\"range\" min=\"0\" max=\"100\" value=\"0\" step=\"0.1\" aria-label=\"\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0433\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\"></div><output class=\"voice-time\">\u2014:\u2014</output></div>", a.id, a.id);
  if (a.mime.startsWith('video/')) return `<video class="attachment-video" data-file="${a.id}" controls preload="none"></video>`;
  return __sferaText("<button class=\"file-card\" data-download=\"{p0}\" data-name=\"{p1}\"><span>{p2}</span><span>{p3}<small>{p4} \xB7 \u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0444\u0430\u0439\u043B \u2193</small></span></button>", a.id, esc(a.name), icon('file'), esc(a.name), bytes(a.size));
}
let receiptRenderFrame;
function scheduleReceiptRender() {
  if (receiptRenderFrame) cancelAnimationFrame(receiptRenderFrame);
  const epoch = state.authEpoch, chat = state.active;
  receiptRenderFrame = requestAnimationFrame(() => {
    receiptRenderFrame = null;
    if (state.authEpoch !== epoch || state.active !== chat) return;
    const messages = new Map(state.messages.map(m => [m.id, m]));
    const peers = state.receipts.filter(r => r.user_id !== state.user?.id);
    const readThrough = peers.reduce((max, r) => Math.max(max, r.read_seq), -Infinity);
    for (const row of $('#message-list').querySelectorAll('[data-message].own')) {
      const message = messages.get(row.dataset.message), badge = row.querySelector('.message-meta .message-status');
      if (!message || !badge) continue;
      const label = deliveryLabel(message);
      if (badge.textContent !== label) badge.textContent = label;
      badge.classList.toggle('read-check', readThrough >= message.seq);
    }
  });
}
function renderMessages(bottom = false, older = false) {
  queueMicrotask(()=>window.tamosSupport?.decorateMessages());
  const el = $('#message-list');
  const locale = __sferaLocaleTag();
  const dayFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' });
  const clockFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  let readThrough = -Infinity;
  for (const receipt of state.receipts) {
    if (receipt.user_id !== state.user?.id && receipt.read_seq > readThrough) readThrough = Number(receipt.read_seq);
  }
  const near = el.scrollHeight - el.scrollTop - el.clientHeight < 110;
  const height = el.scrollHeight;
  const oldTop = el.scrollTop;
  let lastDate = '';
  const markup = (state.hasMore ? __sferaText("<button class=\"load-older\" id=\"load-older\">\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F</button>") : '') + (!state.messages.length ? `<div class="list-empty"><strong>${state.scheduled ? __sferaText("\u041E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F") : state.search ? __sferaText("\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E") : __sferaText("\u041F\u043E\u043A\u0430 \u0442\u0438\u0445\u043E")}</strong>${state.scheduled ? __sferaText("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0440\u0435\u043C\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u043C\u0435\u043D\u044E \xAB+\xBB.") : state.search ? __sferaText("\u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0434\u0440\u0443\u0433\u043E\u0439 \u0437\u0430\u043F\u0440\u043E\u0441.") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043F\u0435\u0440\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.")}</div>` : '') + state.messages.map((m, index) => {
    const previous = state.messages[index - 1],
      series = previous && previous.sender === m.sender && m.created - previous.created < 300000;
    const own = m.sender === state.user.id;
    const created = new Date(m.created);
    const invalidDate = Number.isNaN(created.getTime());
    const date = invalidDate ? created.toLocaleDateString(locale) : dayFormat.format(created);
    const sentAt = invalidDate ? created.toLocaleTimeString(locale) : clockFormat.format(created);
    const sep = date !== lastDate ? `<div class="date-separator"><span>${date}</span></div>` : '';
    lastDate = date;
    const rs = [...new Set(m.reactions.map(r => r.emoji))];
    const read = readThrough >= m.seq;
    const poll = m.poll;
    return sep + __sferaText("<article class=\"message-row {p0} {p1} {p2}\" data-message=\"{p3}\">{p4}<div class=\"message-bubble\"><button class=\"message-more\" aria-label=\"\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0441 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435\u043C\" data-menu=\"{p5}\">\u22EF</button>{p6}{p7}{p8}{p9}{p10}{p11}<div class=\"message-meta\">{p12}{p13}{p14}{p15} {p16}</div></div></article>", own ? 'own' : '', series ? 'message-series' : '', m.attachment?.sticker ? 'sticker-message' : '', m.id, !own ? avatar(m.sender_name, null, false, current()?.members.find(u => u.id === m.sender)?.avatar) : '', m.id, !own && current()?.kind === 'group' ? `<span class="message-author" role="button" tabindex="0">${esc(m.sender_name)}</span>` : '', m.forwarded ? __sferaText("<div class=\"forwarded\">\u2197 \u041F\u0435\u0440\u0435\u0441\u043B\u0430\u043D\u043E \u043E\u0442 {p0}</div>", esc(m.forwarded)) : '', m.reply ? `<div class="reply-preview"><strong>${esc(m.reply.name)}</strong>${esc(m.reply.text || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435"))}</div>` : '', attachmentHtml(m.attachment), poll ? __sferaText("<div class=\"poll-title\">{p0}</div><div class=\"poll-caption\">{p1} \u043E\u043F\u0440\u043E\u0441{p2} \xB7 {p3} \u043E\u0442\u0432\u0435\u0442\u043E\u0432</div>{p4}", esc(poll.question), poll.anonymous ? __sferaText("\u0410\u043D\u043E\u043D\u0438\u043C\u043D\u044B\u0439") : __sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0439"), poll.multiple ? __sferaText(" \xB7 \u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043E\u0442\u0432\u0435\u0442\u043E\u0432") : '', m.votes.length, poll.options.map((o, i) => `<button class="poll-option ${m.votes.some(v => v.user_id === state.user.id && v.option_idx === i) ? 'selected' : ''}" data-vote="${m.id}" data-option="${i}">${esc(o)}<small>${m.votes.filter(v => v.option_idx === i).length}</small></button>`).join('')) : `<div class="message-text ${/^\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*$/u.test(m.text) ? 'big-emoji' : ''}">${linkify(m.text)}</div>`, rs.length ? `<div class="reactions">${rs.map(r => `<button class="reaction ${m.reactions.some(x => x.emoji === r && x.user_id === state.user.id) ? 'mine' : ''}" data-react="${m.id}" data-emoji="${esc(r)}">${r} ${m.reactions.filter(x => x.emoji === r).length}</button>`).join('')}</div>` : '', m.pinned ? '⌑ ' : '', m.scheduled ? '◷ ' + new Date(m.scheduled).toLocaleString(__sferaLocaleTag()) + ' · ' : '', m.edited ? __sferaText("\u0438\u0437\u043C. ") : '', sentAt, own ? `<span class="message-status ${read ? 'read-check' : ''}">${esc(deliveryLabel(m))}</span>` : '');
  }).join('');
  reconcileMessages(el, markup);
  drawOutbox();
  const pinned = state.messages.filter(m => m.pinned);
  $('#pinned-strip').hidden = !pinned.length;
  $('#pinned-strip').textContent = pinned.length ? __sferaText("\u2311 \u0417\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u043E \xB7 ") + (pinned.at(-1).text || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435")) : '';
  if ($('#load-older')) $('#load-older').onclick = guard(() => loadMessages(false, true));
  $$('[data-menu]').forEach(e => e.onclick = ev => messageMenu(ev, e.dataset.menu));
  $$('[data-message]').forEach(e => e.oncontextmenu = ev => {
    ev.preventDefault();
    messageMenu(ev, e.dataset.message);
  });
  $$('[data-react]').forEach(e => e.onclick = guard(async () => {
    await post('/messages/' + e.dataset.react + '/reaction', {
      emoji: e.dataset.emoji
    });
    await loadMessages();
  }));
  $$('[data-vote]').forEach(e => e.onclick = guard(async () => {
    await post('/messages/' + e.dataset.vote + '/vote', {
      option: Number(e.dataset.option)
    });
    await loadMessages();
  }));
  $$('[data-download]').forEach(e => e.onclick = guard(() => download(e.dataset.download, e.dataset.name)));
  for (const e of $$('[data-file]')) window.sferaCache?.preview(e, () => {
    if (bottom || near) el.scrollTop = el.scrollHeight;
  });
  if (older) el.scrollTop = el.scrollHeight - height + oldTop;else if (bottom || near) el.scrollTop = el.scrollHeight;else el.scrollTop = oldTop;
}
async function loadBlob(id) {
  return window.sferaCache.load(id);
}
async function download(id, name) {
  const url = await loadBlob(id);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
}
// Keep existing media elements attached while messages and read receipts change.
function reconcileMessages(parent, markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const key = node => node.nodeType === 1 ? node.dataset.message || node.id || (node.classList.contains('date-separator') ? 'date:' + node.textContent : null) : null;
  const old = new Map([...parent.childNodes].map(n => [key(n), n]).filter(([k]) => k));
  const retained = new Set();
  let index = 0;
  for (const source of [...template.content.childNodes]) {
    const existing = key(source) && old.get(key(source));
    const node = existing || source;
    if (existing) morphNode(existing, source);
    if (parent.childNodes[index] !== node) parent.insertBefore(node, parent.childNodes[index] || null);
    retained.add(node);
    index++;
  }
  for (const node of [...parent.childNodes]) if (!retained.has(node)) node.remove();
}
function morphNode(target, source) {
  if (target.nodeType !== source.nodeType || target.nodeName !== source.nodeName) {
    target.replaceWith(source.cloneNode(true));
    return;
  }
  if (target.nodeType === 3) {
    if (target.data !== source.data) target.data = source.data;
    return;
  }
  if (target.nodeType !== 1) return;
  if (target.classList.contains('voice-player') && target.dataset.voice === source.dataset.voice) return;
  const media = ['AUDIO', 'VIDEO', 'IMG'].includes(target.tagName) && target.dataset.file === source.dataset.file;
  for (const attr of [...target.attributes]) if (!source.hasAttribute(attr.name) && !(media && attr.name === 'src')) target.removeAttribute(attr.name);
  for (const attr of source.attributes) if (target.getAttribute(attr.name) !== attr.value) target.setAttribute(attr.name, attr.value);
  if (media) return;
  const children = [...source.childNodes];
  for (let i = 0; i < children.length; i++) {
    if (target.childNodes[i]) morphNode(target.childNodes[i], children[i]);else target.appendChild(children[i].cloneNode(true));
  }
  while (target.childNodes.length > children.length) target.lastChild.remove();
}
function messageMenu(event, mid) {
  const m = state.messages.find(x => x.id === mid);
  if (!m) return;
  const menu = $('#message-menu');
  menu.innerHTML = __sferaText("<div class=\"quick-reactions\">{p0}</div><button data-action=\"reply\">\u21A9 \u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C</button><button data-action=\"forward\">\u2197 \u041F\u0435\u0440\u0435\u0441\u043B\u0430\u0442\u044C</button><button data-action=\"copy\">\u25A4 \u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442</button><button data-action=\"pin\">\u2311 {p1}</button>{p2}{p3}", ['👍', '❤️', '🔥', '😂', '🎉'].map(e => `<button data-quick="${e}">${e}</button>`).join(''), m.pinned ? __sferaText("\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C") : __sferaText("\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C"), m.sender === state.user.id && !m.poll ? __sferaText("<button data-action=\"edit\">\u270E \u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C</button>") : '', m.sender === state.user.id || current()?.owner === state.user.id ? __sferaText("<button data-action=\"delete\">\xD7 \u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443 \u0432\u0441\u0435\u0445</button>") : '');
  menu.hidden = false;
  menu.style.left = Math.min(event.clientX, innerWidth - 220) + 'px';
  menu.style.top = Math.max(10, Math.min(event.clientY, innerHeight - 330)) + 'px';
  $$('[data-quick]').forEach(e => e.onclick = guard(async () => {
    menu.hidden = true;
    await post('/messages/' + mid + '/reaction', {
      emoji: e.dataset.quick
    });
    await loadMessages();
  }));
  $$('[data-action]').forEach(e => e.onclick = guard(async () => {
    menu.hidden = true;
    const action = e.dataset.action;
    if (action === 'reply' || action === 'edit') {
      state.reply = action === 'reply' ? m : null;
      state.edit = action === 'edit' ? m : null;
      $('#reply-bar').hidden = false;
      $('#reply-bar').innerHTML = `<span><strong>${action === 'edit' ? __sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435") : esc(m.sender_name)}</strong> · ${esc(m.text.slice(0, 90) || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435"))}</span><button id="cancel-reply">×</button>`;
      $('#cancel-reply').onclick = clearReply;
      if (action === 'edit') $('#message-input').value = m.text;
      $('#message-input').focus();
    }
    if (action === 'copy') {
      await navigator.clipboard.writeText(m.text);
      toast(__sferaText("\u0422\u0435\u043A\u0441\u0442 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D"));
    }
    if (action === 'pin') {
      await post('/messages/' + mid + '/pin');
      await loadMessages();
    }
    if (action === 'delete') {
      modal(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435?"), __sferaText("<p class=\"modal-info\">\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u0441\u0447\u0435\u0437\u043D\u0435\u0442 \u0443 \u0432\u0441\u0435\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u044D\u0442\u043E\u0433\u043E \u0447\u0430\u0442\u0430.</p><div class=\"modal-actions\"><button class=\"danger-button\" id=\"confirm-delete\">\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443 \u0432\u0441\u0435\u0445</button></div>"));
      $('#confirm-delete').onclick = guard(async () => {
        await api('/messages/' + mid, {
          method: 'DELETE'
        });
        $('#modal').close();
        await loadMessages();
      });
    }
    if (action === 'forward') {
      modal(__sferaText("\u041F\u0435\u0440\u0435\u0441\u043B\u0430\u0442\u044C \u0432 \u0447\u0430\u0442"), state.chats.filter(c => c.kind !== 'channel' || c.owner === state.user.id).map(c => `<button class="user-result" data-forward-chat="${c.id}">${avatar(c.title, c.kind, c.peer?.online, c.peer?.avatar || c.avatar)}<strong>${esc(c.title)}</strong></button>`).join(''));
      $$('[data-forward-chat]').forEach(x => x.onclick = guard(async () => {
        await post('/chats/' + x.dataset.forwardChat + '/messages', {
          forward: mid
        });
        $('#modal').close();
        toast(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u043F\u0435\u0440\u0435\u0441\u043B\u0430\u043D\u043E"));
      }));
    }
  }));
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-menu]') && !e.target.closest('#message-menu')) $('#message-menu').hidden = true;
});
function clearReply() {
  state.reply = state.edit = null;
  $('#reply-bar').hidden = true;
}
$('#composer').onsubmit = guard(async e => {
  e.preventDefault();
  await sendMessage();
});
$('#message-input').onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey && (window.sferaUI?.device.enterSend || e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    guard(sendMessage)();
  }
};
$('#message-input').oninput = () => {
  const e = $('#message-input');
  e.style.height = 'auto';
  e.style.height = Math.min(e.scrollHeight, 140) + 'px';
  if (Date.now() - typingSent > 1800 && state.active && !current()?.system) {
    sendWS({
      type: 'typing',
      chat: state.active
    });
    typingSent = Date.now();
  }
  if (state.active) window.sferaUI?.saveDraft(state.active, e.value);
};
$('#attach').onclick = () => $('#file-input').click();
$('#file-input').onchange = guard(async () => {
  const file = $('#file-input').files[0];
  if (file) await upload(file);
  $('#file-input').value = '';
});
async function upload(file) {
  if (file.size > 50 * 1024 * 1024) throw Error('Максимальный размер файла — 50 МБ');
  const cid = state.active;
  $('#attachment-bar').hidden = false;
  $('#attachment-bar').textContent = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0444\u0430\u0439\u043B\u0430\u2026");
  try {
    const attachment = await api('/upload', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name || 'voice.webm')
      },
      body: file
    });
    if (cid !== state.active) return;
    state.attachment = attachment;
    $('#attachment-bar').innerHTML = `<span>📎 ${esc(attachment.name)} · ${bytes(attachment.size)}</span><button id="remove-attachment">×</button>`;
    $('#remove-attachment').onclick = () => {
      state.attachment = null;
      $('#attachment-bar').hidden = true;
    };
  } catch (e) {
    $('#attachment-bar').hidden = true;
    throw e;
  }
}
$('#message-list').ondragover = e => e.preventDefault();
$('#message-list').ondrop = guard(async e => {
  e.preventDefault();
  if (e.dataTransfer.files[0]) await upload(e.dataTransfer.files[0]);
});
$('#message-input').onpaste = guard(async e => {
  const file = [...e.clipboardData.items].find(x => x.kind === 'file');
  if (file) {
    e.preventDefault();
    await upload(file.getAsFile());
  }
});
$('#emoji-picker').innerHTML = ['😀', '😂', '🥰', '😍', '😎', '🥳', '🤔', '😮', '😢', '😴', '👍', '👎', '👋', '🙏', '💪', '❤️', '💚', '🔥', '✨', '🎉', '🚀', '☕', '🌿', '💻', '🐱', '🐶', '🦊', '🐻', '🌈', '⭐'].map(e => `<button data-insert="${e}" title="${e}">${e}</button>`).join('');
$('#emoji-button').onclick = () => $('#emoji-picker').hidden = !$('#emoji-picker').hidden;
$$('[data-insert]').forEach(e => e.onclick = () => {
  const input = $('#message-input');
  input.setRangeText(e.dataset.insert, input.selectionStart, input.selectionEnd, 'end');
  input.focus();
  $('#emoji-picker').hidden = true;
});
$('#composer-more').onclick = () => {
  modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440"), __sferaText("<div class=\"modal-info\">\u041C\u043E\u0436\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u043F\u0440\u043E\u0441, \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0432\u0438\u0434\u0435\u043E\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438 \u043D\u0430\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F.</div><button class=\"user-result\" id=\"new-poll\">\u25C9 \u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043E\u043F\u0440\u043E\u0441</button><button class=\"user-result\" id=\"record-video\">\u25A3 \u0417\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0432\u0438\u0434\u0435\u043E\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435</button><button class=\"user-result\" id=\"schedule-message\">\u25F7 \u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0437\u0436\u0435</button><button class=\"user-result\" id=\"show-scheduled\">\u25F7 \u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F</button>"));
  $('#new-poll').onclick = pollModal;
  $('#schedule-message').onclick = scheduleModal;
  $('#record-video').onclick = guard(async () => {
    $('#modal').close();
    await record(true);
  });
  $('#show-scheduled').onclick = guard(async () => {
    $('#modal').close();
    state.scheduled = !state.scheduled;
    $('#composer-status').textContent = state.scheduled ? __sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u043E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \xB7 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u0447\u0430\u0442 \u0434\u043B\u044F \u0432\u043E\u0437\u0432\u0440\u0430\u0442\u0430") : __sferaText("Enter \u2014 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C");
    await loadMessages(true);
  });
};
function pollModal() {
  modal(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043E\u043F\u0440\u043E\u0441"), __sferaText("<label>\u0412\u043E\u043F\u0440\u043E\u0441<input id=\"poll-question\" maxlength=\"200\" placeholder=\"\u0427\u0442\u043E \u043E\u0431\u0441\u0443\u0434\u0438\u043C?\"></label><label>\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0442\u0432\u0435\u0442\u0430, \u043A\u0430\u0436\u0434\u044B\u0439 \u0441 \u043D\u043E\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438<textarea id=\"poll-options\" rows=\"5\" placeholder=\"\u041F\u0435\u0440\u0432\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\n\u0412\u0442\u043E\u0440\u043E\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\"></textarea></label><p class=\"modal-info\">\u041E\u0442 2 \u0434\u043E 10 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432. \u0413\u043E\u043B\u043E\u0441\u0430 \u0432\u0438\u0434\u043D\u044B \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C.</p><div class=\"modal-actions\"><button id=\"send-poll\" class=\"primary\">\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u043F\u0440\u043E\u0441</button></div>"));
  $('#send-poll').onclick = guard(async () => {
    await sendMessage({
      poll: {
        question: $('#poll-question').value,
        options: $('#poll-options').value.split('\n').map(x => x.trim()).filter(Boolean)
      }
    });
    $('#modal').close();
  });
}
function scheduleModal() {
  if (!$('#message-input').value.trim() && !state.attachment) {
    toast(__sferaText("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 \u043F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u0435 \u0444\u0430\u0439\u043B"));
    return;
  }
  const date = new Date(Date.now() + 3600000);
  const local = new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  modal(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0437\u0436\u0435"), __sferaText("<label>\u0414\u0430\u0442\u0430 \u0438 \u0432\u0440\u0435\u043C\u044F \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435<input id=\"schedule-time\" type=\"datetime-local\" value=\"{p0}\"></label><p class=\"modal-info\">\u0421\u0435\u0440\u0432\u0435\u0440 \u0434\u043E\u043B\u0436\u0435\u043D \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0432 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F. \u0415\u0441\u043B\u0438 \u043E\u043D \u0431\u044B\u043B \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D, \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0440\u043E\u0438\u0437\u043E\u0439\u0434\u0451\u0442 \u043F\u043E\u0441\u043B\u0435 \u0437\u0430\u043F\u0443\u0441\u043A\u0430.</p><div class=\"modal-actions\"><button id=\"confirm-schedule\" class=\"primary\">\u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C</button></div>", local));
  $('#confirm-schedule').onclick = guard(async () => {
    await sendMessage({
      scheduled: new Date($('#schedule-time').value).getTime()
    });
    $('#modal').close();
  });
}
async function record(video = false) {
  if (recorder) {
    recorder.stop();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) throw Error('Для записи нужен HTTPS или локальный сервер');
  const cid = state.active;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video
  });
  const mime = video ? 'video/webm' : 'audio/webm';
  const chunks = [];
  const rec = new MediaRecorder(stream, MediaRecorder.isTypeSupported(mime) ? {
    mimeType: mime
  } : {});
  recorder = rec;
  rec.ondataavailable = e => chunks.push(e.data);
  const timeout = setTimeout(() => {
    if (rec.state === 'recording') rec.stop();
  }, 180000);
  rec.onstop = guard(async () => {
    clearTimeout(timeout);
    stream.getTracks().forEach(t => t.stop());
    recorder = null;
    $('#record-button').classList.remove('recording');
    $('#composer-status').textContent = __sferaText("Enter \u2014 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \xB7 Shift + Enter \u2014 \u043D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430");
    if (cid !== state.active) {
      toast(__sferaText("\u0417\u0430\u043F\u0438\u0441\u044C \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430: \u0432\u044B\u0431\u0440\u0430\u043D \u0434\u0440\u0443\u0433\u043E\u0439 \u0447\u0430\u0442"));
      return;
    }
    await upload(new File(chunks, video ? __sferaText("\u0412\u0438\u0434\u0435\u043E\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.webm") : __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.webm"), {
      type: rec.mimeType
    }));
    toast(__sferaText("\u0417\u0430\u043F\u0438\u0441\u044C \u0433\u043E\u0442\u043E\u0432\u0430. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C\xBB."));
  });
  rec.start();
  $('#record-button').classList.add('recording');
  $('#composer-status').textContent = (video ? __sferaText("\u0418\u0434\u0451\u0442 \u0437\u0430\u043F\u0438\u0441\u044C \u0432\u0438\u0434\u0435\u043E") : __sferaText("\u0418\u0434\u0451\u0442 \u0437\u0430\u043F\u0438\u0441\u044C \u0433\u043E\u043B\u043E\u0441\u0430")) + __sferaText(" \xB7 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D, \u0447\u0442\u043E\u0431\u044B \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u0442\u044C");
}
$('#record-button').onclick = guard(() => record(false));
$('#search-messages-button').onclick = () => {
  $('#message-search').hidden = false;
  $('#message-query').focus();
};
let searchTimer;
$('#message-query').oninput = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(guard(async () => {
    state.search = $('#message-query').value;
    await loadMessages(true);
  }), 250);
};
$('#search-close').onclick = guard(async () => {
  $('#message-search').hidden = true;
  state.search = '';
  await loadMessages(true);
});
function newChat(kind = 'direct') {
  const selected = new Map();
  modal(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440"), __sferaText("<div class=\"segmented\"><button data-kind=\"direct\" class=\"{p0}\">\u041B\u0438\u0447\u043D\u044B\u0439</button><button data-kind=\"group\" class=\"{p1}\">\u0413\u0440\u0443\u043F\u043F\u0430</button><button data-kind=\"channel\" class=\"{p2}\">\u041A\u0430\u043D\u0430\u043B</button></div>{p3}<input class=\"modal-wide-input\" id=\"user-search\" placeholder=\"\u041D\u0430\u0439\u0442\u0438 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u043F\u043E @username\" autocomplete=\"off\"><div id=\"selected-users\" class=\"selected-users\"></div><div id=\"user-results\" class=\"modal-info\">\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430. \u0414\u0440\u0443\u0433\u043E\u0439 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u043D\u0430 \u044D\u0442\u043E\u043C \u0441\u0435\u0440\u0432\u0435\u0440\u0435.</div>{p4}", kind === 'direct' ? 'selected' : '', kind === 'group' ? 'selected' : '', kind === 'channel' ? 'selected' : '', kind !== 'direct' ? __sferaText("<label>\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435<input id=\"new-title\" maxlength=\"100\" placeholder=\"\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u043F\u0440\u043E\u0435\u043A\u0442\u0430\"></label>") : '', kind !== 'direct' ? __sferaText("<div class=\"modal-actions\"><button class=\"primary\" id=\"create-chat\">\u0421\u043E\u0437\u0434\u0430\u0442\u044C</button></div>") : ''));
  $$('[data-kind]').forEach(e => e.onclick = () => newChat(e.dataset.kind));
  userSearch($('#user-search'), $('#user-results'), guard(async u => {
    if (kind === 'direct') {
      const c = await post('/chats', {
        kind,
        members: [u.id]
      });
      await post('/contacts', {
        id: u.id
      });
      $('#modal').close();
      await refreshChats();
      await selectChat(c.id);
    } else {
      selected.has(u.id) ? selected.delete(u.id) : selected.set(u.id, u);
      $('#selected-users').innerHTML = [...selected.values()].map(u => `<span class="chip">${esc(u.name)}</span>`).join('');
    }
  }));
  if ($('#create-chat')) $('#create-chat').onclick = guard(async () => {
    const c = await post('/chats', {
      kind,
      title: $('#new-title').value,
      members: [...selected.keys()]
    });
    $('#modal').close();
    await refreshChats();
    await selectChat(c.id);
  });
  $('#user-search').focus();
}
// A directory query belongs to one account, mode and input revision; stale responses never repaint another search.
window.sferaUsernames = {
  normalize: value => String(value || '').trim().replace(/^@/, ''),
  valid: value => /^[a-z][a-z0-9_]{3,30}[a-z0-9]$/i.test(value),
  registryAvailable: () => !window.sferaNetwork?.strict() && !window.sferaNetwork?.offlineAutomatic,
  directory() {
    let key = '',
      timer,
      controller,
      current = null,
      data = null,
      error = '',
      pending = false;
    function paint() {
      if (!current?.host.isConnected) return;
      const {
        host,
        uid,
        exclude,
        choose
      } = current;
      if (uid !== state.user?.id) return;
      const C = UIComponents;
      host.replaceChildren();
      host.setAttribute('aria-live', 'polite');
      if (!current.query) return;
      host.append(C.el('h3', 'ui-group-title', __sferaText("\u041F\u043E\u0438\u0441\u043A \u043B\u044E\u0434\u0435\u0439")));
      if (!sferaUsernames.registryAvailable()) {
        host.append(C.el('p', 'ui-group-hint', __sferaText("\u0413\u043B\u043E\u0431\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0438\u0441\u043A \u043D\u0438\u043A\u043D\u0435\u0439\u043C\u043E\u0432 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043F\u0440\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u043A \u0440\u0435\u0435\u0441\u0442\u0440\u0443 \u0432 Centralized \u0438\u043B\u0438 Automatic. \u0412 Decentralized \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438 \u0441\u0432\u0435\u0440\u043A\u0443 fingerprint.")));
        return;
      }
      if (current.query.length < 2) {
        host.append(C.el('p', 'ui-group-hint', __sferaText("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043C\u0438\u043D\u0438\u043C\u0443\u043C \u0434\u0432\u0430 \u0441\u0438\u043C\u0432\u043E\u043B\u0430")));
        return;
      }
      if (pending) {
        host.append(C.el('p', 'ui-group-hint', __sferaText("\u0418\u0449\u0435\u043C \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u044B\u2026")));
        return;
      }
      if (error) {
        host.append(C.el('p', 'ui-group-hint', __sferaText("\u041F\u043E\u0438\u0441\u043A \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D: ") + error), C.row({
          label: __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A"),
          icon: 'refresh',
          action: () => {
            key = '';
            show(current.query, host, {
              exclude,
              choose
            });
          }
        }));
        return;
      }
      const rows = (data || []).filter(u => !exclude.includes(u.id));
      for (const u of rows) {
        const row = C.el('div', 'contact-entry'),
          person = C.button(__sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C: ") + u.name, () => choose ? choose(u) : sferaProfiles.open(u.id), 'contact-person'),
          image = C.el('span'),
          copy = C.el('span', 'contact-copy');
        row.dataset.directoryUser = u.id;
        image.innerHTML = avatar(u.name, null, u.online, u.avatar);
        copy.append(C.el('strong', null, u.name), C.el('span', null, u.username ? '@' + u.username : __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u043D\u0435 \u0437\u0430\u0434\u0430\u043D")));
        person.append(image, copy);
        row.append(person);
        if (!choose) {
          const chat = C.button(__sferaText("\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C: ") + u.name, async () => {
            const c = await post('/chats', {
              kind: 'direct',
              members: [u.id]
            });
            await window.sferaContacts?.close();
            await window.sferaProfiles?.close();
            await refreshChats();
            await selectChat(c.id);
          }, 'icon-button');
          chat.append(C.glyph('chat'));
          row.append(chat);
        }
        host.append(row);
      }
      if (!rows.length) host.append(C.el('p', 'ui-group-hint', exclude.length ? __sferaText("\u0414\u0440\u0443\u0433\u0438\u0445 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u043E\u0432 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E") : __sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442\u044B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B")));
    }
    function show(value, host, {
      exclude = [],
      choose
    } = {}) {
      const query = sferaUsernames.normalize(value),
        uid = state.user?.id,
        next = JSON.stringify([uid, query.toLowerCase(), sferaUsernames.registryAvailable()]);
      current = {
        host,
        query,
        uid,
        exclude,
        choose
      };
      if (next === key) {
        paint();
        return;
      }
      key = next;
      clearTimeout(timer);
      controller?.abort();
      controller = null;
      data = null;
      error = '';
      pending = query.length >= 2 && sferaUsernames.registryAvailable();
      paint();
      if (!pending) return;
      const expected = key;
      timer = setTimeout(async () => {
        controller = new AbortController();
        try {
          const users = await api('/users?q=' + encodeURIComponent(value), {
            signal: controller.signal
          });
          if (key !== expected || uid !== state.user?.id) return;
          data = users;
          error = '';
        } catch (e) {
          if (key !== expected || uid !== state.user?.id) return;
          error = __sferaError(e.message);
        } finally {
          if (key === expected) {
            pending = false;
            paint();
          }
        }
      }, 250);
    }
    return {
      show,
      clear() {
        key = '';
        current = null;
        clearTimeout(timer);
        controller?.abort();
      }
    };
  }
};
function userSearch(input, result, choose) {
  const directory = sferaUsernames.directory();
  input.oninput = () => directory.show(input.value, result, {
    choose
  });
  input.oninput();
}
$('#new-chat').onclick = () => newChat();
$('#welcome-new').onclick = () => newChat();
async function contacts() {
  const users = await api('/contacts');
  modal(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), __sferaText("<input id=\"contact-search\" class=\"modal-wide-input\" placeholder=\"\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E @username\"><div id=\"contact-results\"></div><div id=\"contacts-list\">{p0}</div>", users.length ? users.map(u => `<div class="user-result">${avatar(u.name, null, u.online, u.avatar)}<button class="details" data-open-contact="${u.id}"><strong>${esc(u.name)}</strong><small>@${esc(u.username)}</small></button><button class="secondary" data-block="${u.id}">${u.blocked ? __sferaText("\u0420\u0430\u0437\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C") : __sferaText("\u0411\u043B\u043E\u043A")}</button></div>`).join('') : __sferaText("<p class=\"modal-info\">\u041D\u0430\u0439\u0434\u0438\u0442\u0435 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0430 \u043F\u043E \u0438\u043C\u0435\u043D\u0438 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F.</p>")));
  userSearch($('#contact-search'), $('#contact-results'), guard(async u => {
    await post('/contacts', {
      id: u.id
    });
    await contacts();
  }));
  $$('[data-open-contact]').forEach(e => e.onclick = guard(async () => {
    const c = await post('/chats', {
      kind: 'direct',
      members: [e.dataset.openContact]
    });
    $('#modal').close();
    await refreshChats();
    await selectChat(c.id);
  }));
  $$('[data-block]').forEach(e => e.onclick = guard(async () => {
    await post('/block', {
      id: e.dataset.block,
      blocked: !users.find(u => u.id === e.dataset.block).blocked
    });
    await contacts();
  }));
}
function profile() {
  const c = current();
  if (!c) return;
  modal(__sferaText("\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u043E \u0447\u0430\u0442\u0435"), __sferaText("<div class=\"profile-header\">{p0}<h3>{p1}</h3><p>{p2}</p>{p3}</div><div class=\"settings-row\">\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F<button class=\"secondary\" id=\"chat-mute\">{p4}</button></div><div class=\"settings-row\">\u0412 \u0441\u043F\u0438\u0441\u043A\u0435 \u0447\u0430\u0442\u043E\u0432<button class=\"secondary\" id=\"chat-pin\">{p5}</button></div><div class=\"settings-row\">\u0410\u0440\u0445\u0438\u0432<button class=\"secondary\" id=\"chat-archive\">{p6}</button></div>{p7}", avatar(c.title, c.kind, c.peer?.online, c.peer?.avatar || c.avatar), esc(c.title), c.peer ? '@' + esc(c.peer.username) : c.members.length + __sferaText(" \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432"), c.peer?.bio ? `<p>${esc(c.peer.bio)}</p>` : '', c.muted ? __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C") : __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C"), c.pinned ? __sferaText("\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C") : __sferaText("\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C"), c.archived ? __sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0438\u0437 \u0430\u0440\u0445\u0438\u0432\u0430") : __sferaText("\u0412 \u0430\u0440\u0445\u0438\u0432"), ['group', 'channel'].includes(c.kind) ? __sferaText("<h3 style=\"font-size:13px;margin:24px 0 10px\">\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438</h3>{p0}{p1}", c.members.map(u => `<div class="user-result">${avatar(u.name, null, u.online, u.avatar)}<span class="details"><strong>${esc(u.name)}</strong><small>@${esc(u.username)} ${u.id === c.owner ? __sferaText("\xB7 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446") : ''}</small></span>${c.owner === state.user.id && u.id !== c.owner ? __sferaText("<button class=\"secondary\" data-remove-member=\"{p0}\">\u0423\u0431\u0440\u0430\u0442\u044C</button>", u.id) : ''}</div>`).join(''), c.owner === state.user.id ? __sferaText("<button id=\"add-member\" class=\"secondary\">\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430</button><button id=\"rename-chat\" class=\"secondary\" style=\"margin-left:6px\">\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435</button>") : __sferaText("<button id=\"leave-chat\" class=\"danger-button\">\u041F\u043E\u043A\u0438\u043D\u0443\u0442\u044C \u0447\u0430\u0442</button>")) : ''));
  for (const [element, key] of [['chat-mute', 'muted'], ['chat-pin', 'pinned'], ['chat-archive', 'archived']]) $('#' + element).onclick = guard(async () => {
    await UIComponents.chatPreference(c,key,!c[key]);
    profile();
  });
  if ($('#add-member')) $('#add-member').onclick = () => {
    modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430"), __sferaText("<input id=\"member-search\" class=\"modal-wide-input\" placeholder=\"\u041F\u043E\u0438\u0441\u043A \u043F\u043E @username\"><div id=\"member-results\"></div>"));
    userSearch($('#member-search'), $('#member-results'), guard(async u => {
      await post('/chats/' + c.id + '/members', {
        id: u.id
      });
      await refreshChats();
      profile();
    }));
  };
  if ($('#rename-chat')) $('#rename-chat').onclick = () => {
    modal(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0447\u0430\u0442\u0430"), __sferaText("<label>\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435<input id=\"rename-title\" maxlength=\"100\" value=\"{p0}\"></label><button id=\"save-title\" class=\"primary\">\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C</button>", esc(c.title)));
    $('#save-title').onclick = guard(async () => {
      await api('/chats/' + c.id, {
        method: 'PATCH',
        body: {
          title: $('#rename-title').value
        }
      });
      await refreshChats();
      profile();
    });
  };
  $$('[data-remove-member]').forEach(e => e.onclick = guard(async () => {
    await api('/chats/' + c.id + '/members?id=' + e.dataset.removeMember, {
      method: 'DELETE'
    });
    await refreshChats();
    profile();
  }));
  if ($('#leave-chat')) $('#leave-chat').onclick = guard(async () => {
    await api('/chats/' + c.id + '/members', {
      method: 'DELETE'
    });
    $('#modal').close();
    await refreshChats();
  });
}
$('#chat-profile').onclick = $('#chat-more').onclick = profile;
function settings() {
  window.sferaUI?.openSettings();
}
$('#settings-button').onclick = $('#my-avatar').onclick = settings;
document.body.classList.toggle('light', localStorage.getItem('sfera.theme') === 'light');
$('#theme-button').onclick = () => {
  const light = document.body.classList.toggle('light');
  localStorage.setItem('sfera.theme', light ? 'light' : 'dark');
};
document.addEventListener('keydown', e => {
  const shortcut = window.sferaUI?.device.searchShortcut || 'Ctrl + K';
  if (!e.shiftKey && (shortcut.startsWith('Ctrl') && (e.ctrlKey || e.metaKey) && !e.altKey || shortcut.startsWith('Alt') && e.altKey && !e.ctrlKey) && e.key.toLowerCase() === shortcut.at(-1).toLowerCase()) {
    e.preventDefault();
    window.tamosDiscovery?.open();
  }
  if (e.key === 'Escape') {
    $('#message-menu').hidden = $('#emoji-picker').hidden = true;
  }
});
window.addEventListener('focus', () => {
  if (state.active && state.user) guard(async () => {
    await window.sferaReadVisible?.();
  })();
});
async function makePeer(call, video) {
  if (!navigator.mediaDevices) throw Error('Для звонков требуется HTTPS или локальный сервер');
  const config = window.sferaNetwork?.peerMode() ? await sferaNetwork.rpc('ice-get') : await api('/me');
  state.iceServers = config.iceServers;
  call.credentialsExpiresAt = config.credentialsExpiresAt;
  if (state.call !== call) return;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video
  });
  if (state.call !== call) {
    stream.getTracks().forEach(t => t.stop());
    return;
  }
  call.stream = stream;
  window.SferaAndroid?.activeCall(true, video);
  $('#local-video').srcObject = stream;
  const pc = new RTCPeerConnection({
    iceServers: state.iceServers,
    iceTransportPolicy: config.iceTransportPolicy || 'all'
  });
  call.pc = pc;
  for (const track of stream.getTracks()) pc.addTrack(track, stream);
  pc.onicecandidate = e => {
    if (e.candidate) sendWS({
      type: 'signal',
      chat: call.chat,
      to: call.peer,
      action: 'ice',
      payload: e.candidate
    });
  };
  pc.ontrack = e => {
    $('#remote-video').srcObject = e.streams[0];
    $('#call-avatar').hidden = !!e.streams[0]?.getVideoTracks().length;
    $('#remote-video').play().catch(() => {});
  };
  pc.onconnectionstatechange = () => {
    if (state.call !== call) return;
    $('#call-status').textContent = pc.connectionState === 'connected' ? __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E") : pc.connectionState === 'failed' ? __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u044C\u0441\u044F. \u0414\u043B\u044F \u044D\u0442\u043E\u0439 \u0441\u0435\u0442\u0438 \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0442\u0440\u0435\u0431\u043E\u0432\u0430\u0442\u044C\u0441\u044F TURN.") : __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435\u2026");
    if (pc.connectionState === 'failed') setTimeout(() => {
      if (state.call === call) endCall();
    }, 4000);
  };
}
function callUI(name, incoming = false) {
  window.sferaUI?.recordCall(name, incoming);
  $('#call-name').textContent = name;
  $('#call-status').textContent = incoming ? __sferaText("\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0439 \u0437\u0432\u043E\u043D\u043E\u043A") : __sferaText("\u0412\u044B\u0437\u043E\u0432\u2026");
  $('#accept-call').hidden = !incoming;
  $('#call-avatar').hidden = false;
  $('#local-video').srcObject = $('#remote-video').srcObject = null;
  $('#toggle-mic').classList.remove('recording');
  if (!$('#call-dialog').open) $('#call-dialog').showModal();
  window.sferaCallSurface?.refresh();
  window.sferaMedia?.callSound(incoming ? 'incoming' : 'outgoing').catch(() => {});
}
async function beginCall(video) {
  const c = current();
  if (!c?.peer) return;
  if (c.peer.ai) throw Error(__sferaText('Звонки с ИИ пока недоступны'));
  if (state.call) throw Error('Сначала завершите текущий звонок');
  if (!window.sferaNetwork?.peerMode() && state.ws?.readyState !== WebSocket.OPEN) throw Error('Нет связи с сервером');
  if (window.sferaNetwork?.peerMode()) await sferaNetwork.rpc('call-ready', {
    peer: c.peer.id,
    chat: c.id
  });
  const call = {
    chat: c.id,
    peer: c.peer.id,
    ice: [],
    video
  };
  state.call = call;
  callUI(c.title);
  try {
    await makePeer(call, video);
    if (state.call !== call) return;
    await call.pc.setLocalDescription(await call.pc.createOffer());
    sendWS({
      type: 'signal',
      chat: c.id,
      to: call.peer,
      action: 'offer',
      payload: call.pc.localDescription,
      video
    });
    $('#call-status').textContent = __sferaText("\u0412\u044B\u0437\u043E\u0432\u2026");
    call.timeout = setTimeout(() => {
      if (state.call === call && call.pc.connectionState !== 'connected') {
        toast(__sferaText("\u0421\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B"));
        endCall();
      }
    }, 45000);
  } catch (e) {
    endCall();
    throw e;
  }
}
async function signal(data) {
  if (data.action === 'offer') {
    if (state.call) {
      sendWS({
        type: 'signal',
        chat: data.chat,
        to: data.from,
        action: 'busy'
      });
      return;
    }
    const call = {
      chat: data.chat,
      peer: data.from,
      callId: data.callId,
      incoming: true,
      answered: false,
      callerInfo: {name: data.name || '', username: data.username || '', ...(typeof data.avatar === 'string' ? {avatar: data.avatar} : {})},
      offer: data.payload,
      ice: [],
      video: data.video
    };
    state.call = call;
    callUI(data.name, true);
    call.timeout = setTimeout(() => {
      if (state.call === call) endCall();
    }, 45000);
    $('#accept-call').onclick = guard(async () => {
      if (state.call !== call || call.answered) return;
      call.answered = true;
      window.sferaMedia?.stopSound();
      clearTimeout(call.timeout);
      $('#accept-call').hidden = true;
      window.sferaCallSurface?.refresh();
      $('#call-status').textContent = __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435\u2026");
      try {
        await makePeer(call, data.video);
        if (state.call !== call) return;
        await call.pc.setRemoteDescription(call.offer);
        for (const ice of call.ice) await call.pc.addIceCandidate(ice);
        call.ice = [];
        await call.pc.setLocalDescription(await call.pc.createAnswer());
        sendWS({
          type: 'signal',
          chat: call.chat,
          to: call.peer,
          action: 'answer',
          payload: call.pc.localDescription
        });
      } catch (e) {
        endCall();
        throw e;
      }
    });
    return;
  }
  const call = state.call;
  if (!call || call.chat !== data.chat || call.peer !== data.from) return;
  if (data.action === 'answer') {
    window.sferaMedia?.stopSound();
    clearTimeout(call.timeout);
    await call.pc.setRemoteDescription(data.payload);
    for (const ice of call.ice) await call.pc.addIceCandidate(ice);
    call.ice = [];
  }
  if (data.action === 'ice') {
    if (call.pc?.remoteDescription) await call.pc.addIceCandidate(data.payload);else call.ice.push(data.payload);
  }
  if (['hangup', 'busy', 'offline'].includes(data.action)) {
    toast(data.action === 'busy' ? __sferaText("\u0421\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A \u0437\u0430\u043D\u044F\u0442") : data.action === 'offline' ? __sferaText("\u0421\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A \u043D\u0435 \u0432 \u0441\u0435\u0442\u0438") : __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"));
    endCall(false);
  }
}
function endCall(notify = true) {
  window.SferaAndroid?.stopScreen();
  window.SferaAndroid?.activeCall(false, false);
  window.sferaMedia?.stopSound();
  const call = state.call;
  if (call) {
    window.sferaUI?.finishCall(call);
    if (notify) sendWS({
      type: 'signal',
      chat: call.chat,
      to: call.peer,
      action: call.incoming && !call.answered && !window.sferaNetwork?.peerMode() ? 'busy' : 'hangup'
    });
    clearTimeout(call.timeout);
    call.pc?.close();
    call.stream?.getTracks().forEach(t => t.stop());
    call.screen?.getTracks().forEach(t => t.stop());
    state.call = null;
  }
  if ($('#call-dialog').open) $('#call-dialog').close();
  $('#local-video').srcObject = $('#remote-video').srcObject = null;
}
$('#voice-call').onclick = guard(() => beginCall(false));
$('#video-call').onclick = guard(() => beginCall(true));
$('#hangup').onclick = () => endCall();
$('#call-dialog').oncancel = () => endCall();
$('#toggle-mic').onclick = () => {
  const tracks = state.call?.stream?.getAudioTracks();
  if (tracks?.length) {
    tracks.forEach(t => t.enabled = !t.enabled);
    $('#toggle-mic').classList.toggle('recording', !tracks[0].enabled);
  }
};
$('#share-screen').onclick = guard(async () => {
  const call = state.call;
  if (!call?.pc || call.pc.connectionState !== 'connected') throw Error('Сначала дождитесь соединения');
  const sender = call.pc.getSenders().find(s => s.track?.kind === 'video');
  if (!sender) throw Error('Показ экрана доступен во время видеозвонка');
  if (call.screen) throw Error('Экран уже транслируется');
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: true,
    audio: false
  });
  if (state.call !== call) {
    stream.getTracks().forEach(t => t.stop());
    return;
  }
  call.screen = stream;
  const old = sender.track;
  await sender.replaceTrack(stream.getVideoTracks()[0]);
  $('#local-video').srcObject = stream;
  stream.getVideoTracks()[0].onended = () => {
    if (state.call === call) {
      sender.replaceTrack(old);
      $('#local-video').srcObject = call.stream;
      call.screen = null;
    }
  };
});
