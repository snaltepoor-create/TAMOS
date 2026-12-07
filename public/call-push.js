// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const oldMake = makePeer;
  makePeer = async function (call, ...args) {
    if (!call.offer) call.callId = call.callId || crypto.randomUUID();
    return oldMake(call, ...args);
  };
  const finished = new Set();
  function remember(id) {
    if (!id) return;
    finished.add(id);
    if (finished.size > 128) finished.delete(finished.values().next().value);
  }
  const oldEnd = endCall;
  endCall = function (...args) {
    remember(state.call?.callId);
    return oldEnd(...args);
  };
  const oldSend = sendWS;
  sendWS = function (data) {
    const c = state.call;
    if (data.type === 'signal' && !data.callId && c?.callId && data.chat === c.chat && data.to === c.peer) data = {
      ...data,
      callId: c.callId
    };
    return oldSend(data);
  };
  const oldSignal = signal;
  signal = async function (data) {
    if (data.callId && ['hangup', 'busy', 'offline'].includes(data.action)) remember(data.callId);
    if (data.action === 'offer') {
      if (data.callId && (finished.has(data.callId) || state.call?.callId === data.callId)) return;
      if (state.call) {
        oldSend({
          type: 'signal',
          chat: data.chat,
          to: data.from,
          callId: data.callId,
          action: 'busy'
        });
        return;
      }
      // The base handler creates the incoming call synchronously. Assign its ID before
      // another WebSocket event (or a pending-call response) can observe it.
      const result = oldSignal(data);
      if (data.callId && state.call) state.call.callId = data.callId;
      return result;
    }
    if (data.callId && state.call?.callId !== data.callId) return;
    return oldSignal(data);
  };
  let pendingRequest = null;
  async function pending() {
    if (window.sferaNetwork?.strict()) return;
    if (!state.user || state.call || pendingRequest) return;
    const owner = state.user.id,
      request = {};
    pendingRequest = request;
    try {
      const list = await api('/calls/pending');
      if (state.user?.id !== owner || state.call) return;
      const c = list.find(c => !finished.has(c.id));
      if (c) await signal({
        action: 'offer',
        callId: c.id,
        chat: c.chat,
        from: c.caller,
        name: c.name,
        username: c.username,
        avatar: c.avatar,
        video: c.video,
        payload: c.offer
      });
    } finally {
      if (pendingRequest === request) pendingRequest = null;
    }
  }
  const oldConnect = connect;
  connect = function (...args) {
    const result = oldConnect(...args),
      ws = state.ws;
    ws?.addEventListener('message', guard(async e => {
      if (ws !== state.ws || !state.user) return;
      const data = JSON.parse(e.data);
      if (data.type === 'ready') await pending();
      if (data.type === 'call-status' && data.state === 'accepted' && state.call?.offer && state.call.callId === data.callId) {
        const call = state.call,
          status = await api('/calls/' + data.callId);
        if (state.call === call && !status.acceptedHere) endCall(false);
      }
      if (data.type === 'call-status' && ['ended', 'declined', 'missed'].includes(data.state)) {
        remember(data.callId);
        if (state.call?.callId === data.callId) {
          toast(data.state === 'declined' ? __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D") : data.state === 'missed' ? __sferaText("\u041D\u0435\u0442 \u043E\u0442\u0432\u0435\u0442\u0430") : __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"));
          endCall(false);
        }
      }
    }));
    return result;
  };
  setInterval(() => {
    const c = state.call;
    if (c?.callId && c.pc?.connectionState === 'connected') sendWS({
      type: 'signal',
      chat: c.chat,
      to: c.peer,
      action: 'heartbeat'
    });
  }, 30000);
  window.sferaCallPush = {
    pending,
    async answer(id) {
      const until = Date.now() + 10000;
      while (state.ws?.readyState !== WebSocket.OPEN && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 100));
      if (state.ws?.readyState !== WebSocket.OPEN) throw Error('Нет подключения. Повторите ответ на звонок.');
      const c = await api('/calls/' + id);
      if (c.state !== 'ringing') {
        toast(__sferaText("\u042D\u0442\u043E\u0442 \u0437\u0432\u043E\u043D\u043E\u043A \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D \u0438\u043B\u0438 \u043F\u0440\u0438\u043D\u044F\u0442"));
        return;
      }
      if (!state.call) await signal({
        action: 'offer',
        callId: c.id,
        chat: c.chat,
        from: c.caller,
        name: c.name,
        username: c.username,
        avatar: c.avatar,
        video: c.video,
        payload: c.offer
      });
      if (state.call?.callId === id) $('#accept-call').click();
    }
  };
})();
