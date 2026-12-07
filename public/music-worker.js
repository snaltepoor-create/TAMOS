// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

// Persistent, bounded chunks shared by playback, offline save and explicit export.
const MUSIC_DB = 'sfera-music-v1',
  CHUNK = 256 * 1024,
  LIMIT = 512 * 1024 * 1024;
const tasks = new Map(),
  grants = new Map(),
  epochs = new Map(),
  readers = new Map();
let database;
function db() {
  return database ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(MUSIC_DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('tracks', {
        keyPath: 'key'
      });
      r.result.createObjectStore('chunks');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function transaction(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode),
      r = fn(t.objectStore(store));
    let value;
    r.onsuccess = () => value = r.result;
    t.oncomplete = () => resolve(value);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || Error('Запись отменена'));
  });
}
const get = key => transaction('tracks', 'readonly', s => s.get(key));
const put = value => transaction('tracks', 'readwrite', s => s.put(value));
const chunk = (key, n) => transaction('chunks', 'readonly', s => s.get(key + ':' + n));
const all = () => transaction('tracks', 'readonly', s => s.getAll());
const keyFor = (owner, id) => owner + ':' + id;
async function remove(key) {
  tasks.get(key)?.controller.abort();
  await tasks.get(key)?.promise.catch(() => {});
  await transaction('chunks', 'readwrite', s => s.delete(IDBKeyRange.bound(key + ':', key + ':\uffff')));
  await transaction('tracks', 'readwrite', s => s.delete(key));
}
async function notify(owner) {
  for (const c of await self.clients.matchAll()) if (grants.get(c.id)?.owner === owner) c.postMessage({
    type: 'music-storage'
  });
}
async function room(bytes, key) {
  const rows = await all();
  let used = rows.filter(r => r.key !== key).reduce((n, r) => n + (tasks.get(r.key)?.size || r.loaded || 0), 0);
  for (const [k, t] of tasks) if (k !== key && !rows.some(r => r.key === k)) used += t.size;
  for (const r of rows.sort((a, b) => a.savedAt - b.savedAt)) {
    if (used + bytes <= LIMIT) break;
    if (r.key !== key && !r.pinned && !tasks.has(r.key) && !readers.get(r.key)) {
      used -= r.loaded || 0;
      await remove(r.key);
    }
  }
  if (used + bytes > LIMIT) throw Error('Хранилище музыки заполнено. Удалите или открепите треки.');
  const estimate = await navigator.storage?.estimate?.();
  if (estimate?.quota && estimate.quota - estimate.usage < bytes + 8 * 1024 * 1024) throw Error('Недостаточно места в хранилище браузера.');
}
async function download(owner, track, token, keep = true) {
  const generation = epochs.get(owner) || 0,
    key = keyFor(owner, track.id),
    old = await get(key);
  if (generation !== (epochs.get(owner) || 0)) throw Error('Аккаунт закрыт');
  if (old?.complete) return old;
  if (old?.buffered) {
    if (keep) {
      old.complete = true;
      await put(old);
    }
    return old;
  }
  if (tasks.has(key)) {
    tasks.get(key).keep ||= keep;
    return tasks.get(key).promise;
  }
  if (!Number.isSafeInteger(track.size) || track.size < 1 || track.size > 256 * 1024 * 1024) throw Error('Некорректный размер файла');
  const task = {
    controller: new AbortController(),
    keep,
    size: track.size,
    promise: null
  };
  tasks.set(key, task);
  task.promise = (async () => {
    let row;
    try {
      await room(track.size, key);
      await transaction('chunks', 'readwrite', s => s.delete(IDBKeyRange.bound(key + ':', key + ':\uffff')));
      row = {
        ...track,
        key,
        owner,
        loaded: 0,
        chunks: 0,
        complete: false,
        savedAt: Date.now(),
        error: ''
      };
      await put(row);
      const r = await fetch('/api/files/' + encodeURIComponent(track.id), {
        headers: {
          Authorization: 'Bearer ' + token
        },
        signal: task.controller.signal,
        cache: 'no-store'
      });
      if (!r.ok || Number(r.headers.get('Content-Length')) !== track.size) throw Error('Файл недоступен или изменился');
      const reader = r.body.getReader();
      let buffer = new Uint8Array(CHUNK),
        used = 0;
      const flush = async () => {
        await transaction('chunks', 'readwrite', s => s.put(new Blob([buffer.subarray(0, used)], {
          type: track.mime
        }), key + ':' + row.chunks));
        row.loaded += used;
        row.chunks++;
        if (row.loaded > track.size) throw Error('Неверный размер файла');
        await put(row);
        used = 0;
      };
      for (;;) {
        const {
          value,
          done
        } = await reader.read();
        if (done) break;
        for (let at = 0; at < value.length;) {
          const n = Math.min(CHUNK - used, value.length - at);
          buffer.set(value.subarray(at, at + n), used);
          used += n;
          at += n;
          if (used === CHUNK) await flush();
        }
      }
      if (used) await flush();
      if (row.loaded !== row.size) throw Error('Загрузка прервалась');
      row.complete = task.keep;
      row.buffered = true;
      await put(row);
      await notify(owner);
      return row;
    } catch (e) {
      if (row) {
        row.error = e.name === 'QuotaExceededError' ? __sferaText("\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u043C\u0435\u0441\u0442\u0430") : e.name === 'AbortError' ? __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430") : __sferaError(e.message);
        row.complete = false;
        await put(row).catch(() => {});
      }
      throw e;
    } finally {
      tasks.delete(key);
    }
  })();
  return task.promise;
}
function range(header, size) {
  if (!header) return [0, size - 1, 200];
  const m = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!m || !m[1] && !m[2]) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])),
    end = m[1] ? m[2] ? Math.min(Number(m[2]), size - 1) : size - 1 : size - 1;
  return Number.isSafeInteger(start) && start <= end && start < size ? [start, end, 206] : null;
}
async function serve(event, url) {
  const owner = url.searchParams.get('owner'),
    id = url.searchParams.get('id'),
    grant = grants.get(event.clientId);
  if (!grant || grant.owner !== owner) return new Response(__sferaText("\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430"), {
    status: 403
  });
  const key = keyFor(owner, id),
    row = await get(key);
  if (!row) return new Response(__sferaText("\u0422\u0440\u0435\u043A \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D"), {
    status: 404
  });
  const r = range(event.request.headers.get('Range'), row.size);
  if (!r) return new Response(null, {
    status: 416,
    headers: {
      'Content-Range': 'bytes */' + row.size
    }
  });
  let [position, end, status] = r,
    cancelled = false,
    released = false;
  readers.set(key, (readers.get(key) || 0) + 1);
  const release = () => {
    if (released) return;
    released = true;
    const count = (readers.get(key) || 1) - 1;
    if (count) readers.set(key, count);else readers.delete(key);
  };
  const stream = new ReadableStream({
    async pull(controller) {
      try {
        if (position > end) {
          release();
          controller.close();
          return;
        }
        const number = Math.floor(position / CHUNK);
        let b = await chunk(key, number);
        while (!b && !cancelled) {
          const current = await get(key);
          if (!current || current.error || !tasks.has(key)) throw Error(current?.error || __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u0430. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0434\u0435\u043D\u0438\u0435."));
          await new Promise(resolve => setTimeout(resolve, 80));
          b = await chunk(key, number);
        }
        if (cancelled) return;
        const start = position % CHUNK,
          n = Math.min(b.size - start, end - position + 1);
        if (n <= 0) throw Error('Локальная копия повреждена');
        controller.enqueue(new Uint8Array(await b.slice(start, start + n).arrayBuffer()));
        position += n;
      } catch (e) {
        release();
        controller.error(e);
      }
    },
    cancel() {
      cancelled = true;
      release();
    }
  });
  const headers = {
    'Content-Type': row.mime,
    'Content-Length': String(end - position + 1),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store'
  };
  if (status === 206) headers['Content-Range'] = `bytes ${position}-${end}/${row.size}`;
  if (url.searchParams.has('export')) headers['Content-Disposition'] = "attachment; filename*=UTF-8''" + encodeURIComponent(row.name);
  return new Response(stream, {
    status,
    headers
  });
}
self.addEventListener('message', event => {
  const d = event.data;
  if (d?.type !== 'music') return;
  const task = (async () => {
    const port = event.ports[0];
    try {
      if (!event.source?.url || new URL(event.source.url).origin !== location.origin) throw Error('Нет доступа');
      if (d.action === 'authorize') {
        if (!/^[a-f0-9-]{36}$/.test(d.owner)) throw Error('Неверный аккаунт');
        grants.set(event.source.id, {
          owner: d.owner,
          token: d.token || ''
        });
        port.postMessage({
          ok: true
        });
        return;
      }
      const grant = grants.get(event.source.id);
      if (!grant || grant.owner !== d.owner) throw Error('Нет доступа');
      let result;
      if (d.action === 'release') {
        epochs.set(d.owner, (epochs.get(d.owner) || 0) + 1);
        grants.delete(event.source.id);
        for (const [key, t] of tasks) if (key.startsWith(d.owner + ':')) t.controller.abort();
      } else if (d.action === 'list') result = (await all()).filter(r => r.owner === d.owner).map(r => ({
        ...r,
        active: tasks.has(r.key)
      }));else if (d.action === 'load') {
        const key = keyFor(d.owner, d.track.id),
          old = await get(key);
        if (old?.complete) {
          result = old;
        } else {
          // Put the manifest first so Audio can start reading while the shared producer writes.
          const p = download(d.owner, d.track, grant.token, d.keep !== false);
          event.waitUntil(p.catch(() => {}));
          while (!(await get(key)) && tasks.has(key)) await new Promise(r => setTimeout(r, 10));
          result = await get(key);
          if (!result) await p;
        }
      } else if (d.action === 'remove') await remove(keyFor(d.owner, d.id));else if (d.action === 'pin') {
        const r = await get(keyFor(d.owner, d.id));
        if (!r?.complete) throw Error('Сначала сохраните трек');
        r.pinned = !!d.value;
        await put(r);
      } else if (d.action === 'forget') {
        epochs.set(d.owner, (epochs.get(d.owner) || 0) + 1);
        const keys = new Set([...(await all()).filter(r => r.owner === d.owner).map(r => r.key), ...[...tasks.keys()].filter(k => k.startsWith(d.owner + ':'))]);
        for (const key of keys) await remove(key);
        for (const [client, g] of grants) if (g.owner === d.owner) grants.delete(client);
      } else if (d.action === 'clear') {
        for (const r of await all()) if (r.owner === d.owner && !r.pinned && r.id !== d.current) await remove(r.key);
      }
      port.postMessage({
        ok: true,
        result
      });
    } catch (e) {
      port.postMessage({
        ok: false,
        error: __sferaError(e.message)
      });
    }
  })();
  event.waitUntil(task);
});
const SHELL = 'sfera-music-shell-v1';
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(SHELL);
  const r = await fetch('/');
  if (!r.ok) throw Error('Оболочка недоступна');
  const html = await r.clone().text();
  await cache.put('/', r);
  const files = ['/music-licenses.json', ...new Set([...html.matchAll(/(?:src|href)="\/?([a-z0-9-]+\.(?:js|css|svg))"/g)].map(m => '/' + m[1]))];
  for (let i = 0; i < files.length; i += 6) await Promise.all(files.slice(i, i + 6).map(async file => {
    const response = await fetch(file);
    if (!response.ok) throw Error('Не удалось сохранить оболочку');
    await cache.put(file, response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== 'GET') return;
  if (url.pathname === '/_music/file') {
    event.respondWith(serve(event, url));
    return;
  }
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_')) return;
  // Cache only the public application shell; never messages, credentials or API responses.
  if (!/^\/(?:$|[a-z0-9-]+\.(?:js|css|json|svg|html)$|fonts\/NotoColorEmoji\.ttf$)/i.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    try {
      const r = await fetch(event.request);
      if (r.ok) {
        const copy = r.clone();
        event.waitUntil(cache.put(event.request, copy));
      }
      return r;
    } catch (e) {
      const r = await cache.match(event.request);
      if (r) return r;
      throw e;
    }
  })());
});
