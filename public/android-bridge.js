// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

if (window.SferaAndroid) {
  window.sfera = {
    platform: 'android',
    credentials: async (action, value) => {
      const payload = action === 'select' ? {
        userId: value || ''
      } : value ?? null;
      const result = JSON.parse(SferaAndroid.credentials(action, JSON.stringify(payload)));
      if (result?.error) throw Error(result.error);
      return result;
    },
    connect: async url => SferaAndroid.connect(url),
    zoom: async value => {
      document.documentElement.style.zoom = value;
    }
  };
  // Origin-scoped WebMessageListener only. No JavascriptInterface crypto API.
  if (window === window.top && window.SferaNetworkNative) {
    const pending = new Map(),
      waiting = [],
      sent = [];
    let queuedBytes = 0,
      wakeTimer = null,
      cooldown = 0,
      fileActive = 0;
    const busy = () => Object.assign(Error('Мост занят. Повторите действие.'), {
      code: 'BUSY',
      retryable: true
    });
    function priority(action, value) {
      if (['send', 'seal', 'open', 'mode', 'account', 'signal', 'call-ready'].includes(action) || action === 'community' && value?.op !== 'list') return 0;
      if (action === 'file') return ['begin', 'chunk', 'finish', 'queued', 'message', 'retry', 'clear'].includes(value?.op) ? 1 : 2;
      return 1;
    }
    function wake(delay = 0) {
      if (wakeTimer !== null) clearTimeout(wakeTimer);
      wakeTimer = setTimeout(() => {
        wakeTimer = null;
        dispatch();
      }, Math.max(0, delay));
    }
    function dispatch() {
      const now = performance.now();
      while (sent.length && sent[0].at <= now - 10000) sent.shift();
      if (!waiting.length) return;
      if (now < cooldown) {
        wake(cooldown - now);
        return;
      }
      const rank = j => j.priority === 0 ? -1 : Math.max(0, j.priority - (now - j.queuedAt > 1000 ? 1 : 0) - (now - j.queuedAt > 3000 ? 1 : 0));
      waiting.sort((a, b) => rank(a) - rank(b) || a.order - b.order);
      const eligible = j => !j.file || fileActive < 1,
        job = waiting.find(j => j.urgent && eligible(j)) || waiting.find(j => j.file && eligible(j) && now - j.queuedAt > 250) || waiting.find(eligible);
      if (!job || pending.size >= 6) return;
      const countLimit = job.priority === 0 ? 200 : 140,
        byteLimit = job.priority === 0 ? 14 * 1024 * 1024 : 10 * 1024 * 1024,
        bytes = sent.reduce((n, r) => n + r.bytes, 0);
      if (sent.length >= countLimit || bytes + job.bytes > byteLimit) {
        wake(Math.max(30, (sent[0]?.at || now) + 10001 - now));
        return;
      }
      const gap = sent.length ? sent.at(-1).at + 65 - now : 0;
      if (gap > 0) {
        wake(gap);
        return;
      }
      waiting.splice(waiting.indexOf(job), 1);
      queuedBytes -= job.bytes;
      pending.set(job.id, job);
      if (job.file) fileActive++;
      sent.push({
        at: now,
        bytes: job.bytes
      });
      job.timer = setTimeout(() => {
        if (!pending.delete(job.id)) return;
        if (job.file) fileActive--;
        clearTimeout(job.queueTimer);
        job.reject(Object.assign(Error('Нет ответа нативного моста'), {
          code: 'NETWORK_UNAVAILABLE',
          retryable: true
        }));
        wake();
      }, 30000);
      try {
        SferaNetworkNative.postMessage(job.raw);
      } catch (e) {
        pending.delete(job.id);
        if (job.file) fileActive--;
        clearTimeout(job.timer);
        clearTimeout(job.queueTimer);
        job.reject(e);
      }
      wake(65);
    }
    SferaNetworkNative.onmessage = event => {
      let r;
      try {
        r = JSON.parse(event.data);
      } catch {
        return;
      }
      const job = pending.get(r.id);
      if (!job) return;
      if (r.event) {
        job.progress = job.progress.then(() => job.onState?.(r.event.state, 'p2p')).catch(e => {
          job.error = e;
        });
        return;
      }
      clearTimeout(job.timer);
      pending.delete(r.id);
      if (job.file) fileActive--;
      // Gate errors occur before execution. Never replay an ambiguous timeout.
      if (['RATE_LIMIT', 'BUSY'].includes(r.result?.error?.code) && job.attempts++ < 8 && waiting.length < 136 && queuedBytes + job.bytes <= 16 * 1024 * 1024) {
        cooldown = performance.now() + Math.min(job.attempts, 4) * 500;
        waiting.push(job);
        queuedBytes += job.bytes;
        wake();
        return;
      }
      clearTimeout(job.queueTimer);
      job.progress.then(() => job.error ? job.reject(job.error) : job.resolve(r.result));
      wake();
    };
    window.sfera.networkDiagnostics = () => ({
      queued: waiting.length,
      queuedBytes,
      pending: pending.size,
      fileActive,
      actions: [...pending.values()].map(j => ({
        action: JSON.parse(j.raw).action,
        ageMs: Math.round(performance.now() - j.queuedAt)
      })),
      oldestWaitMs: waiting.length ? Math.round(performance.now() - Math.min(...waiting.map(j => j.queuedAt))) : 0
    });
    let sequence = 0;
    window.sfera.network = (action, value, onState) => new Promise((resolve, reject) => {
      const id = crypto.randomUUID(),
        raw = JSON.stringify({
          id,
          action,
          value: value ?? null
        }),
        bytes = new TextEncoder().encode(raw).length,
        p = priority(action, value);
      if (bytes > 4259840) {
        reject(Object.assign(Error('Запрос слишком большой'), {
          code: 'INVALID_ARGUMENT'
        }));
        return;
      }
      if (waiting.length >= (p === 0 ? 136 : 128) || queuedBytes + bytes > (p === 0 ? 16 : 12) * 1024 * 1024) {
        reject(busy());
        return;
      }
      const job = {
        id,
        raw,
        bytes,
        resolve,
        reject,
        onState,
        priority: p,
        file: action === 'file',
        urgent: ['send', 'mode', 'account', 'signal', 'call-ready'].includes(action) || action === 'seal' && value?.key?.includes(':outbox:') || action === 'community' && value?.op !== 'list',
        order: sequence++,
        queuedAt: performance.now(),
        attempts: 0,
        progress: Promise.resolve()
      };
      job.queueTimer = setTimeout(() => {
        const index = waiting.indexOf(job);
        if (index < 0) return;
        waiting.splice(index, 1);
        queuedBytes -= job.bytes;
        reject(busy());
        wake();
      }, 30000);
      waiting.push(job);
      queuedBytes += bytes;
      wake();
    });
  }
  window.Notification = class {
    static get permission() {
      return SferaAndroid.notificationPermission();
    }
    static async requestPermission() {
      if (this.permission !== 'default') return this.permission;
      return new Promise(resolve => {
        window.sferaNotificationPermissionResolved = () => {
          resolve(this.permission);
          window.sferaNotificationPermissionResolved = null;
        };
        SferaAndroid.requestNotifications();
      });
    }
    constructor(title, opts = {}) {
      SferaAndroid.notifyMessage(title, opts.body || '');
    }
  };
  let screenStream, screenResolve, screenReject, screenCanvas, screenContext;
  window.sferaScreenEvent = (type, data) => {
    if (type === 'frame') {
      const image = new Image();
      image.onload = () => {
        if (!screenCanvas) return;
        if (screenCanvas.width !== image.width || screenCanvas.height !== image.height) {
          screenCanvas.width = image.width;
          screenCanvas.height = image.height;
        }
        screenContext.drawImage(image, 0, 0);
        if (screenResolve) {
          screenStream = screenCanvas.captureStream(5);
          screenResolve(screenStream);
          screenResolve = null;
        }
      };
      image.src = 'data:image/jpeg;base64,' + data;
    } else {
      if (screenReject) screenReject(Error(data || __sferaText("\u041F\u043E\u043A\u0430\u0437 \u044D\u043A\u0440\u0430\u043D\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D")));
      screenResolve = screenReject = null;
      screenStream?.getTracks().forEach(t => {
        t.stop();
        t.dispatchEvent(new Event('ended'));
      });
      screenStream = null;
      screenCanvas = null;
    }
  };
  if (navigator.mediaDevices) navigator.mediaDevices.getDisplayMedia = () => new Promise((resolve, reject) => {
    screenCanvas = document.createElement('canvas');
    screenContext = screenCanvas.getContext('2d');
    screenResolve = resolve;
    screenReject = reject;
    SferaAndroid.startScreen();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-download]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (window.sferaNetwork?.strict()) {
      guard(async () => {
        if (!window.sferaNetworkFiles?.isFile(button.dataset.download)) throw Error('Неизвестное локальное вложение');
        await sferaNetworkFiles.save(button.dataset.download, button.dataset.name || __sferaText("\u0424\u0430\u0439\u043B"));
      })();
      return;
    }
    if (SferaAndroid.downloadFile) {
      SferaAndroid.downloadFile(button.dataset.download, button.dataset.name || __sferaText("\u0424\u0430\u0439\u043B"));
      return;
    }
    guard(async () => {
      const blob = await api('/files/' + button.dataset.download, {
        binary: true
      });
      const reader = new FileReader();
      reader.onload = () => SferaAndroid.saveFile(button.dataset.name || __sferaText("\u0424\u0430\u0439\u043B"), blob.type || 'application/octet-stream', reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    })();
  }, true);
}
