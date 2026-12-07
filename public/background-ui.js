// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const android = window.SferaAndroid,
    desktop = window.sfera?.notifications;
  const C = UIComponents;
  let opening = false,
    lastVisible = '',
    lastPreferences = '',
    syncing = false;
  function visibility() {
    if (android && state.user) {
      const prefs = JSON.stringify({
          ...sferaUI.account,
          muted: Object.fromEntries(state.chats.map(c => [c.id, !!c.muted]))
        }),
        key = state.user.id + prefs;
      if (key !== lastPreferences) {
        android.notificationPreferences?.(state.user.id, prefs);
        lastPreferences = key;
      }
    }
    const mobile = matchMedia('(max-width:850px)').matches,
      shell = $('#app');
    const showing = !!state.user && !shell.hidden && (!mobile || shell.classList.contains('chat-open')) && !document.querySelector('dialog[open]:not(#call-dialog)');
    const value = {
        account: state.user?.id || '',
        chat: showing ? state.active || '' : '',
        call: $('#call-dialog')?.open && !document.hidden ? state.call?.callId || '' : ''
      },
      key = JSON.stringify(value);
    if (key === lastVisible) return;
    lastVisible = key;
    android?.foregroundChat?.(value.account, value.chat, value.call);
    desktop?.('visible', value).catch(() => {});
  }
  if (android || desktop) {
    const select = selectChat;
    selectChat = async function (...args) {
      const r = await select(...args);
      visibility();
      return r;
    };
    setInterval(visibility, 500);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('focus', visibility);
    // WS and FCM share the native deduplicator. Provider configuration is not receipt proof.
    sferaUI.notify = function (c, m) {
      if (desktop) return;
      if (c?.muted || !this.account.notifications || this.account[{
        direct: 'notifyDirect',
        group: 'notifyGroup',
        channel: 'notifyChannel'
      }[c?.kind]] === false) return;
      android.notificationEvent(JSON.stringify({
        type: 'message',
        account: state.user.id,
        chat: c?.id || m.chat_id,
        message: m.id,
        seq: String(m.seq),
        kind: c?.kind || 'direct',
        title: c?.title || __sferaText("\u0421\u0444\u0435\u0440\u0430"),
        body: this.account.preview ? m.text || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435") : __sferaText("\u041D\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"),
        expires: String(Date.now() + 120000)
      }));
    };
  }
  async function pending() {
    if (opening || !state.user) return;
    opening = true;
    try {
      const d = android ? JSON.parse(android.pendingPush()) : desktop ? await desktop('pending') : null;
      if (!d?.account) return;
      if (d.account !== state.user.id) {
        if (state.call) {
          toast(__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u043C\u043E\u0436\u043D\u043E \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u0441\u043B\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0438\u044F \u0437\u0432\u043E\u043D\u043A\u0430"));
          return;
        }
        await window.sfera.credentials('select', d.account);
        location.reload();
        return;
      }
      if (d.chat === 'security') await window.tamosSupport?.open('security');else if (d.chat) await selectChat(d.chat);
      if (d.callId) {
        if (d.answer) await window.sferaCallPush?.answer(d.callId);else await window.sferaCallPush?.pending();
      }
      if (android) android.clearPendingPush();else await desktop('clear');
    } finally {
      opening = false;
    }
  }
  async function resync() {
    if (syncing || !state.user) return;
    if (state.centralStatus && state.centralStatus !== 'online' && !window.sferaNetwork?.peerMode()) {
      await verifyCentralSession();
      return;
    }
    syncing = true;
    try {
      if (!state.ws || state.ws.readyState > 1) connect();
      await syncChanges();
      await refreshChats();
      if (android) {
        android.registerPush();
        const data = await api('/push/pending');
        for (const item of [...data.messages, ...(data.security || [])]) android.notificationEvent(JSON.stringify(item));
      }
      await window.sferaSecurity?.badge();
      await window.sferaCallPush?.pending();
      visibility();
      await pending();
    } catch (e) {
      console.warn('Sfera resume:', e.name);
    } finally {
      syncing = false;
    }
  }
  const baseStart = start;
  start = async function (...args) {
    const r = await baseStart(...args);
    android?.registerPush?.();
    visibility();
    await pending();
    if (!state.call) android?.requestNotifications?.();
    return r;
  };
  window.sferaResume = resync;
  window.sferaOpenPush = () => guard(pending)();
  window.sfera?.onNotification?.(window.sferaOpenPush);
  window.addEventListener('online', resync);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resync();else if (android && state.call?.offer && !state.call.stream) {
      window.sferaMedia?.stopSound();
      android.notificationEvent(JSON.stringify({
        type: 'call',
        account: state.user.id,
        callId: state.call.callId,
        expires: String(Date.now() + 60000)
      }));
    }
  });
  if (android) setInterval(() => {
    if (state.user) android.registerPush();
  }, 60000);
  const originalMake = makePeer;
  makePeer = async function (call, ...args) {
    await originalMake(call, ...args);
    if (state.call !== call || !call.pc) return;
    function details() {
      android?.callDetails?.(JSON.stringify({
        account: state.user.id,
        callId: call.callId || '',
        chat: call.chat,
        name: $('#call-name').textContent,
        connected: call.pc.connectionState === 'connected'
      }));
    }
    details();
    call.pc.addEventListener('connectionstatechange', details);
  };
  window.sferaEndCall = notify => endCall(notify);
  window.sferaNativeCallEnded = id => {
    if (!id) return;
    if (state.call?.callId === id || window.sferaCommunityCalls?.current?.room.id === id) window.sferaEndCall?.(false);
  };
  window.sferaCallLifecycle = (type, value) => {
    if (type === 'pip') {
      document.body.classList.toggle('call-pip', value);
      return;
    }
    const call = state.call;
    if (!call) return;
    const tracks = type === 'screen' ? call.stream?.getVideoTracks() : type === 'audio-focus' ? call.stream?.getAudioTracks() : [];
    for (const track of tracks || []) {
      const suspended = type === 'screen' ? value : !value;
      if (suspended) {
        if (track.sferaSuspended === undefined) track.sferaSuspended = track.enabled;
        track.enabled = false;
      } else if (track.sferaSuspended !== undefined) {
        track.enabled = track.sferaSuspended;
        delete track.sferaSuspended;
      }
    }
    if (type === 'audio-focus' && !value) toast(__sferaText("\u0417\u0432\u0443\u043A \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u0437\u0430\u043D\u044F\u0442 \u0434\u0440\u0443\u0433\u0438\u043C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435\u043C"));
  };
  const originalEnd = endCall;
  endCall = function (...args) {
    document.body.classList.remove('call-pip');
    return originalEnd(...args);
  };
  function time(value) {
    return value ? new Date(value).toLocaleTimeString() : __sferaText("\u043E\u0436\u0438\u0434\u0430\u043D\u0438\u0435");
  }
  async function settings() {
    if (android) return document.createDocumentFragment();
    const native = android ? JSON.parse(android.notificationStatus()) : desktop ? await desktop('status') : null;
    const rows = [C.row({
      label: __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439"),
      icon: 'bell',
      value: native ? native.enabled === null ? __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0432 \u0441\u0438\u0441\u0442\u0435\u043C\u0435") : native.enabled ? __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E") : __sferaText("\u041E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E") : Notification.permission,
      action: async () => {
        if (android && Notification.permission === 'default') await Notification.requestPermission();else if (android) android.notificationSettings('');else if (desktop) await desktop('settings');else await Notification.requestPermission();
      }
    })];
    if (android) {
      for (const channel of native.channels || []) rows.push(C.row({
        label: channel.name,
        icon: 'bell',
        value: channel.importance === 0 ? __sferaText("\u041E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E") : channel.importance < 4 ? __sferaText("\u0411\u0435\u0437 \u0432\u0441\u043F\u043B\u044B\u0442\u0438\u044F") : __sferaText("\u0421\u043E \u0432\u0441\u043F\u043B\u044B\u0442\u0438\u0435\u043C"),
        action: () => android.notificationSettings(channel.id)
      }));
      rows.push(C.row({
        label: __sferaText("\u0417\u0432\u043E\u043D\u043E\u043A \u043D\u0430 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u043C \u044D\u043A\u0440\u0430\u043D\u0435"),
        icon: 'phone',
        value: native.fullScreen ? __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E") : __sferaText("\u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u043E Android"),
        action: () => android.notificationSettings('fullscreen')
      }));
      rows.push(C.row({
        label: __sferaText("\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 Firebase"),
        icon: 'globe',
        value: native.firebase && native.tokenPresent ? __sferaText("\u0422\u043E\u043A\u0435\u043D \u043F\u043E\u043B\u0443\u0447\u0435\u043D") : __sferaText("\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438"),
        action: () => android.registerPush()
      }));
    }
    const output = C.el('p', 'ui-description');
    output.setAttribute('role', 'status');
    const test = C.row({
      label: android ? __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430") : __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435"),
      icon: 'bell',
      action: async () => {
        if (!android) {
          if (desktop) await desktop('test');else new Notification(__sferaText("\u0421\u0444\u0435\u0440\u0430"), {
            body: __sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F")
          });
          output.textContent = __sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430.");
          return;
        }
        output.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u0451\u043C \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435\u2026");
        const {
          id
        } = await post('/push/test');
        output.textContent = __sferaText("\u0421\u043E\u0431\u044B\u0442\u0438\u0435 ") + id + __sferaText(". \u0421\u0432\u0435\u0440\u043D\u0438\u0442\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435; \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F.");
        const deadline = Date.now() + 125000;
        async function check() {
          if (!output.isConnected) return;
          try {
            const e = await api('/push/events/' + id);
            output.textContent = __sferaText("\u0421\u0435\u0440\u0432\u0435\u0440 \u2192 Firebase: ") + time(e.provider_at) + __sferaText(" \xB7 \u041F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u043E: ") + time(e.received_at) + __sferaText(" \xB7 \u041F\u0435\u0440\u0435\u0434\u0430\u043D\u043E Android: ") + time(e.posted_at) + __sferaText(" \xB7 \u0421\u0442\u0430\u0442\u0443\u0441: ") + ({
              queued: __sferaText("\u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u0438"),
              'provider-accepted': __sferaText("\u043F\u0440\u0438\u043D\u044F\u0442\u043E Firebase"),
              failed: __sferaText("\u043E\u0448\u0438\u0431\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438"),
              posted: __sferaText("\u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u043E"),
              received: __sferaText("\u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043E"),
              blocked: __sferaText("\u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043E \u0441\u0438\u0441\u0442\u0435\u043C\u043E\u0439"),
              expired: __sferaText("\u0438\u0441\u0442\u0451\u043A \u0441\u0440\u043E\u043A"),
              duplicate: __sferaText("\u0434\u0443\u0431\u043B\u0438\u043A\u0430\u0442")
            }[e.client_status || e.status] || e.client_status || e.status);
            if (!e.posted_at && Date.now() < deadline) setTimeout(check, 2000);else if (!e.posted_at) output.textContent += __sferaText(" \xB7 \u0420\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E.");
          } catch (e) {
            output.textContent = __sferaError(e.message);
          }
        }
        await check();
      }
    });
    rows.push(test, output);
    if (native?.log?.length) {
      const details = C.el('details');
      details.append(C.el('summary', null, __sferaText("\u0416\u0443\u0440\u043D\u0430\u043B \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439")));
      for (const e of native.log.slice(-12)) details.append(C.el('p', 'ui-description', time(e.at) + ' · ' + e.stage + ' · ' + e.id));
      rows.push(details);
    }
    if (android && /xiaomi|redmi|poco/i.test(native.manufacturer || '')) rows.push(C.row({
      label: __sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0440\u0430\u0431\u043E\u0442\u0430 Xiaomi / Redmi"),
      icon: 'settings',
      action: () => android.notificationSettings('battery')
    }), C.el('p', 'ui-description', __sferaText("\u0412 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0430\u0432\u0442\u043E\u0437\u0430\u043F\u0443\u0441\u043A \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u044F \u0431\u0430\u0442\u0430\u0440\u0435\u0438. \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u043F\u0443\u043D\u043A\u0442\u043E\u0432 \u0437\u0430\u0432\u0438\u0441\u044F\u0442 \u043E\u0442 MIUI / HyperOS.")));
    return C.group(__sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0438 \u0434\u0438\u0430\u0433\u043D\u043E\u0441\u0442\u0438\u043A\u0430"), rows, android ? __sferaText("\u041F\u043E\u0441\u043B\u0435 \xAB\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C\xBB \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 Android push \u0432\u043E\u0437\u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0441\u043B\u0435 \u0440\u0443\u0447\u043D\u043E\u0433\u043E \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u0421\u0444\u0435\u0440\u044B. \u0421\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u043D\u0438\u0435 \u0438 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u0438\u0437 \u043D\u0435\u0434\u0430\u0432\u043D\u0438\u0445 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u2014 \u0434\u0440\u0443\u0433\u0438\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F. \u0420\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u0432 \u0441\u0438\u0441\u0442\u0435\u043C\u0435 \u043D\u0435 \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u0443\u0435\u0442 \u0437\u0432\u0443\u043A \u043F\u0440\u0438 \u0440\u0435\u0436\u0438\u043C\u0435 \xAB\u041D\u0435 \u0431\u0435\u0441\u043F\u043E\u043A\u043E\u0438\u0442\u044C\xBB.") : __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442, \u043F\u043E\u043A\u0430 \u0421\u0444\u0435\u0440\u0430 \u0437\u0430\u043F\u0443\u0449\u0435\u043D\u0430, \u0432 \u0442\u043E\u043C \u0447\u0438\u0441\u043B\u0435 \u0432 \u0442\u0440\u0435\u0435. \u041F\u043E\u0441\u043B\u0435 \u043F\u043E\u043B\u043D\u043E\u0433\u043E \u0432\u044B\u0445\u043E\u0434\u0430 \u043F\u0440\u0438\u0451\u043C \u0432\u043E\u0437\u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u043F\u0440\u0438 \u0437\u0430\u043F\u0443\u0441\u043A\u0435. \u0420\u0435\u0436\u0438\u043C Windows \xAB\u041D\u0435 \u0431\u0435\u0441\u043F\u043E\u043A\u043E\u0438\u0442\u044C\xBB \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u0432\u0441\u043F\u043B\u044B\u0442\u0438\u0435\u043C \u0438 \u0437\u0432\u0443\u043A\u043E\u043C."));
  }
  window.sferaNotifications = {
    settings,
    visibility,
    resync
  };
})();
