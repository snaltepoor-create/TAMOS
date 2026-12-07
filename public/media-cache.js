// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaCache = (() => {
  const C = UIComponents,
    limit = 512 * 1024 * 1024;
  const prefix = (uid = state.user?.id) => uid + ':media-cache:';
  const partPrefix = uid => uid + ':media-partial:';
  const variantKey = (id, variant) => variant === 'original' ? id : id + ':' + variant;
  const online = () => navigator.onLine && !['offline', 'reauth', 'checking'].includes(state.centralStatus);
  const unavailable = () => Error(__sferaText('Файл ещё не загружен. Подключитесь к сети.'));
  const downloads = new Map();
  let resumed;
  async function prune() {
    const uid = state.user?.id;
    if (!uid) return;
    const cutoff = Date.now() - (sferaUI.device.cacheDays || 7) * 86400000,
      rows = (await localStore.list(prefix(uid))).sort((a, b) => b.stored - a.stored);
    let used = 0;
    for (const row of rows) {
      used += row.blob.size;
      if (row.stored < cutoff || used > limit) await localStore.remove(prefix(uid) + row.id);
    }
    for (const row of await localStore.list(partPrefix(uid))) if (row.stored < cutoff) {
      await localStore.remove(partPrefix(uid) + row.id);
    }
  }
  async function load(id) {
    if (state.blobs.has(id)) return state.blobs.get(id);
    const uid = state.user?.id,
      storeKey = prefix(uid) + id;
    const task = (async () => {
      const saved = await localStore.get(storeKey),
        cutoff = Date.now() - (sferaUI.device.cacheDays || 7) * 86400000;
      let blob = saved?.stored > cutoff ? saved.blob : null;
      if (!blob) {
        const expected = state.messages.find(m => m.attachment?.id === id)?.attachment?.sha256;
        blob = await original(id,{expected});
      }
      if (state.user?.id !== uid) throw Error('Аккаунт изменился');
      const url = URL.createObjectURL(blob);
      state.blobs.set(id, url);
      return url;
    })().catch(e => {
      state.blobs.delete(id);
      throw e;
    });
    state.blobs.set(id, task);
    return task;
  }
  const watched = new WeakSet(),
    callbacks = new WeakMap();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      callbacks.get(entry.target)?.();
    }
  }, {
    rootMargin: '200px'
  });
  function preview(element, onImage) {
    if (watched.has(element)) return;
    watched.add(element);
    if (element.tagName === 'IMG') element.loading = 'lazy';
    const auto = element.tagName === 'IMG' ? sferaUI.device.autoPhotos !== false : sferaUI.device.autoMedia !== false;
    let button;
    const fetchMedia = async () => {
      if (!element.isConnected) return;
      try {
        if (button) {
          button.disabled = true;
          button.textContent = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026");
        }
        const attachment = state.messages.find(m => m.attachment?.id === element.dataset.file)?.attachment;
        let url;
        const cached = await cachedBlob(element.dataset.file);
        const previewBlob = !cached && await cachedBlob(element.dataset.file,
          attachment?.mime === 'image/heic' ? 'display' : 'preview');
        if (attachment?.p2p && window.sferaNetworkFiles) {
          url = await sferaNetworkFiles.load(attachment.id);
        } else if (cached) {
          url = await load(element.dataset.file);
        } else if (previewBlob) {
          const key = element.dataset.file + ':preview';
          url = state.blobs.get(key) || URL.createObjectURL(previewBlob);
          state.blobs.set(key,url);
        } else if (attachment?.mime === 'image/heic' && window.sferaViewer) {
          if (!online()) throw unavailable();
          const info = await sferaViewer.prepare(attachment.id, 'display');
          if (!info.display) throw Error(info.processingError || __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0444\u043E\u0442\u043E"));
          url = await previewUrl(attachment.id, 'display');
        } else if (element.tagName === 'IMG' && attachment && !attachment.sticker && attachment.mime !== 'image/gif' && !attachment.animated && window.sferaViewer) {
          try {
            if (!online()) throw unavailable();
            const info = await sferaViewer.prepare(attachment.id, 'preview');
            url = info.preview ? await previewUrl(attachment.id, 'preview') : await load(attachment.id);
          } catch (e) {
            if (e.status === 404) url = await load(attachment.id);else throw e;
          }
        } else url = await load(element.dataset.file);
        if (!element.isConnected) return;
        if (element.getAttribute('src') !== url) element.src = url;
        button?.remove();
        if (element.tagName === 'IMG') element.onload = onImage;
      } catch {
        if (!button) {
          button = C.button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443"), fetchMedia, 'secondary media-load');
          element.after(button);
        }
        button.disabled = false;
        button.textContent = online() ? __sferaText('Повторить загрузку') : __sferaText('Нужна сеть для загрузки');
        element.title = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0444\u0430\u0439\u043B");
      }
    };
    if (auto) {
      const target = element.closest('.voice-player') || element;
      callbacks.set(target, fetchMedia);
      observer.observe(target);
    } else {
      button = C.button(__sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C ") + (element.alt || __sferaText("\u043C\u0435\u0434\u0438\u0430")), fetchMedia, 'secondary media-load');
      button.textContent = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C");
      element.after(button);
    }
  }
  async function stats() {
    const rows = await localStore.list(prefix()),
      data = {
        [__sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438")]: 0,
        [__sferaText("\u0412\u0438\u0434\u0435\u043E")]: 0,
        [__sferaText("\u0410\u0443\u0434\u0438\u043E")]: 0,
        [__sferaText("\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B")]: 0,
        [__sferaText("\u0418\u0441\u0442\u043E\u0440\u0438\u044F")]: new Blob([JSON.stringify(await localStore.list(state.user.id + ':cache:'))]).size
      };
    for (const row of rows) {
      const type = row.blob.type.split('/')[0];
      data[{
        image: __sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438"),
        video: __sferaText("\u0412\u0438\u0434\u0435\u043E"),
        audio: __sferaText("\u0410\u0443\u0434\u0438\u043E")
      }[type] || __sferaText("\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B")] += row.blob.size;
    }
    return data;
  }
  async function clear() {
    const uid = state.user.id;
    await localStore.clear(prefix(uid));
    await localStore.clear(partPrefix(uid));
  }
  async function buffer(id) {
    return (await original(id)).arrayBuffer();
  }
  async function remember(id, blob, variant = 'original') {
    const uid = state.user?.id;
    if (!uid || blob.size > limit) return;
    const item = variantKey(id,variant);
    try {
      await localStore.put(prefix(uid) + item, {
        id: item,
        blob,
        stored: Date.now()
      });
      await prune();
    } catch {}
  }
  function original(id, options = {}) {
    const key = state.authEpoch + ':' + id;
    if (downloads.has(key)) return downloads.get(key);
    const task = downloadOriginal(id,options).finally(() => downloads.delete(key));
    downloads.set(key,task);
    return task;
  }
  async function downloadOriginal(id, {
    signal,
    progress,
    expected
  } = {}) {
    const uid = state.user?.id, epoch = state.authEpoch;
    const current = () => state.user?.id === uid && state.authEpoch === epoch;
    const saved = await cachedBlob(id);
    if (signal?.aborted || !current()) throw new DOMException(__sferaText('Загрузка отменена'), 'AbortError');
    if (saved) return saved;
    if (!online()) throw unavailable();
    const partKey = partPrefix(uid) + id;
    const pending = await localStore.get(partKey);
    const partial = pending && pending.expected === expected && pending.blob?.size < pending.total ? pending.blob : null;
    if (!current()) throw new DOMException(__sferaText('Аккаунт изменился'), 'AbortError');
    const headers = {Authorization:'Bearer ' + state.token};
    if (partial?.size) headers.Range = 'bytes=' + partial.size + '-';
    const response = await fetch('/api/files/' + id, {
      headers,signal
    });
    if (!response.ok) {
      if (response.status === 416) await localStore.remove(partKey);
      if (response.status === 401) void verifyCentralSession();
      throw Error('Не удалось загрузить оригинал');
    }
    const reader = response.body.getReader(),
      chunks = [];
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range') || '');
    let total = Number(response.headers.get('Content-Length'));
    let received = 0;
    if (response.status === 206) {
      if (!range || !partial || Number(range[1]) !== partial.size || Number(range[3]) !== pending.total) {
        await reader.cancel();
        await localStore.remove(partKey);
        throw Error('Не удалось продолжить загрузку файла');
      }
      chunks.push(partial);
      received = partial.size;
      total = pending.total;
    }
    const type = response.headers.get('Content-Type') || 'application/octet-stream';
    progress?.(received, total);
    try {
      while (true) {
        if (!current()) throw new DOMException(__sferaText('Аккаунт изменился'), 'AbortError');
        const part = await reader.read();
        if (part.done) break;
        chunks.push(part.value);
        received += part.value.length;
        progress?.(received, total);
      }
      if (total && received !== total) throw Error('Файл загружен не полностью');
    } catch (error) {
      try { await reader.cancel(); } catch {}
      if (current() && received > 0 && received < total && total <= limit) {
        try { await localStore.put(partKey, {id,expected,total,blob:new Blob(chunks,{type}),
          resume:!signal?.aborted,stored:Date.now()}); } catch {}
      }
      throw error;
    }
    const blob = new Blob(chunks,{type});
    if (expected) {
      const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
      if (sha !== expected) {
        await localStore.remove(partKey);
        throw Error('Контрольная сумма файла не совпала');
      }
    }
    if (!current()) throw new DOMException(__sferaText('Аккаунт изменился'), 'AbortError');
    await remember(id, blob);
    await localStore.remove(partKey);
    return blob;
  }
  async function resumePending() {
    if (!online() || !state.user) return;
    const uid = state.user.id, epoch = state.authEpoch;
    if (resumed === epoch) return;
    resumed = epoch;
    try {
      for (const row of await localStore.list(partPrefix(uid))) {
        if (state.authEpoch !== epoch || !online()) break;
        if (row.resume) await original(row.id,{expected:row.expected}).catch(() => {});
      }
    } finally { if (resumed === epoch) resumed = undefined; }
  }
  async function captureVariant(id, variant, url, signal) {
    const now = state.authEpoch;
    const saved = await cachedBlob(id,variant);
    if (saved) return saved;
    if (!online()) throw unavailable();
    const response = await fetch(url,{signal});
    if (!response.ok) throw Error(__sferaText('Не удалось загрузить файл'));
    const blob = await response.blob();
    const size = Number(response.headers.get('Content-Length'));
    if (response.status !== 200 || (size && blob.size !== size)) throw Error(__sferaText('Файл загружен не полностью'));
    if (state.authEpoch !== now) throw new DOMException(__sferaText('Аккаунт изменился'),'AbortError');
    await remember(id,blob,variant);
    return blob;
  }
  async function previewUrl(id, variant) {
    const key = id + ':preview', current = state.authEpoch;
    if (state.blobs.has(key)) return state.blobs.get(key);
    const blob = await captureVariant(id,variant,await sferaViewer.access(id,variant));
    if (state.authEpoch !== current) throw new DOMException(__sferaText('Аккаунт изменился'),'AbortError');
    const url = URL.createObjectURL(blob);
    state.blobs.set(key,url);
    return url;
  }
  // Playback ownership is coordinated before play(), in playback.js.
  async function cachedBlob(id, variant = 'original') {
    const uid = state.user?.id;
    if (!uid) return null;
    const row = await localStore.get(prefix(uid) + variantKey(id,variant));
    if (state.user?.id !== uid || !row?.blob || row.stored <= Date.now() - (sferaUI.device.cacheDays || 7) * 86400000) return null;
    return row.blob;
  }
  return {
    load,
    preview,
    prune,
    stats,
    clear,
    buffer,
    original,
    remember,
    cached:cachedBlob,
    resumePending,
    captureVariant,
    online
  };
})();
