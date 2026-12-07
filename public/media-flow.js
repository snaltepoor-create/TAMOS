// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    fmt = seconds => sferaCall.format(seconds * 1000);
  let queue = [],
    running = false,
    recordingPending = false;
  const urls = new Map(),
    button = (label, fn) => {
      const b = C.button(label, fn, 'secondary');
      b.textContent = label;
      return b;
    };
  const url = item => {
    if (!urls.has(item.id)) urls.set(item.id, URL.createObjectURL(item.file));
    return urls.get(item.id);
  };
  function release(item) {
    if (urls.has(item.id)) {
      URL.revokeObjectURL(urls.get(item.id));
      urls.delete(item.id);
    }
  }
  function media(item, controls = true) {
    const type = item.file.type,
      node = document.createElement(type.startsWith('image/') ? 'img' : type.startsWith('video/') ? 'video' : type.startsWith('audio/') ? 'audio' : 'div');
    if (node.tagName === 'DIV') node.textContent = __sferaText("\u0424\u0430\u0439\u043B \xB7 ") + item.file.name;else {
      node.src = url(item);
      if (node.tagName === 'IMG') node.alt = item.file.name;else {
        node.controls = controls;
        node.preload = 'metadata';
        node.playsInline = true;
        node.onloadedmetadata = () => {
          if (Number.isFinite(node.duration)) item.duration = node.duration;
        };
      }
    }
    return node;
  }
  async function select(files, presentation = 'media', options = {}) {
    if (!state.active || !state.user) throw Error('Сначала выберите чат');
    return sferaMediaCompose.open({
      files,
      presentation,
      ...options,
      user: state.user.id,
      chat: state.active,
      onSend: sendSelection
    });
  }
  function clearSelection() {
    window.sferaMediaCompose?.close({
      force: true
    });
  }
  function picker(mode = 'media', capture = false) {
    const input = document.createElement('input'),
      presentation = mode === 'document' ? 'document' : 'media';
    input.type = 'file';
    input.multiple = !capture;
    input.accept = mode === 'music' ? 'audio/*' : mode === 'video' ? 'video/*' : mode === 'photo' ? 'image/*' : mode === 'media' ? 'image/*,video/*' : '';
    if (capture) input.capture = 'environment';
    input.onchange = guard(() => select([...input.files], presentation));
    input.click();
  }
  async function sendSelection({
    items,
    caption,
    album,
    albumId,
    compress,
    user,
    chat,
    accepted
  }) {
    const group = album ? albumId || null : null;
    for (const [i, item] of items.entries()) {
      if (state.user?.id !== user || state.active !== chat) throw Error('Переписка или аккаунт изменились. Отправка оставшихся вложений остановлена.');
      await enqueue(item.file, {
        id: item.id,
        clientId: item.id,
        user,
        chat,
        created: Date.now() + i,
        presentation: item.presentation,
        voice: item.voice,
        duration: item.duration,
        width: item.width,
        height: item.height,
        caption: window.SferaSharing ? SferaSharing.caption(i === 0 ? caption : '', {
          cover: item.cover,
          limit: window.sferaNetwork?.peerMode() ? 8000 : 16000
        }) : i === 0 ? caption : '',
        album: group,
        compress: compress && item.presentation === 'media'
      });
      accepted(item.id);
    }
  }
  async function compressed(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)),
        canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .82));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {
        type: 'image/jpeg'
      });
    } finally {
      bitmap.close();
    }
  }
  async function persist(row) {
    const {
      xhr,
      ...saved
    } = row;
    await localStore.put(row.user + ':media-outbox:' + row.id, saved);
  }
  async function drain() {
    if (running || !state.user || window.sferaNetwork?.strict()) return;
    running = true;
    try {
      for (const row of queue) {
        if (row.user !== state.user?.id || row.status !== 'queued') continue;
        row.status = row.compress && !row.prepared ? 'compressing' : 'uploading';
        row.error = null;
        draw();
        try {
          if (row.status === 'compressing') {
            row.file = await compressed(row.file);
            row.prepared = true;
            await persist(row);
            row.status = 'uploading';
            draw();
          }
          if (!row.attachment) {
            row.attachment = await sferaTransfers.send(row, draw);
            if (row.user === state.user?.id) await sferaCache.remember(row.attachment.id, row.file);
            await persist(row);
          }
          if (row.cancelled || row.user !== state.user?.id) continue;
          row.status = 'confirming';
          draw();
          const result = await post('/chats/' + row.chat + '/messages', {
            text: row.caption,
            attachment: row.attachment.id,
            presentation: row.presentation,
            duration: row.duration,
            voice: row.voice === true,
            sticker: row.sticker === true,
            album: row.album,
            client_id: row.id
          });
          await localStore.remove(row.user + ':media-outbox:' + row.id);
          row.status = 'done';
          if (state.active === row.chat && !state.messages.some(m => m.id === result.id)) {
            state.messages.push(result);
            state.messages.sort((a, b) => a.seq - b.seq);
          }
          if (row.inlineVoice) {
            const key = voiceKey(row.user, row.chat),
              saved = await localStore.get(key);
            if (saved?.id === row.id) await localStore.remove(key);
          }
          if (voiceDraft?.id === row.id) {
            voiceDraft = null;
            clearVoiceUI();
          }
          row.progress = 1;
          draw();
          await new Promise(resolve => setTimeout(resolve, 250));
          queue = queue.filter(x => x !== row);
          release(row);
          renderMessages();
        } catch (e) {
          if (row.cancelled) continue;
          row.status = window.sferaNetwork?.strict() ? 'queued' : 'failed';
          row.error = __sferaError(e.message);
          await persist(row);
          draw();
        }
      }
      queue = queue.filter(r => r.status !== 'done');
      await refreshChats().catch(() => {});
    } finally {
      running = false;
    }
  }
  const pendingNodes = new Map();
  function draw() {
    const list = $('#message-list'),
      near = list.scrollHeight - list.scrollTop - list.clientHeight < 70,
      top = list.scrollTop,
      visible = new Set();
    for (const node of list.querySelectorAll('[data-upload-shadow]')) {
      node.hidden = false;
      delete node.dataset.uploadShadow;
    }
    for (const row of queue.filter(r => r.user === state.user?.id && r.chat === state.active && r.status !== 'removed' && !(r.inlineVoice && voiceDraft?.id === r.id))) {
      visible.add(row.id);
      const echoed = state.messages.find(m => m.client_id === row.id);
      const real = echoed && list.querySelector('[data-message="' + echoed.id + '"]');
      if (real) {
        real.hidden = true;
        real.dataset.uploadShadow = row.id;
      }
      let article = pendingNodes.get(row.id);
      if (!article) {
        article = C.el('article', 'message-row own pending-media-row');
        article.dataset.pending = row.id;
        const bubble = C.el('div', 'message-bubble pending-media'),
          visual = C.el('div', 'pending-preview');
        if (row.width > 0 && row.height > 0) {
          visual.dataset.fixedRatio = 'true';
          visual.style.aspectRatio = row.width + '/' + row.height;
        }
        visual.append(media(row, false));
        const overlay = C.el('div', 'pending-overlay'),
          ring = C.el('div', 'pending-ring'),
          percent = C.el('output', 'media-progress-value'),
          status = C.el('small', 'pending-state');
        ring.setAttribute('role', 'progressbar');
        ring.setAttribute('aria-valuemin', '0');
        ring.setAttribute('aria-valuemax', '100');
        ring.append(percent);
        const retry = button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), async () => {
          row.status = 'queued';
          await persist(row);
          drain();
        });
        retry.className = 'media-retry';
        const cancel = C.button(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443"), async () => {
          row.cancelled = true;
          row.xhr?.abort();
          void sferaTransfers.cancel(row.id);
          row.status = 'removed';
          await localStore.remove(row.user + ':media-outbox:' + row.id);
          queue = queue.filter(r => r !== row);
          release(row);
          draw();
        }, 'media-cancel');
        cancel.innerHTML = icon('close');
        ring.append(cancel);
        overlay.append(ring, retry, status);
        visual.append(overlay);
        bubble.append(visual);
        const meta = C.el('div', 'message-meta', new Date(row.created).toLocaleTimeString(__sferaLocaleTag(), {
          hour: '2-digit',
          minute: '2-digit'
        }));
        bubble.append(meta);
        if (row.caption) bubble.append(C.el('p', 'message-text', window.SferaSharing ? SferaSharing.summary(row.caption) : row.caption));
        article.append(bubble);
        pendingNodes.set(row.id, article);
      }
      article.dataset.album = row.album ? row.user + ':' + row.album : '';
      article.dataset.status = row.status;
      const ring = article.querySelector('.pending-ring'),
        percent = article.querySelector('.media-progress-value'),
        status = article.querySelector('.pending-state'),
        value = Math.max(0, Math.min(100, Math.round((row.progress || 0) * 100)));
      ring.style.setProperty('--progress', value + '%');
      ring.setAttribute('aria-valuenow', String(value));
      ring.setAttribute('aria-label', row.status === 'done' ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E") : row.status === 'confirming' ? __sferaText("\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F") : row.status === 'compressing' ? __sferaText("\u0421\u0436\u0430\u0442\u0438\u0435 \u0444\u043E\u0442\u043E") : value + __sferaText("% \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E"));
      percent.textContent = row.status === 'done' ? '✓' : row.status === 'failed' ? '!' : ['compressing', 'queued'].includes(row.status) ? '…' : row.status === 'confirming' ? '…' : value + '%';
      status.textContent = row.status === 'failed' ? __sferaText("\u041D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E") : row.status === 'compressing' ? __sferaText("\u0421\u0436\u0430\u0442\u0438\u0435") : row.status === 'confirming' ? __sferaText("\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F") : row.status === 'queued' ? __sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430") : '';
      status.title = row.error || '';
      article.querySelector('.media-retry').hidden = row.status !== 'failed';
      const cancel = article.querySelector('.media-cancel');
      cancel.hidden = row.status === 'done';
      cancel.disabled = row.status === 'confirming';
      if (article.parentNode !== list && !article.closest('.message-album')) list.append(article);
    }
    for (const [id, node] of pendingNodes) if (!visible.has(id)) {
      node.remove();
      pendingNodes.delete(id);
    }
    albums();
    updateVoiceStatus();
    if (near) list.scrollTop = list.scrollHeight;else list.scrollTop = top;
  }
  function albums() {
    const list = $('#message-list'),
      rows = [...list.children].flatMap(n => n.classList.contains('message-album') ? [...n.children] : [n]);
    const keyed = rows.map(row => {
      const m = state.messages.find(m => m.id === row.dataset.message);
      return {
        row,
        key: row.dataset.album || (m?.attachment?.album ? m.sender + ':' + m.attachment.album : '')
      };
    });
    const signature = keyed.map(({
      row,
      key
    }) => (row.dataset.message || row.dataset.pending || row.className) + ':' + key).join('|');
    if (list.dataset.albumSignature === signature) return;
    list.dataset.albumSignature = signature;
    for (const group of [...list.querySelectorAll('.message-album')]) group.replaceWith(...group.children);
    let group = null,
      previous = '';
    for (const {
      row,
      key
    } of keyed) {
      if (!key) {
        group = null;
        previous = '';
        continue;
      }
      if (key !== previous) {
        group = C.el('section', 'message-album');
        group.setAttribute('aria-label', __sferaText("\u0410\u043B\u044C\u0431\u043E\u043C"));
        list.insertBefore(group, row);
      }
      group.append(row);
      previous = key;
    }
  }
  const baseRender = renderMessages;
  renderMessages = function (...args) {
    const list = $('#message-list'),
      near = list.scrollHeight - list.scrollTop - list.clientHeight < 110,
      anchor = [...list.querySelectorAll('[data-message]')].find(n => n.getBoundingClientRect().bottom > list.getBoundingClientRect().top),
      offset = anchor?.getBoundingClientRect().top;
    for (const group of [...list.querySelectorAll('.message-album')]) group.replaceWith(...group.children);
    for (const node of pendingNodes.values()) node.remove();
    delete list.dataset.albumSignature;
    const result = baseRender(...args);
    draw();
    if (!near && anchor?.isConnected) list.scrollTop += anchor.getBoundingClientRect().top - offset;else if (near) list.scrollTop = list.scrollHeight;
    return result;
  };
  const baseStart = start;
  start = async function (...args) {
    const result = await baseStart(...args);
    queue = await localStore.list(state.user.id + ':media-outbox:');
    for (const row of queue) if (row.status !== 'failed') row.status = 'queued';
    draw();
    drain();
    return result;
  };
  const baseLogout = showAuth;
  showAuth = function (...args) {
    for (const row of queue) {
      row.cancelled = true;
      row.xhr?.abort();
      release(row);
    }
    queue = [];
    clearSelection();
    recorder?.cleanup?.();
    return baseLogout(...args);
  };
  window.addEventListener('online', () => drain());
  setInterval(() => {
    if (queue.some(r => r.status === 'queued')) drain();
  }, 4000);
  upload = file => select([file], 'media');
  const baseAttachment = attachmentHtml,
    originalAttachment = a => a?.mime?.startsWith('audio/') ? sferaPlayback.markup(a) : baseAttachment(a);
  attachmentHtml = a => a?.presentation === 'document' ? `<button class="file-card attachment-document" data-download="${esc(a.id)}" data-name="${esc(a.name)}">${esc(a.name)} · ${bytes(a.size)}</button>` : originalAttachment(a).replace('<audio ', '<audio data-duration="' + (Number(a?.duration) || 0) + '" ').replace('preload="none"', 'preload="metadata"') + (a?.mime?.startsWith('video/') && a.duration ? '<small class="media-duration">' + fmt(a.duration) + '</small>' : '');
  const input = $('#file-input');
  input.multiple = true;
  input.onchange = guard(async () => {
    await select([...input.files]);
    input.value = '';
  });
  $('#message-list').ondrop = guard(async e => {
    e.preventDefault();
    await select([...e.dataTransfer.files]);
  });
  // Replace only attachment picker actions; keep polls, contacts and location tools.

  let voiceDraft = null,
    voicePanel = null,
    recordingEpoch = 0;
  const voiceKey = (uid, chat) => uid + ':voice-draft:' + chat;
  function clearVoiceUI() {
    if (voicePanel) {
      sferaPlayback.dispose(voicePanel.querySelector('.voice-player'));
      voicePanel.remove();
      voicePanel = null;
    }
    document.body.classList.remove('voice-composing');
  }
  function voiceShell() {
    clearVoiceUI();
    voicePanel = C.el('div', 'voice-composer');
    voicePanel.id = 'voice-composer';
    $('#composer').append(voicePanel);
    document.body.classList.add('voice-composing');
    return voicePanel;
  }
  function voiceButton(label, ic, fn) {
    const b = C.button(label, fn, 'voice-action');
    b.innerHTML = icon(ic);
    b.title = label;
    return b;
  }
  async function removeVoice() {
    const draft = voiceDraft;
    if (!draft) return;
    const row = queue.find(x => x.id === draft.id);
    if (row?.status === 'confirming') return;
    if (row) {
      row.cancelled = true;
      row.xhr?.abort();
      sferaTransfers.cancel(row.id);
      queue = queue.filter(x => x !== row);
      await localStore.remove(row.user + ':media-outbox:' + row.id);
      release(row);
    }
    voiceDraft = null;
    clearVoiceUI();
    await localStore.remove(voiceKey(draft.user, draft.chat));
    draw();
  }
  async function enqueue(file, extra = {}) {
    if (window.sferaNetwork?.peerMode()) {
      const cid = extra.chat || state.active,
        prepared = extra.compress ? await compressed(file) : file;
      return sferaNetworkFiles.send(prepared, {
        ...extra,
        chat: cid,
        progress: p => {
          if (state.active === cid) $('#composer-status').textContent = __sferaText("\u0428\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u0438\u0435 ") + Math.round(p * 100) + '%';
        }
      });
    }
    const row = {
      id: crypto.randomUUID(),
      file,
      user: state.user.id,
      chat: state.active,
      created: Date.now(),
      status: 'queued',
      caption: '',
      presentation: 'media',
      progress: null,
      ...extra
    };
    await persist(row);
    queue.push(row);
    draw();
    void drain();
    return row;
  }
  async function sendVoice() {
    const draft = voiceDraft;
    if (!draft || draft.chat !== state.active || draft.user !== state.user?.id) return;
    sferaPlayback.pause(voicePanel?.querySelector('audio'));
    let row = queue.find(x => x.id === draft.id);
    if (row) {
      if (row.status !== 'failed') return;
      row.status = 'queued';
      row.error = null;
      await persist(row);
      draw();
      void drain();
    } else await enqueue(draft.file, {
      ...draft,
      inlineVoice: true,
      voice: true
    });
  }
  function updateVoiceStatus() {
    if (!voicePanel || !voiceDraft) return;
    const row = queue.find(x => x.id === voiceDraft.id),
      send = voicePanel.querySelector('.voice-send'),
      remove = voicePanel.querySelector('.voice-remove'),
      status = voicePanel.querySelector('.voice-send-status');
    if (!send) return;
    const sending = !!row && !['failed', 'done'].includes(row.status);
    send.disabled = sending;
    remove.disabled = row?.status === 'confirming';
    send.title = row?.status === 'failed' ? __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443") : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435");
    send.setAttribute('aria-label', send.title);
    status.textContent = row?.status === 'failed' ? __sferaText("\u041D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0443.") : sending ? row.progress != null ? Math.round(row.progress * 100) + '%' : __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430\u2026") : '';
    status.hidden = !status.textContent;
  }
  function showVoice() {
    if (!voiceDraft || voiceDraft.chat !== state.active) return;
    const panel = voiceShell(),
      remove = voiceButton(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C"), 'trash', removeVoice),
      player = sferaPlayback.create(voiceDraft.file, voiceDraft.duration),
      send = voiceButton(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435"), 'send', sendVoice),
      status = C.el('output', 'voice-send-status');
    remove.classList.add('voice-remove');
    send.classList.add('voice-send');
    player.classList.add('voice-inline-preview');
    status.setAttribute('role', 'status');
    panel.append(remove, player, send, status);
    updateVoiceStatus();
  }
  record = async function (video = false) {
    if (recorder) {
      if (recorder.state === 'recording') recorder.stop();
      return;
    }
    if (recordingPending || voiceDraft) return;
    if (state.call) throw Error('Завершите звонок перед записью');
    if (!state.active) throw Error('Выберите чат');
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Для записи нужен HTTPS');
    recordingPending = true;
    const cid = state.active,
      uid = state.user.id,
      epoch = ++recordingEpoch;
    let stream, context;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video
      });
      if (state.call || epoch !== recordingEpoch || state.active !== cid || state.user?.id !== uid) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      sferaPlayback.pauseAll();
      await sferaComposer.closePicker(false);
      const types = video ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const mime = types.find(t => MediaRecorder.isTypeSupported(t)),
        rec = new MediaRecorder(stream, mime ? {
          mimeType: mime
        } : {}),
        chunks = [];
      recorder = rec;
      const panel = voiceShell(),
        time = C.el('output', 'recording-time', '00:00'),
        dot = C.el('span', 'recording-dot'),
        wave = C.el('canvas', 'recording-wave');
      wave.width = 100;
      wave.height = 30;
      wave.setAttribute('aria-label', __sferaText("\u0423\u0440\u043E\u0432\u0435\u043D\u044C \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0430"));
      const remove = voiceButton(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C"), 'trash', () => {
          rec.cancelled = true;
          rec.stop();
        }),
        stop = voiceButton(__sferaText("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C"), 'stop', () => rec.stop());
      panel.append(remove, dot, time, wave, stop);
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize),
        levels = Array(25).fill(0);
      let started = null,
        stopped = false;
      const tick = () => {
        if (started == null) return;
        time.textContent = sferaCall.format(sferaCall.now() - started);
        analyser.getByteTimeDomainData(samples);
        levels.push(Math.sqrt(samples.reduce((sum, v) => sum + (v - 128) ** 2, 0) / samples.length) / 128);
        levels.shift();
        const ctx = wave.getContext('2d');
        ctx.clearRect(0, 0, 100, 30);
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent');
        levels.forEach((v, i) => {
          const h = Math.max(2, Math.min(30, v * 100));
          ctx.fillRect(i * 4, 15 - h / 2, 2, h);
        });
      };
      const ticker = setInterval(tick, 100),
        limit = setTimeout(() => {
          if (rec.state === 'recording') rec.stop();
        }, 180000);
      rec.onstart = () => {
        started = sferaCall.now();
      };
      rec.cleanup = () => {
        rec.cancelled = true;
        clearInterval(ticker);
        clearTimeout(limit);
        stream.getTracks().forEach(t => t.stop());
        context.close().catch(() => {});
        if (rec.state === 'recording') rec.stop();
      };
      rec.ondataavailable = e => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = () => {
        rec.cancelled = true;
        toast(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0430\u0443\u0434\u0438\u043E. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D."));
        rec.cleanup();
      };
      rec.onstop = async () => {
        if (stopped) return;
        stopped = true;
        recordingPending = true;
        const elapsed = started == null ? 0 : (sferaCall.now() - started) / 1000;
        clearInterval(ticker);
        clearTimeout(limit);
        stream.getTracks().forEach(t => t.stop());
        recorder = null;
        rec.cleanup = null;
        await context.close().catch(() => {});
        try {
          if (rec.cancelled || epoch !== recordingEpoch || state.user?.id !== uid || state.active !== cid) {
            if (voicePanel === panel) clearVoiceUI();
            return;
          }
          panel.replaceChildren(C.el('output', null, __sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u0437\u0430\u043F\u0438\u0441\u0438\u2026")));
          const contentType = rec.mimeType || mime || 'audio/webm',
            extension = contentType.includes('mp4') ? video ? 'mp4' : 'm4a' : contentType.includes('ogg') ? 'ogg' : 'webm',
            file = new File(chunks, (video ? __sferaText("\u0412\u0438\u0434\u0435\u043E") : __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435")) + '.' + extension, {
              type: contentType
            });
          if (!file.size) throw Error('Микрофон не записал звук. Попробуйте ещё раз.');
          let duration = elapsed;
          if (!video) {
            const decoder = new AudioContext();
            try {
              duration = (await decoder.decodeAudioData(await file.arrayBuffer())).duration;
            } catch (error) {
              console.warn('Sfera recording decode:', error.name);
              const probe = new Audio();
              const src = URL.createObjectURL(file);
              try {
                await new Promise((resolve, reject) => {
                  const timeout = setTimeout(() => reject(Error('Не удалось прочитать запись')), 5000);
                  probe.onloadedmetadata = () => {
                    clearTimeout(timeout);
                    resolve();
                  };
                  probe.onerror = () => {
                    clearTimeout(timeout);
                    reject(Error('Формат записи не поддерживается'));
                  };
                  probe.src = src;
                });
                if (Number.isFinite(probe.duration)) duration = probe.duration;
              } finally {
                URL.revokeObjectURL(src);
              }
            } finally {
              await decoder.close();
            }
          }
          if (epoch !== recordingEpoch || state.active !== cid || state.user?.id !== uid) return;
          if (video) {
            clearVoiceUI();
            file.sferaDuration = duration;
            await select([file]);
          } else {
            voiceDraft = {
              id: crypto.randomUUID(),
              user: uid,
              chat: cid,
              file,
              duration
            };
            await localStore.put(voiceKey(uid, cid), voiceDraft);
            showVoice();
          }
        } catch (e) {
          clearVoiceUI();
          toast(__sferaError(e.message) || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C"));
        } finally {
          recordingPending = false;
        }
      };
      rec.start(250);
    } catch (e) {
      stream?.getTracks().forEach(t => t.stop());
      context?.close().catch(() => {});
      clearVoiceUI();
      throw e;
    } finally {
      recordingPending = false;
    }
  };
  const selectVoiceChat = selectChat;
  selectChat = async function (cid) {
    if (state.active !== cid) {
      recordingEpoch++;
      recorder?.cleanup?.();
      clearVoiceUI();
      voiceDraft = null;
    }
    await selectVoiceChat(cid);
    if (state.active !== cid || !state.user) return;
    const uid = state.user.id,
      draft = await localStore.get(voiceKey(uid, cid));
    if (state.user?.id === uid && state.active === cid && draft) {
      voiceDraft = draft;
      showVoice();
    }
  };
  const logoutVoice = showAuth;
  showAuth = function (...args) {
    recordingEpoch++;
    voiceDraft = null;
    clearVoiceUI();
    return logoutVoice(...args);
  };
  $('#record-button').onclick = guard(() => record(false));
  window.sferaMediaFlow = {
    select,
    picker,
    drain,
    draw,
    enqueue
  };
})();
