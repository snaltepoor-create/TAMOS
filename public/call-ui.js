// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    d = $('#call-dialog'),
    actions = $('.call-actions'),
    top = $('.call-top'),
    stage = $('.video-stage');
  Object.assign(paths, {
    micOff: paths.mic + ' M2 2l20 20',
    videoOff: paths.video + ' M2 2l20 20',
    switchCamera: 'M3 8h14l-4-4 M21 16H7l4 4 M3 8v5 M21 16v-5',
    hangup: 'M3 16v-4c5-6 13-6 18 0v4h-5v-4a13 13 0 0 0-8 0v4Z',
    minimize: 'm5 9 7 7 7-7'
  });
  top.querySelector('.eyebrow')?.remove();
  d.classList.add('sferium-call');
  const typeBadge = C.el('div', 'call-kind'),
    username = C.el('p', 'call-username');
  username.dir = 'ltr';
  top.prepend(typeBadge);
  $('#call-name').after(username);
  function setControl(button, glyph, label) {
    const disc = C.el('span', 'call-control-disc');
    disc.innerHTML = icon(glyph);
    button.replaceChildren(disc, C.el('span', 'call-control-label', label));
    button.classList.add('call-control');
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  function control(id, label, ic, fn) {
    let b = $('#' + id);
    if (!b) {
      b = C.button(label, fn, 'icon-button');
      b.id = id;
    } else if (fn) b.onclick = fn;
    if (['toggle-mic','toggle-camera','call-output','hangup','accept-call'].includes(id)) setControl(b, ic, label);
    else b.innerHTML = icon(ic);
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }
  const mic = control('toggle-mic', __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D"), 'mic', () => {
      const track = state.call?.stream?.getAudioTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        paint();
      }
    }),
    camera = control('toggle-camera', __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043A\u0430\u043C\u0435\u0440\u0443"), 'video', () => {
      const c = state.call,
        track = c?.stream?.getVideoTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        notifyPresentation(c);
        paint();
      }
    }),
    output = control('call-output', __sferaText("\u0412\u044B\u0432\u043E\u0434 \u0437\u0432\u0443\u043A\u0430"), 'volume', () => openRoutes()),
    hangup = control('hangup', __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0437\u0432\u043E\u043D\u043E\u043A"), 'hangup', () => endCall());
  const accept = $('#accept-call');
  accept.className = 'call-accept call-control';
  setControl(accept, 'phone', __sferaContext('call.answer','Ответить'));
  accept.setAttribute("aria-label",__sferaContext("call.answer","Ответить"));
  const incomingActions = C.el('div', 'call-incoming-actions');
  incomingActions.setAttribute('role', 'group');
  incomingActions.setAttribute('aria-label', __sferaText('Входящий звонок'));
  incomingActions.hidden = true;
  incomingActions.append(accept);
  d.append(incomingActions);
  const share = $('#share-screen');
  actions.replaceChildren(mic, camera, output, hangup);
  const more = control('call-more', __sferaText("\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0437\u0432\u043E\u043D\u043A\u0430"), 'more', () => {
      options.hidden = !options.hidden;
      routes.hidden = true;
    }),
    minimize = control('call-minimize', __sferaText("\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0437\u0432\u043E\u043D\u043E\u043A"), 'minimize', () => {
      d.close();
      mini.hidden = false;
    });
  top.append(minimize, more);
  const options = C.el('section', 'call-options');
  options.hidden = true;
  options.setAttribute('aria-label', __sferaText("\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0437\u0432\u043E\u043D\u043A\u0430"));
  share.textContent = __sferaText("\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u044F \u044D\u043A\u0440\u0430\u043D\u0430");
  share.prepend(C.glyph('screen'));
  options.append(share);
  d.append(options);
  let routeEpoch = 0,
    cameraChanging = false;
  const routes = C.el('section', 'call-routes');
  routes.hidden = true;
  routes.setAttribute('aria-label', __sferaText("\u0412\u044B\u0432\u043E\u0434 \u0437\u0432\u0443\u043A\u0430"));
  d.append(routes);
  const local = $('#local-video'),
    self = C.el('div', 'call-self'),
    flip = control('flip-camera', __sferaText("\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043A\u0430\u043C\u0435\u0440\u0443"), 'switchCamera', async () => {
      cameraChanging = true;
      flip.disabled = true;
      try {
        const c = state.call;
        if (!c?.video || c.screen) return;
        const devices = (await navigator.mediaDevices.enumerateDevices()).filter(x => x.kind === 'videoinput'),
          current = c.stream.getVideoTracks()[0],
          index = devices.findIndex(x => x.deviceId === current.getSettings().deviceId),
          next = devices.length > 1 ? {
            deviceId: {
              exact: devices[(index + 1) % devices.length].deviceId
            }
          } : {
            facingMode: {
              exact: current.getSettings().facingMode === 'environment' ? 'user' : 'environment'
            }
          };
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: next
        });
        if (state.call !== c) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        const track = stream.getVideoTracks()[0],
          sender = c.pc.getSenders().find(s => s.track?.kind === 'video');
        try {
          track.enabled = current.enabled;
          await sender.replaceTrack(track);
          c.stream.removeTrack(current);
          c.stream.addTrack(track);
          current.stop();
          local.srcObject = c.stream;
        } catch (e) {
          track.stop();
          throw e;
        }
      } catch (e) {
        console.warn('Sfera camera switch:', e.name);
        toast(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043A\u0430\u043C\u0435\u0440\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0435 \u043A\u0430\u043C\u0435\u0440\u044B."));
      } finally {
        cameraChanging = false;
        paint();
      }
    });
  local.before(self);
  self.append(local, flip);
  const mini = C.button(__sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043A \u0437\u0432\u043E\u043D\u043A\u0443"), () => {
    mini.hidden = true;
    d.showModal();
  }, 'call-return');
  mini.hidden = true;
  document.body.append(mini);
  d.oncancel = e => {
    e.preventDefault();
    d.close();
    mini.hidden = false;
  };
  async function openRoutes() {
    options.hidden = true;
    routes.hidden = !routes.hidden;
    if (routes.hidden) return;
    routes.replaceChildren(C.el('strong', null, __sferaText("\u0412\u044B\u0432\u043E\u0434 \u0437\u0432\u0443\u043A\u0430")));
    const c = state.call;
    try {
      if (window.SferaAndroid?.audioRoutes) {
        const data = JSON.parse(SferaAndroid.audioRoutes());
        for (const route of data.devices) {
          const b = C.button(route.label, async () => {
            const epoch = ++routeEpoch,
              result = JSON.parse(SferaAndroid.selectAudioRoute(String(route.id)));
            if (!result.ok) throw Error(result.error || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A"));
            const deadline = performance.now() + 30000;
            while (state.call === c && epoch === routeEpoch && JSON.parse(SferaAndroid.audioRoutes()).current !== String(route.id) && performance.now() < deadline) await new Promise(resolve => setTimeout(resolve, 250));
            if (state.call !== c || epoch !== routeEpoch) return;
            if (JSON.parse(SferaAndroid.audioRoutes()).current !== String(route.id)) throw Error('Устройство не подключилось. Выберите другой выход звука.');
            routes.hidden = true;
            output.title = __sferaText("\u0412\u044B\u0432\u043E\u0434 \u0437\u0432\u0443\u043A\u0430: ") + route.label;
          }, 'call-route');
          b.append(C.glyph(data.current === route.id ? 'check' : 'volume'), C.el('span', null, route.label));
          b.setAttribute('aria-pressed', String(data.current === route.id));
          routes.append(b);
        }
        if (data.permissionRequired) {
          const allow = C.button(__sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A Bluetooth"), () => SferaAndroid.requestBluetoothAccess(), 'call-route');
          allow.textContent = __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A Bluetooth");
          routes.append(allow);
        }
        if (data.error) routes.append(C.el('p', null, data.error));
      } else {
        const audio = $('#remote-video'),
          devices = (await navigator.mediaDevices.enumerateDevices()).filter(x => x.kind === 'audiooutput');
        if (!devices.length) devices.push({
          deviceId: 'default',
          label: __sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E")
        });
        for (const [i, device] of devices.entries()) {
          const label = device.label?.replace(/^(Default|Communications) - /i, '').replace(/\s*\([a-f0-9]{4}:[a-f0-9]{4}\)/gi, '') || __sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0439 \u0432\u044B\u0445\u043E\u0434 \u0437\u0432\u0443\u043A\u0430"),
            b = C.button(label, async () => {
              if (audio.setSinkId) await audio.setSinkId(device.deviceId);else if (device.deviceId !== 'default') throw Error('Выбор устройства недоступен');
              if (state.call !== c) return;
              routes.hidden = true;
              output.title = __sferaText("\u0412\u044B\u0432\u043E\u0434 \u0437\u0432\u0443\u043A\u0430: ") + label;
            }, 'call-route');
          const selected = (audio.sinkId || 'default') === device.deviceId;
          b.append(C.glyph(selected ? 'check' : 'volume'), C.el('span', null, label));
          b.setAttribute('aria-pressed', String(selected));
          routes.append(b);
        }
        if (!audio.setSinkId) routes.append(C.el('p', null, __sferaText("\u0412\u044B\u0445\u043E\u0434 \u0437\u0432\u0443\u043A\u0430 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0441\u0438\u0441\u0442\u0435\u043C\u043E\u0439.")));
      }
    } catch (e) {
      routes.append(C.el('p', null, __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0441\u043F\u0438\u0441\u043E\u043A \u0435\u0449\u0451 \u0440\u0430\u0437.")));
      console.warn('Sfera audio routes:', e.name);
    }
  }
  function notifyPresentation(c) {
    if (state.call === c) sendWS({
      type: 'signal',
      chat: c.chat,
      to: c.peer,
      callId: c.callId,
      action: 'presentation',
      payload: {
        screen: !!c.screen,
        camera: !!c.stream?.getVideoTracks()[0]?.enabled
      }
    });
  }
  const originalShare = share.onclick;
  share.onclick = guard(async () => {
    const c = state.call;
    if (c?.screen) {
      c.screen.getVideoTracks()[0]?.dispatchEvent(new Event('ended'));
      window.SferaAndroid?.stopScreen();
      return;
    }
    await originalShare();
    if (state.call !== c || !c?.screen) return;
    const track = c.screen.getVideoTracks()[0],
      ended = track.onended;
    track.onended = () => {
      ended?.();
      track.stop();
      notifyPresentation(c);
      paint();
    };
    notifyPresentation(c);
    options.hidden = true;
    paint();
  });
  function paint() {
    const c = state.call;
    if (!c || c.conference) return;
    const incoming = c.incoming === true && c.answered !== true;
    accept.hidden = !incoming;
    incomingActions.hidden = !incoming;
    actions.hidden = incoming;
    const hangupParent = incoming ? incomingActions : actions;
    if (hangup.parentElement !== hangupParent) hangupParent.append(hangup);
    const rejectLabel = __sferaText('Отклонить');
    setControl(hangup, 'hangup', incoming ? rejectLabel : __sferaText('Завершить'));
    if (incoming) options.hidden = routes.hidden = true;
    more.hidden = incoming;
    d.dataset.phase = incoming ? 'incoming' : c.pc?.connectionState === 'connected' ? 'connected' : 'connecting';
    d.classList.toggle('call-incoming', incoming);
    d.classList.toggle('orb-video-call', !!c.video);
    const kind = c.video ? __sferaText('Видеозвонок') : __sferaContext('call.audio','Аудиозвонок');
    typeBadge.replaceChildren(C.glyph(c.video ? 'video' : 'phone'), C.el('span', null, kind));
    if (incoming) $('#call-status').textContent = c.video ? __sferaText('Входящий видеозвонок') : __sferaText('Входящий звонок');
    const chat = state.chats.find(row => row.id === c.chat),
      peer = chat?.peer?.id === c.peer ? chat.peer : chat?.members?.find(row => row.id === c.peer),
      info = c.callerInfo || {},
      peerName = peer?.name || info.name || $('#call-name').textContent,
      handle = peer?.username || info.username || '',
      photo = Object.hasOwn(info, 'avatar') ? info.avatar : peer?.avatar || '',
      avatar = $('#call-avatar'),
      avatarKey = JSON.stringify([c.peer, peerName, photo]);
    $('#call-name').textContent = peerName;
    username.textContent = handle ? '@' + String(handle).replace(/^@/, '') : '';
    username.hidden = !handle;
    if (avatar.dataset.identity !== avatarKey) {
      avatar.dataset.identity = avatarKey;
      avatar.textContent = initials(peerName);
      if (photo) {
        const img = C.el('img'); img.src = photo; img.alt = '';
        img.onerror = () => { if (avatar.dataset.identity === avatarKey) avatar.textContent = initials(peerName); };
        avatar.replaceChildren(img);
      }
    }
    avatar.hidden = !incoming && !!c.video && c.remoteCamera !== false && remote.readyState >= 2 && remote.videoWidth > 0;
    window.SferaAndroid?.callPrivacy?.(JSON.stringify({
      active: true,
      id: c.callId || '',
      name: $('#call-name').textContent,
      status: $('#call-status').textContent,
      username: handle,
      avatar: photo,
      incoming,
      video: !!c.video,
      connected: c.pc?.connectionState === 'connected'
    }));
    const audio = c.stream?.getAudioTracks()[0],
      video = c.stream?.getVideoTracks()[0];
    mic.disabled = !audio;
    camera.disabled = !video;
    camera.hidden = !c.video;
    output.disabled = !c.stream;
    setControl(mic, audio?.enabled ? 'mic' : 'micOff', __sferaText('Микрофон'));
    setControl(camera, video?.enabled ? 'video' : 'videoOff', __sferaText('Камера'));
    setControl(output, 'volume', __sferaText('Звук'));
    mic.setAttribute('aria-pressed', String(!!audio?.enabled));
    camera.setAttribute('aria-pressed', String(!!video?.enabled));
    for (const [b, on, label] of [[mic, !!audio?.enabled, __sferaText("\u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D")], [camera, !!video?.enabled, __sferaText("\u043A\u0430\u043C\u0435\u0440\u0443")]]) {
      const title = (on ? __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C ") : __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C ")) + label;
      b.title = title;
      b.setAttribute('aria-label', title);
    }
    if (!c.video) camera.title = __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0432 \u0432\u0438\u0434\u0435\u043E\u0437\u0432\u043E\u043D\u043A\u0435");
    const reconnecting = ['disconnected', 'failed'].includes(c.pc?.connectionState) || c.reconnecting === true;
    d.classList.toggle('call-reconnecting', reconnecting);
    pipStatus.textContent = reconnecting ? __sferaText("\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u0432\u044F\u0437\u0438\u2026") : c.remoteCamera === false ? __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430") : '';
    d.classList.toggle('screen-shared', !!c.remoteScreen);
    d.classList.toggle('remote-camera-off', c.remoteCamera === false && !c.remoteScreen);
    self.hidden = !video;
    flip.disabled = cameraChanging || !video || !!c.screen;
    share.disabled = !c.video || c.pc?.connectionState !== 'connected';
    share.title = c.video ? __sferaText("\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u044F \u044D\u043A\u0440\u0430\u043D\u0430") : __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0432 \u0432\u0438\u0434\u0435\u043E\u0437\u0432\u043E\u043D\u043A\u0435");
    share.lastChild.textContent = c.screen ? __sferaText("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0434\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u044E") : __sferaText("\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u044F \u044D\u043A\u0440\u0430\u043D\u0430");
    if (!mini.hidden) mini.textContent = __sferaText("\u0418\u0434\u0451\u0442 \u0437\u0432\u043E\u043D\u043E\u043A \xB7 ") + $('#call-status').textContent;
  }
  const pipStatus = C.el('small', 'call-pip-status');
  stage.append(pipStatus);
  const remote = $('#remote-video');
  remote.addEventListener('resize', () => window.SferaAndroid?.callVideoSize?.(remote.videoWidth, remote.videoHeight));
  const baseBegin = beginCall;
  beginCall = async function (...args) {
    if (recorder) throw Error('Сначала остановите запись');
    return baseBegin(...args);
  };
  const baseUI = callUI;
  callUI = function (name, ...args) {
    document.body.classList.remove('call-pip');
    sferaPlayback.pauseAll();
    if (recorder?.state === 'recording') recorder.stop();
    baseUI(name, ...args);
    window.SferaAndroid?.theme?.(false);
    options.hidden = routes.hidden = mini.hidden = true;
    paint();
  };
  const baseMake = makePeer;
  makePeer = async function (c, video) {
    await baseMake(c, video);
    if (state.call !== c) return;
    const box = $('.call-device-controls');
    if (box) {
      options.querySelector('.call-device-controls')?.remove();
      options.append(box);
    }
    flip.hidden = true;
    paint();
    if(video)void navigator.mediaDevices.enumerateDevices().then(devices=>{
      if(state.call===c)flip.hidden=devices.filter(x=>x.kind==='videoinput').length<2;
    }).catch(()=>{});
  };
  const baseSignal = signal;
  signal = async function (data) {
    const c = state.call;
    if (data.action === 'presentation') {
      if (c && c.callId === data.callId && c.chat === data.chat && c.peer === data.from) {
        c.remoteScreen = data.payload?.screen === true;
        c.remoteCamera = data.payload?.camera === true;
        paint();
      }
      return;
    }
    return baseSignal(data);
  };
  const baseEnd = endCall;
  endCall = function (...args) {
    options.hidden = routes.hidden = mini.hidden = true;
    routeEpoch++;
    document.body.classList.remove('call-pip');
    baseEnd(...args);
    window.SferaAndroid?.theme?.(document.body.classList.contains('light'));
  };
  navigator.mediaDevices?.addEventListener('devicechange', () => {
    if (!routes.hidden) {
      routes.hidden = true;
      void openRoutes();
    }
  });
  setInterval(paint, 500);
  window.sferaCallSurface = {refresh: paint};
  d.addEventListener('pointerdown', e => {
    if (!e.target.closest('.call-options,#call-more')) options.hidden = true;
    if (!e.target.closest('.call-routes,#call-output')) routes.hidden = true;
  });
})();
