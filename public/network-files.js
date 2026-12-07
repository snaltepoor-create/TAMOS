// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
"use strict";

(() => {
  const N = sferaNetwork,
    C = UIComponents,
    PREFIX = '@sfera-attachment-v1:',
    jobs = new Map(),
    buffers = new Map();
  let refreshing = false,
    cacheOwner = null,
    lastRefresh = 0,
    refreshTimer = null;
  const urls = new Map(),
    urlExpiry = new Map();
  function ownCache() {
    const owner = state.user?.id;
    if (owner !== cacheOwner) {
      for (const [id, url] of urls) {
        URL.revokeObjectURL(url);
        state.blobs.delete(id);
      }
      urls.clear();
      urlExpiry.clear();
      buffers.clear();
      jobs.clear();
      cacheOwner = owner;
    }
    return owner;
  }
  const diagnostics = {
      nativeRpc: {
        count: 0,
        totalMs: 0,
        maxMs: 0
      },
      uiRefresh: {
        count: 0,
        totalMs: 0,
        maxMs: 0
      },
      operations: {}
    },
    record = (key, start) => {
      const ms = Math.round(performance.now() - start),
        m = diagnostics[key];
      m.count++;
      m.totalMs += ms;
      m.maxMs = Math.max(m.maxMs, ms);
    };
  const id = v => typeof v === 'string' && /^b-[a-f0-9]{64}$/.test(v),
    pause = ms => new Promise(r => setTimeout(r, ms)),
    rpc = async v => {
      const start = performance.now();
      try {
        return await N.rpc('file', v);
      } finally {
        record('nativeRpc', start);
        const ms = Math.round(performance.now() - start),
          m = diagnostics.operations[v.op] ??= {
            count: 0,
            totalMs: 0,
            maxMs: 0
          };
        m.count++;
        m.totalMs += ms;
        m.maxMs = Math.max(m.maxMs, ms);
      }
    };
  const encode = b => {
    let s = '';
    for (const x of b) s += String.fromCharCode(x);
    return btoa(s);
  };
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function summary(text) {
    if (!text?.startsWith(PREFIX)) return text;
    try {
      const d = JSON.parse(text.slice(PREFIX.length));
      return d.name + (d.caption ? ' · ' + d.caption : '');
    } catch {
      return __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435");
    }
  }
  async function send(file, {
    caption = '',
    presentation = 'media',
    voice = false,
    duration = null,
    chat = state.active,
    clientId = crypto.randomUUID(),
    progress = () => {}
  } = {}) {
    if (file.size > 32 * 1024 * 1024) throw Error('В локальной сети максимум 32 МБ на вложение');
    const owner = state.user?.id;
    const d = await rpc({
      op: 'begin',
      name: (file.name || __sferaText("\u0424\u0430\u0439\u043B")).slice(0, 200),
      mime: file.type || 'application/octet-stream',
      size: file.size,
      chat,
      clientId,
      caption: caption.slice(0, 8000),
      presentation,
      voice,
      duration
    });
    for (let i = 0; i < d.chunks; i++) {
      if (state.user?.id !== owner) throw Error('Профиль изменился');
      await rpc({
        op: 'chunk',
        id: d.id,
        index: i,
        data: encode(new Uint8Array(await file.slice(i * 65536, (i + 1) * 65536).arrayBuffer()))
      });
      progress((i + 1) / d.chunks);
      await pause(75);
    }
    const result = await rpc({
      op: 'finish',
      id: d.id
    });
    if (state.user?.id !== owner) throw Error('Профиль изменился');
    await N.enqueueFile(result, chat, clientId);
    await rpc({
      op: 'queued',
      id: d.id
    });
    await refresh();
    return result.attachment;
  }
  async function completed(fileId, {
    signal,
    progress
  } = {}) {
    const uid = state.user?.id;
    let info = await rpc({
      op: 'status',
      id: fileId
    });
    if (!info.received) info = await rpc({
      op: 'fetch',
      id: fileId
    });
    const until = Date.now() + 180000;
    while (!info.received) {
      if (signal?.aborted) throw new DOMException(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E"), 'AbortError');
      if (state.user?.id !== uid) throw Error('Профиль изменился');
      if (info.state === 'failed' || info.state === 'expired') throw Error(__sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0444\u0430\u0439\u043B: ") + info.error);
      if (Date.now() > until) throw Error('Передача продолжается. Повторите открытие файла позже.');
      progress?.(Math.round(info.progress * info.size), info.size);
      await pause(500);
      info = await rpc({
        op: 'status',
        id: fileId
      });
    }
    return info;
  }
  async function blob(fileId, {
    signal,
    progress
  } = {}) {
    ownCache();
    if (!id(fileId)) throw Error('Неизвестное вложение');
    if (buffers.has(fileId)) return buffers.get(fileId);
    const uid = state.user?.id;
    const task = (async () => {
      const info = await completed(fileId, {
        signal,
        progress
      });
      const parts = [];
      for (let i = 0; i < info.chunks; i++) {
        if (signal?.aborted) throw new DOMException(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E"), 'AbortError');
        if (state.user?.id !== uid) throw Error('Профиль изменился');
        const count = Math.min(8, info.chunks - i),
          batch = await rpc({
            op: 'read-batch',
            id: fileId,
            index: i,
            count
          });
        for (const part of batch.parts) parts.push(decode(part));
        i += count - 1;
        progress?.(Math.min(info.size, (i + 1) * 65536), info.size);
        await pause(0);
      }
      const data = new Blob(parts, {
        type: info.mime
      });
      if (state.user?.id !== uid) throw Error('Профиль изменился');
      return data;
    })().catch(e => {
      buffers.delete(fileId);
      throw e;
    });
    buffers.set(fileId, task);
    while (buffers.size > 2) buffers.delete(buffers.keys().next().value);
    return task;
  }
  async function load(fileId) {
    const owner = ownCache();
    if (state.blobs.has(fileId) && (!urlExpiry.has(fileId) || urlExpiry.get(fileId) > Date.now())) return state.blobs.get(fileId);
    state.blobs.delete(fileId);
    const task = (async () => {
      await completed(fileId);
      const result = await rpc({
        op: 'stream',
        id: fileId
      });
      if (ownCache() !== owner) throw Error('Профиль изменился');
      return new URL(result.url, location.origin).href;
    })().then(url => {
      urls.set(fileId, url);
      urlExpiry.set(fileId, Date.now() + 23 * 3600000);
      state.blobs.set(fileId, url);
      return url;
    }).catch(e => {
      state.blobs.delete(fileId);
      throw e;
    });
    state.blobs.set(fileId, task);
    return task;
  }
  async function save(fileId, name) {
    const data = await blob(fileId);
    if (window.SferaAndroid?.saveFile) {
      const encoded = await new Promise(resolve => {
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(',')[1]);
        r.readAsDataURL(data);
      });
      SferaAndroid.saveFile(name || __sferaText("\u0424\u0430\u0439\u043B"), data.type, encoded);
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data);
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    a.download = name || __sferaText("\u0424\u0430\u0439\u043B");
    a.click();
  }
  async function refresh() {
    if (refreshing || !N.peerMode() || !state.user) return;
    ownCache();
    const owner = state.user.id,
      started = performance.now();
    refreshing = true;
    try {
      const rows = await rpc({
        op: 'list'
      });
      if (ownCache() !== owner) return;
      for (const row of rows) {
        jobs.set(row.id, row);
        if (row.pendingMetadata) {
          const message = await rpc({
            op: 'message',
            id: row.id
          });
          await N.enqueueFile(message, message.chat, message.clientId);
          await rpc({
            op: 'queued',
            id: row.id
          });
        }
      }
      draw();
      lastRefresh = Date.now();
    } finally {
      record('uiRefresh', started);
      refreshing = false;
    }
  }
  function draw() {
    for (const pending of state.outbox.filter(r => r.chat === state.active && r.payload.text?.startsWith(PREFIX))) {
      let d;
      try {
        d = JSON.parse(pending.payload.text.slice(PREFIX.length));
      } catch {
        continue;
      }
      const row = document.querySelector('[data-outbox="' + CSS.escape(pending.id) + '"] .message-bubble'),
        job = jobs.get(d.id);
      if (row && job) {
        let label = row.querySelector('.p2p-file-state');
        if (!label) {
          label = C.el('div', 'message-meta p2p-file-state');
          row.append(label);
        }
        label.textContent = __sferaText("\u041C\u0435\u0442\u0430\u0434\u0430\u043D\u043D\u044B\u0435 \u0436\u0434\u0443\u0442 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \xB7 \u0444\u0430\u0439\u043B ") + (job.state === 'stored' ? __sferaText("\u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u043D\u0430 \u0443\u0437\u043B\u0435") : job.state === 'uploading' ? __sferaText("\u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F ") + Math.round(job.progress * 100) + '%' : __sferaText("\u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435")) + ' · ' + job.copies + __sferaText(" \u043A\u043E\u043F\u0438\u0439 \u0444\u0430\u0439\u043B\u0430");
      }
    }
    for (const m of state.messages.filter(m => m.attachment?.p2p)) {
      const a = m.attachment,
        row = document.querySelector('[data-message="' + CSS.escape(m.id) + '"] .message-bubble');
      if (!row) continue;
      let status = row.querySelector('.p2p-file-state');
      if (!status) {
        status = C.el('div', 'message-meta p2p-file-state');
        row.append(status);
      }
      const j = jobs.get(a.id);
      status.textContent = __sferaText("\u041C\u0435\u0442\u0430\u0434\u0430\u043D\u043D\u044B\u0435 \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \xB7 ") + (j?.received ? __sferaText("\u0444\u0430\u0439\u043B \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435") : __sferaText("\u0444\u0430\u0439\u043B \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0435\u043D")) + ' · ' + (j?.copies || 0) + __sferaText(" \u043A\u043E\u043F\u0438\u0439 \u043D\u0430 \u0443\u0437\u043B\u0430\u0445") + (j?.state === 'uploading' ? __sferaText(" \xB7 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 ") + Math.round(j.progress * 100) + '%' : j?.state === 'downloading' ? __sferaText(" \xB7 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435 ") + Math.round(j.progress * 100) + '%' : j?.error ? ' · ' + j.error : '');
      let b = row.querySelector('.p2p-file-save');
      if (!b) {
        b = C.button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0444\u0430\u0439\u043B"), () => save(a.id, a.name), 'secondary p2p-file-save');
        b.textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0444\u0430\u0439\u043B");
        row.append(b);
      }
      if (j?.state === 'failed' && !row.querySelector('.p2p-file-retry')) {
        const retry = C.button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435"), async () => {
          await rpc({
            op: 'retry',
            id: a.id
          });
          await refresh();
        }, 'secondary p2p-file-retry');
        retry.textContent = __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435");
        row.append(retry);
      }
    }
  }
  const baseRender = renderMessages;
  renderMessages = function (...args) {
    const list = $('#message-list'),
      atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 110,
      result = baseRender(...args);
    if (N.peerMode()) {
      draw();
      if (args[0] || atEnd) list.scrollTop = list.scrollHeight;
      void refresh().catch(() => {});
    }
    return result;
  };
  const canRead = () => N.peerMode() || !!N.accountBinding;
  const baseDownload = download;
  download = (fileId, name) => id(fileId) && canRead() ? save(fileId, name) : baseDownload(fileId, name);
  const cacheLoad = sferaCache.load,
    cacheOriginal = sferaCache.original,
    cacheBuffer = sferaCache.buffer;
  sferaCache.load = fileId => id(fileId) && canRead() ? load(fileId) : cacheLoad(fileId);
  sferaCache.original = (fileId, opts) => id(fileId) && canRead() ? blob(fileId, opts) : cacheOriginal(fileId, opts);
  sferaCache.buffer = fileId => id(fileId) && canRead() ? blob(fileId).then(b => b.arrayBuffer()) : cacheBuffer(fileId);
  const cacheStats = sferaCache.stats,
    cacheClear = sferaCache.clear;
  sferaCache.stats = async () => {
    if (!N.peerMode()) return cacheStats();
    const result = {
      [__sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438")]: 0,
      [__sferaText("\u0412\u0438\u0434\u0435\u043E")]: 0,
      [__sferaText("\u0410\u0443\u0434\u0438\u043E")]: 0,
      [__sferaText("\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B")]: 0
    };
    for (const r of await rpc({
      op: 'list'
    })) if (r.received) result[r.mime.startsWith('image/') ? __sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438") : r.mime.startsWith('video/') ? __sferaText("\u0412\u0438\u0434\u0435\u043E") : r.mime.startsWith('audio/') ? __sferaText("\u0410\u0443\u0434\u0438\u043E") : __sferaText("\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B")] += r.size;
    return result;
  };
  sferaCache.clear = async () => {
    if (!N.peerMode()) return cacheClear();
    for (const r of await rpc({
      op: 'list'
    })) if (r.received && !r.pendingMetadata && !r.replicationPending && !['uploading', 'downloading'].includes(r.state)) await rpc({
      op: 'clear',
      id: r.id
    });
    buffers.clear();
    for (const [id, url] of urls) {
      URL.revokeObjectURL(url);
      state.blobs.delete(id);
    }
    urls.clear();
    await refresh();
  };
  const baseUpload = upload;
  upload = async file => {
    if (!N.peerMode()) return baseUpload(file);
    await send(file);
  };
  // Native committed progress/events remain the primary source. Idle scans must not
  // repeatedly decrypt every file record while a large cached file is read to UI.
  const requestRefresh = () => {
    if (refreshTimer !== null) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      void refresh().catch(() => {});
    }, 150);
  };
  window.sferaNetworkFiles = {
    diagnostics: () => structuredClone(diagnostics),
    send,
    blob,
    load,
    save,
    summary,
    refresh,
    isFile: id
  };
  for (const event of ['sfera-network-change', 'sfera-network-files-change']) window.addEventListener(event, requestRefresh);
  window.sferaNetworkEvents?.subscribe(requestRefresh);
  setInterval(() => {
    if (document.visibilityState === 'hidden') return;
    const pending = [...jobs.values()].some(r => r.pendingMetadata || r.replicationPending || ['uploading', 'downloading'].includes(r.state));
    if (pending || Date.now() - lastRefresh >= 30000) requestRefresh();
  }, 5000);
})();
