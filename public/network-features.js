// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const N = sferaNetwork,
    C = UIComponents;
  const oldSend = sendWS;
  let sending = Promise.resolve(),
    receiving = false,
    again = false,
    policyAt = 0;
  // Signaling is ephemeral and serialized, separate from the SAME user Outbox.
  // ICE gathered before offer is sent waits locally until the offer is committed.
  sendWS = function (data) {
    if (!N.peerMode() || data.type !== 'signal') return oldSend(data);
    const c = state.call;
    if (!data.callId) data = {
      ...data,
      callId: c?.callId
    };
    if (!data.callId) return false;
    if (data.action === 'ice' && c && (c.p2pDescriptionPending || !c.p2pOfferSent && !c.offer)) {
      (c.p2pEarlyIce ??= []).push(data);
      if (c.p2pEarlyIce.length > 128) {
        c.p2pEarlyIce = [];
        toast(__sferaText("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E ICE candidates"));
        endCall(false);
      }
      return true;
    }
    let action = data.action;
    if (action === 'hangup' && c?.pc?.connectionState !== 'connected') action = c?.offer ? 'decline' : 'cancel';
    const created = Date.now(),
      owner = state.user?.id,
      value = {
        id: crypto.randomUUID(),
        peer: data.to,
        chat: data.chat,
        signal: {
          callId: data.callId,
          action,
          created,
          expires: created + 60000,
          video: !!data.video,
          payload: data.payload?.toJSON?.() ?? data.payload ?? null
        }
      };
    sending = sending.catch(() => {}).then(async () => {
      if (owner !== state.user?.id || !N.peerMode()) return;
      try {
        await N.rpc('signal', value);
      } catch (e) {
        if (state.call?.callId === data.callId && !['hangup', 'decline', 'cancel', 'busy'].includes(action)) {
          state.call.endReason = __sferaText("\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0432\u043E\u043D\u043A\u0430: ") + (__sferaError(e.message) || e.code || __sferaText("\u043D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438"));
          toast(state.call.endReason);
          endCall(false);
        }
        throw e;
      }
    });
    sending.catch(() => {});
    if (['offer', 'answer', 'restart', 'restart-answer'].includes(data.action) && c) {
      if (data.action === 'offer') c.p2pOfferSent = true;
      c.p2pDescriptionPending = false;
      const pending = c.p2pEarlyIce || [];
      c.p2pEarlyIce = [];
      for (const candidate of pending) sendWS(candidate);
    }
    return true;
  };
  const eventQueues = new Map();
  async function processSignal(data, owner) {
    if (owner !== state.user?.id || !N.peerMode()) return;
    if (data.room) {
      await window.sferaCommunityCalls?.receive(data);
      return;
    }
    if (data.action === 'answer-request' && state.call?.conference) {
      await window.sferaCommunityCalls?.answerRequest(data);
      return;
    }
    if (data.action === 'answer-request') {
      if (state.call?.callId === data.callId && !$('#accept-call').hidden) $('#accept-call').click();
      return;
    }
    if (data.action === 'offer' && state.call && state.call.callId !== data.callId) {
      sendWS({
        type: 'signal',
        to: data.from,
        chat: data.chat,
        callId: data.callId,
        action: 'busy'
      });
      return;
    }
    if (data.action !== 'offer' && state.call?.callId !== data.callId) return;
    const reason = {
      decline: __sferaText("\u0412\u044B\u0437\u043E\u0432 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D"),
      cancel: __sferaText("\u0412\u044B\u0437\u043E\u0432 \u043E\u0442\u043C\u0435\u043D\u0451\u043D"),
      busy: __sferaText("\u0421\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A \u0437\u0430\u043D\u044F\u0442"),
      hangup: __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D")
    }[data.action];
    if (reason && state.call) state.call.endReason = reason;
    if (['decline', 'cancel'].includes(data.action)) data.action = 'hangup';
    await signal(data);
    if (state.call?.callId === data.callId && data.fromDevice) state.call.peerDevice = data.fromDevice;
    if (data.action === 'offer' && data.nativeAnswer && state.call?.callId === data.callId && !$('#accept-call').hidden) $('#accept-call').click();
  }
  async function receive() {
    await N.ready;
    if (receiving) {
      again = true;
      return;
    }
    if (!N.peerMode() || N.stage < 7 || !state.user) return;
    receiving = true;
    const owner = state.user.id;
    try {
      const call = state.call;
      if (call && Date.now() - policyAt >= 1000 && (call.conference || call.p2pOfferSent || call.offer?.transport === 'p2p')) {
        policyAt = Date.now();
        try {
          const check = await N.rpc('devices', call.conference ? {
            op: 'call-check',
            card: call.room
          } : {
            op: 'call-check',
            user: call.peer,
            chat: call.chat,
            ...(call.peerDevice ? {
              device: call.peerDevice
            } : {})
          });
          if (state.call === call && !check.allowed && ['DEVICE_REVOKED', 'UNVERIFIED_PEER', 'PEER_KEY_MISMATCH', 'CONFERENCE_REJECTED'].includes(check.code)) {
            call.endReason = __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0438\u043B\u0438 \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u0432 \u0437\u0432\u043E\u043D\u043A\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E");
            if (call.conference) await sferaCommunityCalls.finish(false);else endCall(false);
            return;
          }
        } catch (e) {
          if (e.code === 'DEVICE_REVOKED' && state.call === call) endCall(false);
        }
      }
      for (const data of await N.rpc('signal-events')) {
        if (owner !== state.user?.id || !N.peerMode()) break;
        // Native authentication is already complete. Keep SDP/ICE order per pair;
        // slow work for one RTC peer must not block another peer's terminal event.
        const key = owner + ':' + data.callId + ':' + data.from + ':' + (data.fromDevice || ''),
          previous = eventQueues.get(key) || Promise.resolve();
        const next = previous.catch(() => {}).then(() => processSignal(data, owner));
        eventQueues.set(key, next);
        next.catch(e => console.warn('Sfera call event:', e.code || e.name)).finally(() => {
          if (eventQueues.get(key) === next) eventQueues.delete(key);
        });
      }
    } finally {
      receiving = false;
      if (again) {
        again = false;
        queueMicrotask(() => receive().catch(() => {}));
      }
    }
  }
  window.sferaNetworkEvents?.subscribe(() => receive().catch(() => {}));
  window.addEventListener('sfera-network-change', () => receive().catch(() => {}));
  setInterval(() => receive().catch(() => {}), 3000);
  async function settings() {
    const groups = [];
    const chat = document.createElement('select');
    chat.setAttribute('aria-label', __sferaText("P2P-\u0433\u0440\u0443\u043F\u043F\u0430"));
    for (const c of state.chats.filter(c => c.kind === 'group')) {
      const o = document.createElement('option');
      o.value = c.id;
      o.textContent = c.title;
      chat.append(o);
    }
    const card = document.createElement('textarea');
    card.rows = 6;
    card.setAttribute('aria-label', __sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u0433\u0440\u0443\u043F\u043F\u044B"));
    card.placeholder = __sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0433\u0440\u0443\u043F\u043F\u044B");
    const digest = document.createElement('input');
    digest.placeholder = __sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u0445\u0435\u0448 \u0441\u043E\u0441\u0442\u0430\u0432\u0430");
    digest.setAttribute('aria-label', __sferaText("\u0425\u0435\u0448 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u0433\u0440\u0443\u043F\u043F\u044B"));
    const feedback = C.el('p', 'ui-group-hint', __sferaText("3\u20138 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432. \u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430\u0440\u0430\u043D\u0435\u0435 \u0441\u0432\u0435\u0440\u044F\u0435\u0442 \u043B\u0438\u0447\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 \u0438 \u0443\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u0442 \u0441\u0435\u0441\u0441\u0438\u0438 \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u043C\u0438. \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043F\u043E\u0434\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044C; \u043A\u0430\u0436\u0434\u044B\u0439 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u043E\u0434\u0438\u043D\u0430\u043A\u043E\u0432\u044B\u0439 \u0441\u043E\u0441\u0442\u0430\u0432 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E. Relay \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442 \u0441\u043E\u0441\u0442\u0430\u0432."));
    const button = (title, fn) => {
      const b = C.el('button', 'button', title);
      b.onclick = guard(fn);
      return b;
    };
    const context = () => {
      const c = state.chats.find(c => c.id === chat.value);
      if (!c) throw Error('Сначала создайте и сохраните небольшой групповой чат');
      return {
        chat: c.id,
        members: c.members.map(m => m.id)
      };
    };
    const create = button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443"), async () => {
      const result = await N.rpc('group-create', context());
      card.value = JSON.stringify(result.card);
      digest.value = '';
      feedback.textContent = __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u044D\u0442\u0443 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C. \u0425\u0435\u0448 \u0434\u043B\u044F \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u0439 \u0441\u0432\u0435\u0440\u043A\u0438: ") + result.digest;
    });
    const inspect = button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432"), async () => {
      const result = await N.rpc('group-inspect', {
        card: card.value
      });
      feedback.textContent = result.card.members.map(m => m.user + ' · ' + m.device).join('\n') + __sferaText("\n\u0425\u0435\u0448: ") + result.digest;
    });
    const confirm = button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u0441\u043E\u0441\u0442\u0430\u0432"), async () => {
      await N.rpc('group-confirm', {
        card: card.value,
        digest: digest.value.trim()
      });
      feedback.textContent = __sferaText("\u0421\u043E\u0441\u0442\u0430\u0432 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D. \u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0438\u043B\u0438 \u043A\u043B\u044E\u0447\u0435\u0439 \u043F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u0442 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443 \u0434\u043E \u043D\u043E\u0432\u043E\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438.");
      await N.drain();
    });
    feedback.style.whiteSpace = 'pre-wrap';
    feedback.style.overflowWrap = 'anywhere';
    groups.push(C.group(__sferaText("P2P-\u0442\u0435\u043A\u0441\u0442 \u0432 \u043C\u0430\u043B\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u0435"), [chat, card, digest, create, inspect, confirm, feedback]));
    const ice = document.createElement('textarea');
    ice.rows = 5;
    ice.setAttribute('aria-label', __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 ICE/STUN/TURN"));
    ice.placeholder = 'ICE config v1: testOnly, iceServers, iceTransportPolicy';
    const save = button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C ICE-\u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u044E"), async () => {
      await N.rpc('ice-set', JSON.parse(ice.value));
      ice.value = '';
      toast(__sferaText("ICE \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0432 \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u043E\u043C \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435"));
    });
    groups.push(C.group(__sferaText("P2P-\u0437\u0432\u043E\u043D\u043A\u0438"), [C.el('p', 'ui-group-hint', __sferaText("WebRTC \u043F\u0435\u0440\u0435\u0434\u0430\u0451\u0442 \u043C\u0435\u0434\u0438\u0430 \u043D\u0430\u043F\u0440\u044F\u043C\u0443\u044E \u0438\u043B\u0438 \u0447\u0435\u0440\u0435\u0437 \u044F\u0432\u043D\u043E \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0439 TURN. \u0421\u0438\u0433\u043D\u0430\u043B\u044B \u0438\u0434\u0443\u0442 \u0447\u0435\u0440\u0435\u0437 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u0443\u044E Olm-\u0441\u0435\u0441\u0441\u0438\u044E; backend \u0438 mailbox \u0434\u043B\u044F \u0437\u0432\u043E\u043D\u043A\u0430 \u043D\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044E\u0442\u0441\u044F. \u0411\u0435\u0437 STUN/TURN \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u044F\u043C\u044B\u0435 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u044B. \u041D\u0430 Android \u0444\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E; \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435 \u0432\u043E \u0441\u043D\u0435 \u0437\u0430\u0432\u0438\u0441\u0438\u0442 \u043E\u0442 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0445 \u0438 OEM-\u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0439.")), ice, save]));
    return groups;
  }
  window.sferaNetworkFeatures = {
    settings,
    receive,
    get diagnostics() {
      return {
        receiving,
        again,
        peerQueues: eventQueues.size
      };
    }
  };
})();
