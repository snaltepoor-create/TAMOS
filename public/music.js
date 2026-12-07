// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaMusic = (() => {
  const C = UIComponents,
    native = window.SferaAndroid?.music,
    tracks = new Map(),
    audio = native ? null : new Audio();
  Object.assign(paths, {
    music: 'M9 18V5l12-3v13 M9 7l12-3 M9 18a3 3 0 1 1-3-3c2 0 3 1 3 3 M21 15a3 3 0 1 1-3-3c2 0 3 1 3 3',
    previous: 'M5 5v14 M19 5 8 12l11 7Z',
    next: 'M19 5v14 M5 5l11 7-11 7Z',
    shuffle: 'M3 6h3c5 0 7 12 12 12h3 m-4-4 4 4-4 4 M3 18h3c2 0 4-3 6-6s4-6 6-6h3 m-4-4 4 4-4 4',
    repeat: 'M4 8a4 4 0 0 1 4-4h12 m-4-3 4 3-4 3 M20 16a4 4 0 0 1-4 4H4 m4-3-4 3 4 3'
  });
  let clearing = null,
    accountLoading = null,
    nativeLoaded = false,
    owner = '',
    queue = [],
    index = -1,
    position = 0,
    duration = 0,
    pendingSeek = null,
    playing = false,
    buffering = false,
    error = '',
    repeat = 0,
    shuffle = false,
    epoch = 0,
    worker = null,
    workerReady = null,
    saved = [],
    downloads = [],
    resumeAfterCall = false,
    hidden = true,
    dismissed = true,
    playbackId = '',
    lastPersist = 0,
    loadingHistory = false,
    historyCursor = null,
    queueChat = null;
  const now = () => queue[index],
    fmt = s => Number.isFinite(s) && s >= 0 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
  const isMusic = a => !!a?.id && !a.p2p && a.voice !== true && a.kind !== 'voice' && a.mime?.startsWith('audio/');
  const clean = a => ({
    ...a,
    title: a.title || a.name || __sferaText("\u0410\u0443\u0434\u0438\u043E\u0444\u0430\u0439\u043B"),
    artist: a.artist || '',
    cover: /^data:image\/(jpeg|png|webp);base64,/.test(a.cover || '') ? a.cover : null
  });
  const config = () => ({
    owner,
    playbackId,
    origin: location.origin,
    token: state.token || '',
    keep: sferaUI.device.autoMusic !== false
  });
  function nativeCommand(action, extra = {}) {
    SferaAndroid.music(JSON.stringify({
      ...config(),
      action,
      ...extra
    }));
  }
  async function ready() {
    if (native) return;
    if (workerReady) return workerReady;
    workerReady = (async () => {
      if (!navigator.serviceWorker) throw Error('Постоянное хранилище музыки недоступно в этом браузере');
      const r = await navigator.serviceWorker.register('/music-worker.js', {
        scope: '/'
      });
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error('Перезагрузите страницу для подключения хранилища')), 10000);
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          clearTimeout(timeout);
          resolve();
        }, {
          once: true
        });
      });
      worker = navigator.serviceWorker.controller || r.active;
    })();
    try {
      await workerReady;
    } catch (e) {
      workerReady = null;
      throw e;
    }
  }
  async function rpc(action, extra = {}, context = config()) {
    const uid = context.owner;
    await ready();
    if (!['release', 'forget', 'authorize'].includes(action) && uid !== owner) throw Error('Аккаунт изменился');
    if (native) return nativeQuery(action, extra, context);
    if (action !== 'authorize' && action !== 'release') await rpc('authorize', {
      token: context.token
    }, context);
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel(),
        timer = setTimeout(() => {
          channel.port1.close();
          reject(Error('Хранилище не ответило. Повторите действие.'));
        }, 15000);
      channel.port1.onmessage = e => {
        clearTimeout(timer);
        channel.port1.close();
        e.data.ok ? resolve(e.data.result) : reject(Error(e.data.error));
      };
      worker.postMessage({
        type: 'music',
        action,
        owner: uid,
        ...extra
      }, [channel.port2]);
    });
  }
  const pending = new Map();
  function nativeQuery(action, extra, context = config()) {
    return new Promise((resolve, reject) => {
      const request = crypto.randomUUID(),
        timer = setTimeout(() => {
          pending.delete(request);
          reject(Error('Хранилище не ответило'));
        }, 15000);
      pending.set(request, {
        resolve,
        reject,
        timer
      });
      SferaAndroid.musicFiles(JSON.stringify({
        ...context,
        action,
        request,
        ...extra
      }));
    });
  }
  window.sferaMusicReply = d => {
    const p = pending.get(d.request);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(d.request);
    d.error ? p.reject(Error(d.error)) : p.resolve(d.result);
  };
  async function account() {
    if (clearing) await clearing;
    if (accountLoading) {
      await accountLoading;
      return account();
    }
    if (!state.user?.id) return !!owner;
    if (owner === state.user.id) return true;
    accountLoading = initAccount();
    try {
      return await accountLoading;
    } finally {
      accountLoading = null;
    }
  }
  async function initAccount() {
    if (state.user?.local && sferaNetwork.strict()) return false;
    const uid = state.user?.id;
    if (!uid) return !!owner;
    if (uid === owner) return true;
    if (owner) await release();
    owner = uid;
    offlineButton.hidden = true;
    const accounts = (await localStore.get('device:music-accounts')) || [];
    await localStore.put('device:music-accounts', [...accounts.filter(a => a.id !== uid), {
      id: uid,
      name: state.user.name || state.user.username
    }]);
    await ready();
    if (!native) await rpc('authorize', {
      token: state.token || ''
    });
    await refreshStorage();
    const last = await localStore.get(owner + ':music-player');
    if (last?.queue?.length) {
      queue = last.queue.filter(isMusic).map(clean);
      for (const t of queue) tracks.set(t.id, t);
      index = Math.max(0, Math.min(last.index || 0, queue.length - 1));
      position = last.position || 0;
      duration = now()?.duration || 0;
      repeat = last.repeat || 0;
      shuffle = !!last.shuffle;
      dismissed = last.dismissed !== false;
      playbackId = last.playbackId || '';
      hidden = true;
      paint(true);
    }
    return true;
  }
  async function refreshStorage() {
    if (!owner) return;
    const uid = owner;
    const data = await rpc('list');
    if (uid !== owner) return;
    saved = (data || []).filter(r => r.complete === true);
    downloads = data || [];
    paint();
  }
  function stored(id) {
    return saved.find(t => t.id === id && t.complete !== false);
  }
  function source(t, exporting = false) {
    return '/_music/file?owner=' + encodeURIComponent(owner) + '&id=' + encodeURIComponent(t.id) + (exporting ? '&export=1' : '');
  }
  async function persist() {
    if (!owner) return;
    await localStore.put(owner + ':music-player', {
      queue,
      index,
      position,
      repeat,
      shuffle,
      dismissed,
      playbackId
    });
  }
  function status(t) {
    const d = downloads.find(x => x.id === t.id);
    if (d?.error) return d.error;
    if (stored(t.id)) return __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u043E\u0444\u043B\u0430\u0439\u043D");
    if (d?.active || d?.loaded > 0 && !d.complete) return __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 ") + Math.min(99, Math.floor(d.loaded / t.size * 100)) + '%';
    return fmt(t.duration) + ' · ' + bytes(t.size);
  }
  function button(label, ic, fn, cls = '') {
    const b = C.button(label, fn, 'music-button ' + cls);
    b.innerHTML = icon(ic);
    b.title = label;
    return b;
  }
  const bar = C.el('section', 'music-mini'),
    sheet = C.el('dialog', 'music-sheet'),
    cover = C.el('div', 'music-cover'),
    title = C.el('strong', 'music-title'),
    artist = C.el('span', 'music-artist'),
    detail = C.el('button', 'music-mini-title');
  bar.setAttribute('aria-label', __sferaText("\u041C\u0443\u0437\u044B\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043B\u0435\u0435\u0440"));
  bar.hidden = true;
  sheet.setAttribute('aria-label', __sferaText("\u0421\u0435\u0439\u0447\u0430\u0441 \u0438\u0433\u0440\u0430\u0435\u0442"));
  sheet.tabIndex = -1;
  document.body.append(sheet);
  const miniPrevious = button(__sferaText("\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \u0442\u0440\u0435\u043A"), 'previous', () => skip(-1), 'music-secondary'),
    miniPlay = button(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438"), 'play', toggle),
    miniNext = button(__sferaText("\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0442\u0440\u0435\u043A"), 'next', () => skip(1), 'music-secondary');
  detail.type = 'button';
  detail.onclick = open;
  detail.append(title, artist);
  const miniTime = C.el('output', 'music-mini-time'),
    miniVolume = document.createElement('input');
  miniVolume.type = 'range';
  miniVolume.min = 0;
  miniVolume.max = 1;
  miniVolume.step = .05;
  miniVolume.value = 1;
  miniVolume.className = 'music-volume';
  miniVolume.setAttribute('aria-label', __sferaText("\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0438"));
  miniVolume.oninput = () => {
    if (audio) audio.volume = Number(miniVolume.value);
  };
  if (native) miniVolume.hidden = true;
  const seek = document.createElement('input');
  seek.type = 'range';
  seek.min = 0;
  seek.max = 1000;
  seek.step = 1;
  seek.value = 0;
  seek.className = 'music-mini-seek';
  seek.setAttribute('aria-label', __sferaText("\u041F\u0435\u0440\u0435\u043C\u043E\u0442\u0430\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443"));
  seek.oninput = () => seekTo(Number(seek.value) * duration / 1000);
  bar.append(miniPrevious, miniPlay, miniNext, cover, detail, miniTime, miniVolume, button(__sferaText("\u041E\u0447\u0435\u0440\u0435\u0434\u044C \u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F"), 'more', open), button(__sferaText("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443"), 'close', stop), seek);
  $('.conversation').prepend(bar);
  let sheetParts = null;
  function mountBar() {
    if (hidden) return;
    const mobile = sferaMotion.mobile.matches;
    let anchor = null;
    if (!$('#auth').hidden && !state.user) anchor = $('#auth-title');else if (mobile) {
      const dialog = [...document.querySelectorAll('dialog[open]')].filter(d => d !== sheet && d.id !== 'call-dialog').at(-1);
      anchor = dialog?.querySelector('.settings-header,.screen-header,.profile-screen>.media-actions,.modal-heading');
      if (!anchor) anchor = $('#app').classList.contains('chat-open') ? $('.conversation-header') : $('.sidebar-toolbar');
    }
    if (anchor) {
      if (anchor.nextElementSibling !== bar) anchor.after(bar);
    } else if (bar.parentElement !== $('.conversation')) $('.conversation').prepend(bar);
  }
  function artwork(node, t) {
    const key = t?.cover || '';
    if (node.dataset.cover === key) return;
    node.dataset.cover = key;
    node.replaceChildren();
    if (key) {
      const img = new Image();
      img.src = key;
      img.alt = '';
      node.append(img);
    } else node.innerHTML = icon('music');
  }
  function paint(structural = false) {
    const t = now();
    bar.hidden = hidden || !t || !owner || sheet.open;
    document.body.classList.toggle('music-visible', !bar.hidden);
    for (const card of document.querySelectorAll('.music-card')) {
      const track = tracks.get(card.dataset.music);
      if (!track) continue;
      const active = !hidden && track.id === t?.id;
      const pending = downloads.find(d => d.id === track.id && d.active);
      card.classList.toggle('music-playing', active && playing);
      const play = card.querySelector('[data-music-play]');
      play.innerHTML = icon(active && playing ? 'pause' : 'play');
      play.setAttribute('aria-label', (active && playing ? __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C ") : __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 ")) + track.title);
      card.querySelector('.music-card-state').textContent = active ? (error || (buffering ? __sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430\u2026") : fmt(position) + ' / ' + fmt(duration))) + ' · ' + status(track) : status(track);
      card.querySelector('progress').value = pending ? Math.min(1, pending.loaded / track.size) : active && duration ? position / duration : 0;
      card.querySelector('.music-offline').hidden = !stored(track.id);
    }
    if (!t) return;
    title.textContent = t.title;
    artist.textContent = t.artist;
    miniTime.textContent = fmt(position);
    artwork(cover, t);
    miniPlay.innerHTML = icon(playing ? 'pause' : 'play');
    miniPlay.setAttribute('aria-label', playing ? __sferaText("\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443") : __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 \u043C\u0443\u0437\u044B\u043A\u0443"));
    miniPlay.setAttribute('aria-pressed', String(playing));
    if (document.activeElement !== seek) seek.value = duration ? position / duration * 1000 : 0;
    if (sheetParts) {
      const p = sheetParts;
      artwork(p.cover, t);
      p.title.textContent = t.title;
      p.artist.textContent = t.artist || t.name;
      p.time.textContent = fmt(position);
      p.duration.textContent = fmt(duration || t.duration);
      p.status.textContent = error || status(t);
      p.play.innerHTML = icon(playing ? 'pause' : 'play');
      p.play.setAttribute('aria-label', playing ? __sferaText("\u041F\u0430\u0443\u0437\u0430") : __sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438"));
      p.repeat.setAttribute('aria-pressed', String(repeat !== 0));
      p.repeat.title = [__sferaText("\u0411\u0435\u0437 \u043F\u043E\u0432\u0442\u043E\u0440\u0430"), __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C \u0442\u0440\u0435\u043A"), __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C \u043E\u0447\u0435\u0440\u0435\u0434\u044C")][repeat];
      p.repeat.dataset.mode = String(repeat);
      p.shuffle.setAttribute('aria-pressed', String(shuffle));
      if (document.activeElement !== p.seek) p.seek.value = duration ? position / duration * 1000 : 0;
      if (structural) paintQueue();
    }
    mountBar();
    if (Date.now() - lastPersist > 3000) {
      lastPersist = Date.now();
      void persist();
    }
  }
  async function startTrack(t, fromCard = false, resumePosition = 0) {
    await account();
    if (!owner) return;
    const version = ++epoch;
    error = '';
    buffering = true;
    dismissed = false;
    playbackId = crypto.randomUUID();
    hidden = false;
    basePause();
    if (fromCard) {
      queueChat = state.active;
      historyCursor = null;
      queue = state.messages.filter(m => isMusic(m.attachment)).map(m => clean({
        ...m.attachment,
        chat: queueChat,
        message: m.id,
        seq: m.seq
      }));
      if (!queue.some(x => x.id === t.id)) queue.push(t);
      queue = [...new Map(queue.map(x => [x.id, x])).values()];
      index = queue.findIndex(x => x.id === t.id);
    } else {
      index = queue.findIndex(x => x.id === t.id);
      if (index < 0) {
        queue = [t];
        index = 0;
      }
    }
    position = resumePosition;
    pendingSeek = native ? null : resumePosition;
    duration = t.duration || 0;
    playing = true;
    void persist();
    paint(true);
    try {
      if (native) {
        nativeCommand('queue', {
          tracks: queue,
          index,
          repeat,
          shuffle,
          position: Math.round(position * 1000)
        });
        nativeLoaded = true;
      } else {
        await rpc('load', {
          track: t,
          keep: sferaUI.device.autoMusic !== false
        });
        if (version !== epoch) return;
        audio.src = source(t);
        audio.load();
        await audio.play();
      }
    } catch (e) {
      if (version === epoch) {
        error = __sferaError(e.message);
        playing = false;
        toast(error);
      }
    } finally {
      if (version === epoch) {
        buffering = false;
        paint(true);
      }
    }
    if (fromCard && version === epoch) void more().catch(() => {});
  }
  async function more() {
    if (loadingHistory || !queueChat || historyCursor === false) return;
    const chat = queueChat,
      uid = owner;
    loadingHistory = true;
    try {
      const r = await api('/chats/' + chat + '/music-index' + (historyCursor ? '?before=' + historyCursor : ''));
      if (owner !== uid || chat !== queueChat) return;
      historyCursor = r.next || false;
      const additions = r.messages.map(m => clean({
        ...m.attachment,
        chat,
        message: m.id,
        seq: m.seq
      })).filter(t => isMusic(t) && !queue.some(q => q.id === t.id));
      for (const t of additions) tracks.set(t.id, t);
      queue.push(...additions);
      if (native && additions.length) nativeCommand('append', {
        tracks: additions
      });
      paintQueue();
      void persist();
    } finally {
      loadingHistory = false;
    }
  }
  async function toggle() {
    if (!now()) return;
    if (playing) {
      pause();
      return;
    }
    if (state.call) {
      toast(__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043F\u043E\u0441\u043B\u0435 \u0437\u0432\u043E\u043D\u043A\u0430"));
      return;
    }
    error = '';
    dismissed = false;
    playbackId = crypto.randomUUID();
    hidden = false;
    void persist();
    if (native) {
      if (!nativeLoaded || hidden) {
        const at = position;
        nativeCommand('queue', {
          tracks: queue,
          index,
          position: Math.round(at * 1000),
          repeat,
          shuffle
        });
        nativeLoaded = true;
      } else nativeCommand('play');
      playing = true;
    } else if (!audio.src) {
      const t = now(),
        at = position;
      await startTrack(t, false, at);
    } else {
      await rpc('authorize', {
        token: state.token || ''
      });
      await rpc('load', {
        track: now(),
        keep: sferaUI.device.autoMusic !== false
      });
      await audio.play();
    }
    paint();
  }
  function pause() {
    ++epoch;
    playing = false;
    resumeAfterCall = false;
    if (!owner) return;
    if (native) nativeCommand('pause');else audio.pause();
    paint();
  }
  function stop() {
    ++epoch;
    dismissed = true;
    playbackId = crypto.randomUUID();
    playing = false;
    buffering = false;
    resumeAfterCall = false;
    hidden = true;
    position = 0;
    if (native) {
      if (owner) nativeCommand('stop');
      nativeLoaded = false;
    } else {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    sheet.close();
    paint();
    syncSession();
    void persist();
  }
  function seekTo(seconds) {
    position = Math.max(0, Math.min(duration || now()?.duration || 0, seconds));
    if (native) nativeCommand('seek', {
      position: Math.round(position * 1000)
    });else if (audio.src) {
      if (audio.readyState >= 1) {
        pendingSeek = null;
        audio.currentTime = position;
      } else pendingSeek = position;
    }
    paint();
  }
  async function skip(delta) {
    if (delta < 0 && position > 3) {
      seekTo(0);
      return;
    }
    if (index + delta >= queue.length) await more();
    let next = shuffle && queue.length > 1 ? (index + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length : index + delta;
    if (next < 0 || next >= queue.length) {
      if (repeat === 2) next = (next + queue.length) % queue.length;else {
        pause();
        return;
      }
    }
    await startTrack(queue[next]);
  }
  async function exportTrack(t) {
    await account();
    downloads = downloads.filter(d => d.id !== t.id);
    if (!stored(t.id)) downloads.push({
      ...t,
      active: true,
      loaded: 0
    });
    paint();
    if (native) {
      SferaAndroid.musicExport(JSON.stringify({
        ...config(),
        track: t
      }));
      return;
    }
    // File System Access streams to the chosen file. Fallback navigation streams the same local copy.
    let handle = null;
    if (window.showSaveFilePicker) try {
      handle = await showSaveFilePicker({
        suggestedName: t.name
      });
    } catch (e) {
      if (e.name === 'AbortError') return;
      throw e;
    }
    await rpc('load', {
      track: t,
      keep: true
    });
    await refreshStorage();
    const url = source(t, true);
    if (handle) {
      const response = await fetch(url);
      if (!response.ok) throw Error('Не удалось открыть файл');
      const out = await handle.createWritable();
      try {
        await response.body.pipeTo(out);
      } catch (e) {
        await out.abort().catch(() => {});
        throw e;
      }
      toast(__sferaText("\u0424\u0430\u0439\u043B \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D"));
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = t.name;
      document.body.append(a);
      a.click();
      a.remove();
    }
    await refreshStorage();
  }
  async function removeTrack(t) {
    if (now()?.id === t.id) {
      pause();
      nativeLoaded = false;
      if (audio) {
        audio.removeAttribute('src');
        audio.load();
      }
    }
    await rpc('remove', {
      id: t.id
    });
    await refreshStorage();
  }
  function storageActions(target) {
    const current = () => typeof target === 'function' ? target() : target;
    return [C.row({
      label: __sferaText("\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0444\u0430\u0439\u043B"),
      icon: 'download',
      action: () => exportTrack(current())
    }), C.row({
      label: __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0434\u043B\u044F \u043E\u0444\u043B\u0430\u0439\u043D-\u043F\u0440\u043E\u0441\u043B\u0443\u0448\u0438\u0432\u0430\u043D\u0438\u044F"),
      icon: 'music',
      action: async () => {
        const t = current();
        await account();
        await rpc('load', {
          track: t,
          keep: true
        });
        await refreshStorage();
      }
    }), C.row({
      label: __sferaText("\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C / \u043E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0439 \u0442\u0440\u0435\u043A"),
      icon: 'pin',
      action: async () => {
        const t = current();
        await rpc('pin', {
          id: t.id,
          value: !stored(t.id)?.pinned
        });
        await refreshStorage();
      }
    }), C.row({
      label: __sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443 / \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0443\u044E \u043A\u043E\u043F\u0438\u044E"),
      icon: 'trash',
      action: () => removeTrack(current())
    })];
  }
  function paintQueue() {
    if (!sheetParts) return;
    const list = sheetParts.queue;
    list.replaceChildren();
    for (const [i, t] of queue.entries()) {
      const row = C.button(t.title, () => startTrack(t), 'music-queue-row');
      row.setAttribute('aria-current', String(i === index));
      const img = C.el('span', 'music-cover');
      artwork(img, t);
      row.append(img, C.el('span', null, t.title), C.el('small', null, fmt(t.duration)));
      list.append(row);
    }
    if (historyCursor !== false && queueChat) {
      const b = C.button(__sferaText("\u0415\u0449\u0451 \u043C\u0443\u0437\u044B\u043A\u0430 \u0438\u0437 \u0447\u0430\u0442\u0430"), more, 'music-more');
      b.textContent = __sferaText("\u0415\u0449\u0451 \u043C\u0443\u0437\u044B\u043A\u0430 \u0438\u0437 \u0447\u0430\u0442\u0430");
      list.append(b);
    }
  }
  function open() {
    if (!now()) return;
    sheet.replaceChildren();
    const header = C.el('header', 'music-sheet-header');
    header.append(C.el('h2', null, __sferaText('Сейчас играет')), button(__sferaText('Свернуть плеер'), 'chevron', () => sheet.close(), 'music-collapse'), button(__sferaText('Остановить музыку'), 'close', stop));
    const cover = C.el('div', 'music-art'),
      title = C.el('h3'),
      artist = C.el('p', 'music-artist'),
      slider = document.createElement('input');
    slider.type = 'range';
    slider.min = 0;
    slider.max = 1000;
    slider.value = 0;
    slider.setAttribute('aria-label', __sferaText("\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u043A\u043E\u043C\u043F\u043E\u0437\u0438\u0446\u0438\u0438"));
    slider.oninput = () => seekTo(Number(slider.value) * duration / 1000);
    const times = C.el('div', 'music-times'),
      time = C.el('output'),
      total = C.el('output');
    times.append(time, total);
    const controls = C.el('div', 'music-controls'),
      shuffleButton = button(__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0448\u0438\u0432\u0430\u043D\u0438\u0435"), 'shuffle', () => {
        shuffle = !shuffle;
        if (native) nativeCommand('shuffle', {
          value: shuffle
        });
        paint();
      }),
      repeatButton = button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440"), 'repeat', () => {
        repeat = (repeat + 1) % 3;
        if (native) nativeCommand('repeat', {
          value: repeat
        });
        paint();
      }),
      play = button(__sferaText("\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438"), 'play', toggle, 'music-main-play');
    controls.append(shuffleButton, button(__sferaText("\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439"), 'previous', () => skip(-1)), play, button(__sferaText("\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439"), 'next', () => skip(1)), repeatButton);
    const stateText = C.el('output', 'music-storage-status'),
      actions = C.el('details', 'music-actions'),
      summary = C.el('summary', null, __sferaText("\u0424\u0430\u0439\u043B \u0438 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435"));
    actions.append(summary, ...storageActions(now));
    const list = C.el('div', 'music-queue');
    sheetParts = {
      cover,
      title,
      artist,
      seek: slider,
      time,
      duration: total,
      play,
      shuffle: shuffleButton,
      repeat: repeatButton,
      status: stateText,
      queue: list
    };
    sheet.append(header, cover, title, artist, slider, times, controls, stateText, actions, C.el('h3', null, __sferaText("\u041E\u0447\u0435\u0440\u0435\u0434\u044C")), list);
    document.body.classList.add('music-sheet-open');
    sheet.showModal();
    sheet.focus({
      preventScroll: true
    });
    paint(true);
  }
  sheet.addEventListener('close', () => {
    document.body.classList.remove('music-sheet-open');
    sheetParts = null;
    if (!playing && !dismissed) stop();
    paint();
  });
  function markup(a) {
    const t = clean(a);
    tracks.set(t.id, t);
    return __sferaText("<div class=\"music-card\" data-music=\"{p0}\"><button class=\"music-button music-card-play\" data-music-play=\"{p1}\" aria-label=\"\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438 {p2}\">{p3}</button><div class=\"music-card-copy\"><strong>{p4}</strong><span>{p5}</span><small class=\"music-card-state\">{p6}</small></div><span class=\"music-offline\" {p7} title=\"\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u043E\u0444\u043B\u0430\u0439\u043D\">{p8}</span><button class=\"music-button\" data-music-export=\"{p9}\" aria-label=\"\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0444\u0430\u0439\u043B\">{p10}</button><button class=\"music-button\" data-music-more=\"{p11}\" aria-label=\"\u041C\u0443\u0437\u044B\u043A\u0430 \u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F\">{p12}</button><progress max=\"1\" value=\"0\" aria-label=\"\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u043A\u043E\u043C\u043F\u043E\u0437\u0438\u0446\u0438\u0438\"></progress></div>", esc(t.id), esc(t.id), esc(t.title), icon('play'), esc(t.title), esc(t.artist || t.name), esc(status(t)), stored(t.id) ? '' : 'hidden', icon('check'), esc(t.id), icon('download'), esc(t.id), icon('more'));
  }
  const baseAttachment = attachmentHtml;
  attachmentHtml = a => isMusic(a) ? markup(a) : baseAttachment(a);
  document.addEventListener('click', guard(async e => {
    const b = e.target.closest('[data-music-play],[data-music-export],[data-music-more]');
    if (!b) return;
    const id = b.dataset.musicPlay || b.dataset.musicExport || b.dataset.musicMore,
      t = tracks.get(id);
    if (!t) return;
    if (b.dataset.musicExport) await exportTrack(t);else if (b.dataset.musicMore) {
      if (now()?.id === id) open();else {
        modal(__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430"), '');
        $('#modal-body').append(C.row({
          label: t.title,
          icon: 'play',
          action: async () => {
            $('#modal').close();
            await startTrack(t, true);
            open();
          }
        }), ...storageActions(t));
      }
    } else if (now()?.id === id && !hidden) await toggle();else await startTrack(t, true);
  }));
  if (audio) {
    audio.preload = 'metadata';
    for (const event of ['loadedmetadata', 'timeupdate', 'durationchange', 'playing', 'pause', 'waiting', 'ended', 'error']) audio.addEventListener(event, () => {
      if (dismissed) { syncSession(); return; }
      duration = Number.isFinite(audio.duration) ? audio.duration : now()?.duration || 0;
      if (event === 'loadedmetadata' && pendingSeek !== null) {
        audio.currentTime = Math.min(duration, pendingSeek);
        pendingSeek = null;
      }
      position = pendingSeek ?? (audio.currentTime || 0);
      playing = !audio.paused;
      buffering = event === 'waiting';
      if (event === 'error') {
        error = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443 \u0438\u043B\u0438 \u0441\u043A\u0430\u0447\u0430\u0439\u0442\u0435 \u0444\u0430\u0439\u043B.");
        playing = false;
      }
      if (event === 'ended') {
        if (repeat === 1) {
          audio.currentTime = 0;
          void audio.play().catch(() => {});
        } else void skip(1);
      }
      paint();
      syncSession();
    });
  }
  function syncSession() {
    if (native || !navigator.mediaSession || !now()) return;
    if (dismissed) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      try { navigator.mediaSession.setPositionState(); } catch {}
      return;
    }
    const t = now();
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist,
      artwork: t.cover ? [{
        src: t.cover
      }] : []
    });
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    if (duration > 0 && Number.isFinite(duration)) try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(duration, position)
      });
    } catch {}
  }
  if (!native && navigator.mediaSession) for (const [action, fn] of Object.entries({
    play: () => {
      if (!playing) return toggle();
    },
    pause,
    stop,
    previoustrack: () => skip(-1),
    nexttrack: () => skip(1),
    seekto: d => seekTo(d.seekTime),
    seekbackward: d => seekTo(position - (d.seekOffset || 10)),
    seekforward: d => seekTo(position + (d.seekOffset || 10))
  })) try {
    navigator.mediaSession.setActionHandler(action, fn);
  } catch {}
  window.sferaMusicNative = d => {
    if (d.owner !== owner) return;
    if (d.playbackId && d.playbackId !== playbackId) return;
    if (d.dismissed) {
      dismissed = true; hidden = true; playing = false; buffering = false; nativeLoaded = false;
      if (sheet.open) sheet.close();
      paint(); void persist(); return;
    }
    if (dismissed) return;
    const selected = queue.findIndex(t => t.id === d.id),
      changed = selected >= 0 && selected !== index;
    if (selected >= 0) index = selected;
    position = d.position || 0;
    duration = d.duration || now()?.duration || 0;
    playing = !!d.playing;
    if (playing && d.id) hidden = false;
    buffering = !!d.buffering;
    error = d.error || '';
    repeat = d.repeat || 0;
    shuffle = !!d.shuffle;
    downloads = d.downloads || [];
    for (const item of downloads) if (item.complete && !stored(item.id)) {
      const t = tracks.get(item.id) || queue.find(t => t.id === item.id);
      if (t) saved.push({
        ...t,
        complete: true
      });
    }
    paint(changed);
  };
  const basePause = sferaPlayback.pauseAll;
  sferaPlayback.pauseAll = function (...args) {
    if (playing) pause();
    return basePause(...args);
  };
  const originalPeer = makePeer;
  makePeer = async function (...args) {
    const resume = resumeAfterCall || playing;
    pause();
    resumeAfterCall = resume;
    return originalPeer(...args);
  };
  const originalCallUI = callUI;
  callUI = function (...args) {
    const resume = playing;
    originalCallUI(...args);
    resumeAfterCall ||= resume;
  };
  const originalEnd = endCall;
  endCall = function (...args) {
    const resume = resumeAfterCall;
    resumeAfterCall = false;
    const result = originalEnd(...args);
    if (resume && !hidden && !state.call) void toggle().catch(() => {});
    return result;
  };
  document.addEventListener('play', e => {
    if (e.target !== audio && e.target instanceof HTMLMediaElement && playing) pause();
  }, true);
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !hidden && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest('input,textarea,button,select,[contenteditable="true"],[role="textbox"]')) {
      e.preventDefault();
      void toggle().catch(e => toast(e.message));
    }
  });
  async function release() {
    const uid = owner,
      snapshot = {
        queue,
        index,
        position,
        repeat,
        shuffle,
        dismissed,
        playbackId
      };
    ++epoch;
    hidden = true;
    playing = false;
    resumeAfterCall = false;
    let cleanup;
    if (native) {
      if (uid) nativeCommand('release');
    } else {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (worker && uid) cleanup = rpc('release').catch(() => {});
    }
    nativeLoaded = false;
    owner = '';
    queue = [];
    index = -1;
    tracks.clear();
    saved = [];
    downloads = [];
    bar.hidden = true;
    if (sheet.open) sheet.close();
    if (uid) await localStore.put(uid + ':music-player', snapshot);
    await cleanup;
  }
  function forget(uid) {
    if (!uid) return release();
    const context = {
      ...config(),
      owner: uid
    };
    ++epoch;
    playing = false;
    hidden = true;
    resumeAfterCall = false;
    nativeLoaded = false;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    bar.hidden = true;
    sheet.close();
    document.body.classList.remove('music-visible');
    owner = '';
    queue = [];
    index = -1;
    saved = [];
    downloads = [];
    tracks.clear();
    clearing = (async () => {
      try {
        await rpc('forget', {}, context);
      } finally {
        const accounts = (await localStore.get('device:music-accounts')) || [];
        await localStore.put('device:music-accounts', accounts.filter(a => a.id !== uid));
        await localStore.clear(uid + ':music-');
        offlineButton.hidden = true;
        if (native) SferaAndroid.music(JSON.stringify({
          ...context,
          action: 'release'
        }));
      }
    })();
    return clearing.finally(() => {
      clearing = null;
    });
  }
  const offlineButton = C.button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u0430\u044F \u043C\u0443\u0437\u044B\u043A\u0430 \u0431\u0435\u0437 \u0432\u0445\u043E\u0434\u0430"), async () => {
    const accounts = (await localStore.get('device:music-accounts')) || [];
    modal(__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430 \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"), '');
    for (const a of accounts) $('#modal-body').append(C.row({
      label: a.name,
      icon: 'music',
      action: async () => {
        if (owner !== a.id) {
          await release();
          owner = a.id;
          await ready();
          await rpc('authorize', {
            token: ''
          });
          await refreshStorage();
          queue = saved.map(clean);
          for (const t of queue) tracks.set(t.id, t);
          index = 0;
          position = 0;
          duration = now()?.duration || 0;
          queueChat = null;
          historyCursor = false;
          hidden = !now();
          dismissed = false;
        }
        $('#modal').close();
        if (now()) open();else toast(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u043A\u043E\u043F\u0438\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B"));
      }
    }));
  }, 'secondary music-offline-library');
  offlineButton.textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u0430\u044F \u043C\u0443\u0437\u044B\u043A\u0430");
  offlineButton.hidden = true;
  if (!native && !window.sfera?.credentials) {
    $('.auth-form').append(offlineButton);
    localStore.get('device:music-accounts').then(a => {
      offlineButton.hidden = !!state.user || !a?.length;
    });
  }
  const baseStart = start;
  start = async function (...args) {
    const result = await baseStart(...args);
    await account().catch(e => console.warn('Music storage:', e.message));
    return result;
  };
  const baseAuth = showAuth;
  showAuth = function (...args) {
    const r = baseAuth(...args);
    if (!native && !window.sfera?.credentials) localStore.get('device:music-accounts').then(a => offlineButton.hidden = !a?.length);
    return r;
  };
  if (!native) {
    void ready().catch(() => {});
    navigator.serviceWorker?.addEventListener('message', e => {
      if (e.data?.type === 'music-storage') void refreshStorage().catch(() => {});
    });
  }
  new MutationObserver(() => {
    if (!hidden) mountBar();
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'open', 'hidden']
  });
  window.addEventListener('resize', mountBar);
  window.addEventListener('pagehide', () => void persist());
  setInterval(() => {
    if (owner && (playing || sheet.open || downloads.some(d => d.active))) void refreshStorage().catch(() => {});
  }, 2000);
  async function settings() {
    await account();
    await refreshStorage();
    return C.group(__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430 \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"), [C.toggle(__sferaText("\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443"), sferaUI.device.autoMusic !== false, v => sferaUI.setLocal('autoMusic', v), __sferaText("\u0422\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043C\u043F\u043E\u0437\u0438\u0446\u0438\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0432\u044B \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0435. \u041B\u0438\u043C\u0438\u0442 512 \u041C\u0411.")), C.row({
      label: __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u0430\u044F \u043C\u0443\u0437\u044B\u043A\u0430"),
      icon: 'music',
      value: bytes(saved.reduce((n, t) => n + t.size, 0)),
      action: () => {
        modal(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u0430\u044F \u043C\u0443\u0437\u044B\u043A\u0430"), '');
        for (const track of saved) {
          const t = clean(track);
          $('#modal-body').append(C.row({
            label: t.title,
            hint: t.artist,
            icon: 'music',
            action: async () => {
              $('#modal').close();
              queue = saved.map(clean);
              await startTrack(t);
              open();
            }
          }));
        }
        if (!saved.length) $('#modal-body').textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0445 \u0442\u0440\u0435\u043A\u043E\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442");
      }
    }), C.row({
      label: __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043D\u0435\u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0451\u043D\u043D\u0443\u044E \u043C\u0443\u0437\u044B\u043A\u0443"),
      icon: 'trash',
      action: async () => {
        await rpc('clear', {
          current: now()?.id
        });
        await refreshStorage();
        toast(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u043A\u043E\u043F\u0438\u0438 \u043E\u0447\u0438\u0449\u0435\u043D\u044B. \u042D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B."));
      }
    })], __sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u043A\u043E\u043F\u0438\u044F \u0438 \xAB\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0444\u0430\u0439\u043B\xBB \u2014 \u0440\u0430\u0437\u043D\u044B\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F. \u0411\u0440\u0430\u0443\u0437\u0435\u0440 \u043C\u043E\u0436\u0435\u0442 \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u0440\u0438 \u043D\u0435\u0445\u0432\u0430\u0442\u043A\u0435 \u043C\u0435\u0441\u0442\u0430."));
  }
  return {
    isMusic,
    markup,
    settings,
    pause,
    stop,
    open,
    account,
    forget,
    refreshStorage,
    diagnostics: () => ({
      owner,
      queue,
      index,
      position,
      playing,
      saved,
      downloads,
      error,
      hidden,
      dismissed,
      playbackId
    })
  };
})();
