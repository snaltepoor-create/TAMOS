// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const N = sferaNetwork,
    C = UIComponents;
  async function rpc(action,value={}) {
    const central=value.card?.server||value.signal?.room?.server||call?.room?.server||['create','participants'].includes(value.op)&&state.chats.some(c=>c.id===value.community&&c.kind==='group'&&!c.community);
    if(!central)return N.rpc(action,value);if(window.sferaNetwork.strict())throw Error('Серверный видеочат недоступен в строгом P2P');
    if(action==='ice-get')return api('/me');
    if(action==='signal')return api('/group-calls/signal',{method:'POST',body:value});
    if(action==='conference'){
      let op=value.op;if(op==='inspect'&&call?.room?.server&&call.joining&&!call.joined)op='join';
      const result=await api('/group-calls/'+op,{method:'POST',body:value});
      if(['inspect','join'].includes(op)&&result.server&&call?.room?.id===result.id)syncRoom(result);
      return result;
    }
    if(action==='status')return {identity:{device:null}};
    throw Error('Недоступная операция видеочата');
  }
  function syncRoom(room){if(!call||!room?.server||call.room.id!==room.id)return;call.room=room;for(const [key,p]of call.peers)if(!room.members.includes(p.user))remove(key);}
  let call = null,
    lastRoom = null;
  const targets = r => r.clients || r.members.map(user => ({
    user,
    device: null
  }));
  const clientKey = (r, c) => r.v === 2 ? c.device : c.user;
  const fromClient = (c, data) => targets(c.room).find(p => p.user === data.from && (c.room.v !== 2 || p.device === data.fromDevice));
  const creatorKey = c => c.room.v === 2 ? c.room.device : c.room.creator;
  const dialog = C.el('dialog', 'conference-dialog');
  dialog.id = 'conference-dialog';
  dialog.setAttribute('aria-label', __sferaText("\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0437\u0432\u043E\u043D\u043E\u043A"));
  const header = C.el('header'),
    title = C.el('h2', null, __sferaText("\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0437\u0432\u043E\u043D\u043E\u043A")),
    status = C.el('p', 'ui-hint'),
    grid = C.el('div', 'conference-grid'),
    actions = C.el('footer');
  header.append(title, status);
  dialog.append(header, grid, actions);
  document.body.append(dialog);
  function name(uid) {
    return state.chats.find(c => c.id === call?.room.community)?.members.find(m => m.id === uid)?.name || call?.names.get(uid) || state.chats.find(c => c.peer?.id === uid)?.title || __sferaText("\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A");
  }
  function control(label, glyph, fn) {
    const b = C.mediaControl(label, glyph, fn, 'conference-control');
    return b;
  }
  async function replaceMedia(c, kind, device) {
    if (call !== c || c.changing) return;
    c.changing = true;
    try {
      const source = await navigator.mediaDevices.getUserMedia({
        audio: kind === 'audio' ? device ? {
          deviceId: {
            exact: device
          }
        } : true : false,
        video: kind === 'video' ? {
          ...(device ? {
            deviceId: {
              exact: device
            }
          } : {}),
          width: {
            ideal: 640,
            max: 960
          },
          height: {
            ideal: 360,
            max: 720
          },
          frameRate: {
            ideal: 15,
            max: 20
          }
        } : false
      });
      if (call !== c) {
        source.getTracks().forEach(t => t.stop());
        return;
      }
      const next = source.getTracks()[0],
        old = c.stream.getTracks().find(t => t.kind === kind);
      for (const p of c.peers.values()) {
        const sender = p.pc.getSenders().find(s => s.track?.kind === kind);
        if (sender) await sender.replaceTrack(next);
      }
      if (old) {
        old.onended = null;
        c.stream.removeTrack(old);
        old.stop();
      }
      c.stream.addTrack(next);
      if (kind === 'video') {
        c.cameraLost = false;
        watchCamera(c, next);
      }
      c.self.video.srcObject = c.stream;
      await c.self.video.play().catch(() => {});
    } finally {
      c.changing = false;
      paint();
    }
  }
  function watchCamera(c, track) {
    track.onended = () => {
      if (call === c && !c.ending && !c.changing) {
        c.cameraLost = true;
        status.textContent = __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u043E\u0442\u043A\u043B\u044E\u0447\u0438\u043B\u0430\u0441\u044C \xB7 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041A\u0430\u043C\u0435\u0440\u0430\xBB \u0434\u043B\u044F \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0433\u043E \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F");
        c.controls.camera.disabled = false;
      }
    };
  }
  async function devices(c) {
    const values = await navigator.mediaDevices.enumerateDevices(),
      box = C.el('details', 'conference-devices');
    box.append(C.el('summary', null, __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430 \u0438 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D")));
    for (const [kind, trackKind, label] of [['audioinput', 'audio', __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D")], ['videoinput', 'video', __sferaText("\u041A\u0430\u043C\u0435\u0440\u0430")]]) {
      if (trackKind === 'video' && !c.video) continue;
      const list = values.filter(d => d.kind === kind);
      if (list.length < 2) continue;
      const field = C.el('label', null, label),
        select = C.el('select');
      select.setAttribute('aria-label', label + __sferaText(" \u043A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446\u0438\u0438"));
      for (const d of list) {
        const option = C.el('option', null, d.label || label);
        option.value = d.deviceId;
        select.append(option);
      }
      select.value = c.stream.getTracks().find(t => t.kind === trackKind)?.getSettings().deviceId || list[0].deviceId;
      select.onchange = () => replaceMedia(c, trackKind, select.value).catch(e => toast(e.message));
      field.append(select);
      box.append(field);
    }
    if (box.children.length > 1) {
      dialog.append(box);
      c.deviceBox = box;
    }
  }
  function paint() {
    if (!call) return;
    const connected = [...call.peers.values()].filter(p => p.pc.connectionState === 'connected').length;
    status.textContent = call.joined ? connected + 1 + __sferaText(" \u0438\u0437 ") + targets(call.room).length + ' · ' + (connected ? __sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E") : __sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435\u2026")) : __sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \xB7 \u0434\u043E 4 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432");
    window.SferaAndroid?.callPrivacy?.(JSON.stringify({
      active: true,
      id: call.room.id,
      name: title.textContent,
      status: status.textContent,
      incoming: !call.joined,
      video: call.video,
      conference: true,
      connected: connected > 0
    }));
  }
  function surface(room, video, incoming, myDevice) {
    if (state.call) throw Error('Сначала завершите текущий звонок');
    const c = {
      conference: true,
      callId: room.id,
      chat: room.community,
      room,
      video,
      peers: new Map(),
      pending: new Map(),
      pendingIce: new Map(),
      joined: false,
      incoming,
      myDevice,
      myKey: room.v === 2 ? myDevice : state.user.id,
      sends: new Map(),
      names: new Map(incoming?.name ? [[incoming.from, incoming.name]] : [])
    };
    call = c;
    state.call = c;
    lastRoom = room;
    title.textContent = state.chats.find(x => x.id === room.community)?.title || __sferaText("\u041A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446\u0438\u044F");
    grid.replaceChildren();
    actions.replaceChildren();
    window.sferaPlayback?.pauseAll();
    window.sferaMusic?.pause?.();
    if ($('#modal').open) $('#modal').close();
    dialog.showModal();
    dialog.scrollTop = 0;
    const join = control(__sferaText("\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u044C\u0441\u044F"), 'phone', () => joinCall(c));
    join.id = 'conference-join';
    if (incoming) actions.append(join);
    const mic = control(__sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D"), 'mic', () => {
        for (const t of c.stream?.getAudioTracks() || []) t.enabled = !t.enabled;
        mic.setAttribute('aria-pressed', String(!!c.stream?.getAudioTracks()[0]?.enabled));
      }),
      camera = control(__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), 'video', () => {
        for (const t of c.stream?.getVideoTracks() || []) t.enabled = !t.enabled;
        camera.setAttribute('aria-pressed', String(!!c.stream?.getVideoTracks()[0]?.enabled));
      });
    mic.disabled = camera.disabled = !!incoming;
    actions.append(mic, camera);
    camera.onclick = guard(async () => {
      if (c.cameraLost) await replaceMedia(c, 'video', c.stream.getVideoTracks()[0]?.getSettings().deviceId);else for (const t of c.stream?.getVideoTracks() || []) t.enabled = !t.enabled;
      camera.setAttribute('aria-pressed', String(!!c.stream?.getVideoTracks()[0]?.enabled));
    });
    c.controls = {
      join,
      mic,
      camera
    };
    const leave = control(__sferaText("\u0412\u044B\u0439\u0442\u0438"), 'phone', () => finish(false));
    leave.id = 'conference-leave';
    actions.append(leave);
    if (room.creator === state.user.id && (room.v !== 2 || room.device === myDevice)) {
      const end = control(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0434\u043B\u044F \u0432\u0441\u0435\u0445"), 'close', async () => {
        if (await C.confirmAction(__sferaText('Завершить для всех'), __sferaText('Все участники будут отключены от видеочата.'), __sferaText('Завершить')) && call === c) await finish(true);
      });
      end.id = 'conference-end';
      actions.append(end);
    }
    c.timer = setInterval(() => {
      if (call !== c) return;
      void rpc('conference', {
        op: 'inspect',
        card: c.room
      }).catch(() => finish(false, false));
      for (const p of c.peers.values()) {
        if (p.pc.connectionState === 'connected') void send(p, 'heartbeat').catch(()=>{});
        if (['disconnected', 'failed'].includes(p.pc.connectionState) && Date.now() - (p.lastRestart || 0) > 5000) void restart(c, p);
        if (Date.now() - p.seen > 35000 && p.pc.connectionState !== 'connected') remove(p.key);
      }
      paint();
    }, 5000);
    paint();
    return c;
  }
  function tile(uid, stream, local = false) {
    const box = C.el('section', 'conference-tile'),
      video = C.el('video');
    video.autoplay = true;
    video.playsInline = true;
    video.muted = local;
    if (stream) video.srcObject = stream;
    box.dataset.user = uid;
    box.append(video, C.el('span', null, local ? __sferaText("\u0412\u044B") : name(uid)));
    grid.append(box);
    if (stream) void video.play().catch(() => {});
    return {
      box,
      video
    };
  }
  async function send(p, action, payload = null) {
    const c = call;
    if (!c) return;
    const created = Date.now(),
      value = {
        id: crypto.randomUUID(),
        chat: c.room.community,
        peer: p.user,
        ...(p.device ? {
          device: p.device
        } : {}),
        signal: {
          callId: p.id,
          action,
          created,
          expires: created + 60000,
          video: c.video,
          payload: payload?.toJSON?.() ?? payload,
          room: c.room
        }
      };
    const key = p.key || clientKey(c.room, p),
      previous = c.sends.get(key) || Promise.resolve(),
      next = previous.catch(() => {}).then(() => rpc('signal', value));
    c.sends.set(key, next);
    return next.catch(e => {
      if (call === c && !['hangup', 'room-end', 'decline', 'heartbeat'].includes(action)) toast(e.message || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u0441\u0438\u0433\u043D\u0430\u043B \u043A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446\u0438\u0438"));
      throw e;
    });
  }
  async function ready(c, target) {
    const end = Date.now() + 12000;
    while (call === c && Date.now() < end) {
      if ((await rpc('conference', {
        op: 'ready',
        card: c.room,
        peer: target.user,
        ...(target.device ? {
          device: target.device
        } : {})
      })).ready) return;
      await new Promise(r => setTimeout(r, 100));
    }
    throw Error('Устройство участника ещё недоступно');
  }
  function controlChannel(c, p, ch) {
    if (ch.label !== 'sfera-conference-control-v1') {
      ch.close();
      return;
    }
    p.control = ch;
    ch.onmessage = e => {
      if (call !== c || typeof e.data !== 'string' || e.data.length > 512) return;
      try {
        const v = JSON.parse(e.data);
        if (v.room !== c.room.id || v.id !== p.id || v.user !== p.user || c.room.v === 2 && v.device !== p.device) return;
        if (v.type === 'leave') remove(p.key);
        if (v.type === 'end' && p.user === c.room.creator && (c.room.v !== 2 || p.device === c.room.device)) void finish(false, false);
      } catch {}
    };
  }
  async function peer(c, target, id) {
    const key = clientKey(c.room, target);
    if (c.peers.has(key)) return c.peers.get(key);
    if (c.peers.size >= 3) throw Error('Предел конференции — 4 устройства');
    await ready(c, target);
    if (call !== c) throw Error('Звонок завершён');
    if (c.peers.has(key)) return c.peers.get(key);
    const pc = new RTCPeerConnection(c.ice),
      view = tile(target.user),
      p = {
        user: target.user,
        device: target.device,
        key,
        id,
        pc,
        ...view,
        ice: [],
        early: [],
        descriptionSent: false,
        seen: Date.now()
      };
    view.box.dataset.device = target.device || '';
    const count = targets(c.room).filter(x => x.user === target.user),
      index = count.findIndex(x => x.device === target.device);
    if (count.length > 1) view.box.querySelector('span').textContent = name(target.user) + __sferaText(" \xB7 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E ") + (index + 1);
    c.peers.set(key, p);
    for (const t of c.stream.getTracks()) pc.addTrack(t, c.stream);
    pc.ondatachannel = e => controlChannel(c, p, e.channel);
    pc.ontrack = e => {
      p.video.srcObject = e.streams[0];
      void p.video.play().catch(() => {});
    };
    pc.onicecandidate = e => {
      if (!e.candidate || call !== c) return;
      if (!p.descriptionSent) p.early.push(e.candidate);else void send(p, 'ice', e.candidate).catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (call === c) {
        view.box.dataset.connection = pc.connectionState;
        paint();
      }
    };
    return p;
  }
  async function description(p, action, sdp) {
    await send(p, action, sdp);
    p.descriptionSent = true;
    for (const e of p.early.splice(0)) await send(p, 'ice', e);
  }
  async function offer(c, target, id = crypto.randomUUID()) {
    const p = await peer(c, target, id);
    controlChannel(c, p, p.pc.createDataChannel("sfera-conference-control-v1", {
      ordered: true
    }));
    await p.pc.setLocalDescription(await p.pc.createOffer());
    await description(p, 'offer', p.pc.localDescription);
  }
  async function joinCall(c) {
    if (call !== c || c.joined || c.joining) return;
    c.joining = true;
    try {
      await rpc('conference', {
        op: 'inspect',
        card: c.room
      });
      const ice = await rpc('ice-get');
      if (call !== c) return;
      c.ice = {
        iceServers: ice.iceServers,
        iceTransportPolicy: ice.iceTransportPolicy || 'all'
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: c.video ? {
          width: {
            ideal: 640,
            max: 960
          },
          height: {
            ideal: 360,
            max: 720
          },
          frameRate: {
            ideal: 15,
            max: 20
          }
        } : false
      });
      if (call !== c) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      c.stream = stream;
      c.joined = true;
      window.SferaAndroid?.activeCall(true, c.video);
      c.self = tile(state.user.id, stream, true);
      for (const t of stream.getVideoTracks()) watchCamera(c, t);
      await devices(c);
      c.controls.join.hidden = true;
      c.controls.mic.disabled = false;
      c.controls.camera.disabled = !c.video;
      for (const data of c.pending.values()) await accept(c, data);
      c.pending.clear();
      for (const target of targets(c.room)) {
        const key = clientKey(c.room, target);
        if (key === c.myKey || c.peers.has(key)) continue;
        if (c.rejoining) {
          const p = await peer(c, target, crypto.randomUUID());
          await send(p, 'room-join');
        } else if (c.myKey === creatorKey(c) || key !== creatorKey(c) && c.myKey < key) await offer(c, target);
      }
      paint();
    } catch (e) {
      toast(__sferaError(e.message) || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C\u0441\u044F"));
      await finish(false);
      throw e;
    } finally {
      c.joining = false;
    }
  }
  async function accept(c, data) {
    const target = fromClient(c, data);
    if (!target) throw Error('Устройство не включено в конференцию');
    const key = clientKey(c.room, target);
    let p = c.peers.get(key);
    if (p && p.id !== data.callId) {
      if (c.myKey < key) {
        await send({
          ...target,
          key,
          id: data.callId
        }, 'busy');
        return;
      }
      remove(key);
      p = null;
    }
    p = p || (await peer(c, target, data.callId));
    p.ice.push(...(c.pendingIce.get(key) || []));
    c.pendingIce.delete(key);
    p.seen = Date.now();
    await p.pc.setRemoteDescription(data.payload);
    for (const ice of p.ice.splice(0)) await p.pc.addIceCandidate(ice);
    await p.pc.setLocalDescription(await p.pc.createAnswer());
    await description(p, 'answer', p.pc.localDescription);
  }
  async function receive(data) {
    if (!data.room) return false;
    if (data.action !== 'room-end') await rpc('conference', {
      op: 'inspect',
      card: data.room
    });
    if (data.action === 'offer') {
      if (!call) {
        if (state.call) return true;
        const identity = data.room.v === 2 ? (await rpc('status')).identity : {},
          c = surface(data.room, !!data.video, data, identity.device),
          target = fromClient(c, data);
        if (!target) {
          await finish(false, false);
          return true;
        }
        c.pending.set(clientKey(c.room, target), data);
        if (data.nativeAnswer) await joinCall(c);
        return true;
      }
      if (call.room.id !== data.room.id) return true;
      const target = fromClient(call, data);
      if (!target) return true;
      if (!call.joined) {
        call.pending.set(clientKey(call.room, target), data);
        return true;
      }
      await accept(call, data);
      return true;
    }
    const c = call;
    if (!c || c.room.id !== data.room.id) return true;
    const target = fromClient(c, data);
    if (!target) return true;
    const key = clientKey(c.room, target);
    if (data.action === 'room-join') {
      if (c.joined) {
        remove(key);
        await offer(c, target, data.callId);
      }
      return true;
    }
    const p = c.peers.get(key);
    if (!p && data.action === 'ice') {
      const a = c.pendingIce.get(key) || [];
      if (a.length < 128) a.push(data.payload);
      c.pendingIce.set(key, a);
      return true;
    }
    if (!p || p.id !== data.callId) return true;
    p.seen = Date.now();
    if (['answer', 'restart-answer'].includes(data.action)) {
      await p.pc.setRemoteDescription(data.payload);
      for (const e of p.ice.splice(0)) await p.pc.addIceCandidate(e);
    } else if (data.action === 'ice') {
      if (p.pc.remoteDescription) await p.pc.addIceCandidate(data.payload);else if (p.ice.length < 128) p.ice.push(data.payload);
    } else if (data.action === 'restart') {
      await p.pc.setRemoteDescription(data.payload);
      await p.pc.setLocalDescription(await p.pc.createAnswer());
      await description(p, 'restart-answer', p.pc.localDescription);
    } else if (data.action === 'room-end') {
      await finish(false, false);
    } else if (['hangup', 'decline', 'cancel', 'busy'].includes(data.action)) remove(key);
    paint();
    return true;
  }
  async function restart(c, p) {
    if (p.restarting || call !== c) return;
    p.restarting = true;
    p.lastRestart = Date.now();
    try {
      const cfg = await rpc('ice-get');
      if (call !== c) return;
      p.pc.setConfiguration({
        iceServers: cfg.iceServers,
        iceTransportPolicy: cfg.iceTransportPolicy || 'all'
      });
      await p.pc.setLocalDescription(await p.pc.createOffer({
        iceRestart: true
      }));
      await description(p, 'restart', p.pc.localDescription);
    } catch {} finally {
      p.restarting = false;
    }
  }
  function remove(key) {
    const p = call?.peers.get(key);
    if (!p) return;
    p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = p.pc.ondatachannel = null;
    p.control?.close();
    p.pc.close();
    p.video.srcObject = null;
    p.box.remove();
    call.peers.delete(key);
  }
  async function finish(all = false, notify = true) {
    const c = call;
    if (!c || c.ending) return;
    c.ending = true;
    clearInterval(c.timer);
    for (const p of c.peers.values()) if (p.control?.readyState === "open") try {
      p.control.send(JSON.stringify({
        type: all ? "end" : "leave",
        room: c.room.id,
        id: p.id,
        user: state.user.id,
        device: c.myDevice
      }));
    } catch {}
    let completion = Promise.resolve();
    if (notify) {
      const ps = [...c.peers.values(), ...[...c.pending.values()].filter(d => !c.peers.has(clientKey(c.room, fromClient(c, d)))).map(d => ({
        ...fromClient(c, d),
        key: clientKey(c.room, fromClient(c, d)),
        id: d.callId
      }))];
      completion = Promise.allSettled(ps.map(p => send(p, all ? 'room-end' : c.joined ? 'hangup' : 'decline')));
    }
    for (const p of [...c.peers.values()]) remove(p.key);
    c.stream?.getTracks().forEach(t => t.stop());
    for (const v of grid.querySelectorAll('video')) v.srcObject = null;
    c.pending.clear();
    c.deviceBox?.remove();
    call = null;
    if (state.call === c) state.call = null;
    dialog.close();
    window.SferaAndroid?.activeCall(false, false);
    window.SferaAndroid?.callPrivacy?.(JSON.stringify({
      active: false
    }));
    await completion;
    if(c.room.server&&!all)await api('/group-calls/leave',{method:'POST',body:{card:c.room}}).catch(()=>{});
    if (all) {
      lastRoom = null;
      await rpc('conference', {
        op: 'end',
        card: c.room
      }).catch(() => {});
    }
  }
  async function create(community, members, video = true) {
    const room = await rpc('conference', {
        op: 'create',
        community,
        ...(members.some(m => typeof m === 'object') ? {
          clients: members
        } : {
          members
        })
      }),
      identity = room.v === 2 ? (await rpc('status')).identity : {};
    const c = surface(room, video, null, identity.device);
    await joinCall(c);
    return room;
  }
  async function choose() {
    const chat = current();
    if(!chat||chat.kind!=='group'||chat.community&&chat.membership!=='active')return;
    const [participants, info] = await Promise.all([rpc('conference', {
      op: 'participants',
      community: chat.id
    }), rpc('status')]);
    modal(__sferaText("\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0437\u0432\u043E\u043D\u043E\u043A"), '');
    const body = $('#modal-body'),
      selected = new Map(),
      hint = C.el('p', 'ui-group-hint', __sferaText("\u0414\u043E \u0447\u0435\u0442\u044B\u0440\u0451\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0432 \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440\u0435. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435, \u043A\u0430\u043A\u0438\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C."));
    body.append(hint);
    const start = C.button(__sferaText("\u041D\u0430\u0447\u0430\u0442\u044C"), () => create(chat.id, [...selected.values()], true), 'primary');
    start.disabled = !!chat.community;
    start.id = 'conference-start';
    for (const p of participants) {
      if(chat.community?p.device===info.identity.device:p.user===state.user.id)continue;
      const check = C.el('input');
      check.type = 'checkbox';
      const own = p.user === state.user.id,
        siblings = participants.filter(x => x.user === p.user),
        index = siblings.findIndex(x => x.device === p.device),
        label = own ? __sferaText("\u041C\u043E\u0451 \u0434\u0440\u0443\u0433\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E") : p.name + (siblings.length > 1 ? __sferaText(" \xB7 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E ") + (index + 1) : '');
      const row = C.el('label', 'ui-row');
      row.append(check, C.el('span', null, label));
      check.onchange = () => {
        check.checked ? selected.set(p.device||p.user, chat.community?{user:p.user,device:p.device}:p.user) : selected.delete(p.device||p.user);
        if (selected.size > 3) {
          selected.delete(p.device||p.user);
          check.checked = false;
        }
        start.disabled = !!chat.community&&!selected.size;
      };
      body.append(row);
    }
    body.append(start);
    if (lastRoom?.community === chat.id && lastRoom.members.includes(state.user.id)) {
      const rejoin = C.button(__sferaText("\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u044C\u0441\u044F \u043A \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0439 \u043A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446\u0438\u0438"), () => window.sferaCommunityCalls.rejoin(lastRoom), 'secondary');
      body.append(rejoin);
    }
  }
  const oldEnd = endCall;
  endCall = function (...args) {
    if (call) {
      void finish(false, args[0] !== false);
      return;
    }
    return oldEnd(...args);
  };
  dialog.oncancel = e => {
    e.preventDefault();
    void finish(false);
  };
  window.addEventListener('pagehide', () => {
    if (call) {
      clearInterval(call.timer);
      call.stream?.getTracks().forEach(t => t.stop());
      for (const p of call.peers.values()) p.pc.close();
    }
  });
  window.sferaCommunityCalls = {
    choose,syncRoom,
    create,
    receive,
    finish,
    nativeControl: action => {
      if (!call) return;
      if (action === 'answer') return joinCall(call);
      if (action === 'end') return finish(false);
      if (action === 'mic' || action === 'camera') call.controls[action]?.click();
    },
    rejoin: async card => {
      await rpc('conference', {
        op: 'inspect',
        card
      });
      const identity = card.v === 2 ? (await rpc('status')).identity : {},
        c = surface(card, true, null, identity.device);
      c.rejoining = true;
      await joinCall(c);
    },
    answerRequest: async data => {
      if (call?.incoming?.callId === data.callId) await joinCall(call);
    },
    get current() {
      return call;
    }
  };
})();
