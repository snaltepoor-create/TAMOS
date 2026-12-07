// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  if (window.SferaAndroid?.distribution?.() === 'fdroid') return;
  const C = UIComponents;
  let cached,
    progress = {
      phase: 'idle'
    },
    inflight,
    activeDraw;
  const newer = (a, b) => {
    const x = a.split('.').map(Number),
      y = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  };
  async function check() {
    if (inflight) return inflight;
    inflight = (async () => {
      const envelope = await api('/releases/latest'+(window.SferaAndroid?.packageName?.()==='app.tamos.messenger'?'?package=app.tamos.messenger':''));
      if (!envelope.available) return cached = {
        release: null
      };
      const key = await crypto.subtle.importKey('spki', Uint8Array.from(atob(SferaReleaseKey.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0)), {
        name: 'RSASSA-PKCS1-v1_5',
        hash: 'SHA-256'
      }, false, ['verify']);
      const payload = Uint8Array.from(atob(envelope.payload), c => c.charCodeAt(0));
      const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, Uint8Array.from(atob(envelope.signature), c => c.charCodeAt(0)), payload);
      if (!valid) throw Error('Подпись выпуска не подтверждена');
      const release = JSON.parse(new TextDecoder().decode(payload));
      if (!/^\d+\.\d+\.\d+$/.test(release.version)) throw Error('Некорректная версия');
      cached = {
        release,
        envelope
      };
      return cached;
    })().finally(() => inflight = null);
    return inflight;
  }
  function changed(next) {
    progress = next;
    activeDraw?.();
  }
  window.sferaUpdateProgress = changed;
  window.sfera?.onUpdate?.(changed);
  function panel() {
    const box = C.el('section', 'update-panel');
    if (window.sfera?.update) void sfera.update('status').then(changed).catch(() => {});else if (window.SferaAndroid?.updateStatus) try {
      changed(JSON.parse(SferaAndroid.updateStatus()));
    } catch {}
    const headline = C.el('strong', null, __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0439")),
      status = C.el('p', 'ui-group-hint'),
      notes = C.el('ul', 'release-notes'),
      actions = C.el('div', 'ui-actions'),
      meter = C.el('progress');
    meter.max = 100;
    meter.hidden = true;
    box.append(headline, status, meter, notes, actions);
    const action = (label, fn, cls = 'secondary') => {
      const b = C.button(label, fn, cls);
      b.textContent = label;
      actions.append(b);
      return b;
    };
    async function refresh() {
      headline.textContent = __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u0432\u044B\u043F\u0443\u0441\u043A\u2026");
      try {
        await check();
        draw();
      } catch (e) {
        headline.textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435");
        status.textContent = navigator.onLine ? __sferaError(e.message) : __sferaText("\u041D\u0435\u0442 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u043E\u0441\u043B\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0441\u0432\u044F\u0437\u0438.");
        actions.replaceChildren();
        action(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), refresh);
      }
    }
    async function download() {
      if (state.call) throw Error('Завершите звонок перед обновлением');
      if (window.sfera?.update) return sfera.update('download');
      if (window.SferaAndroid?.downloadUpdate) {
        SferaAndroid.downloadUpdate(JSON.stringify(cached.envelope));
        changed({
          phase: 'downloading',
          received: 0,
          total: cached.release.files.android.size
        });
        return;
      }
      const platform = window.sfera?.platform === 'android' ? 'android' : 'windows',
        file = cached.release.files[platform];
      const a = C.el('a');
      a.href = '/api/releases/files/' + encodeURIComponent(file.name);
      a.download = file.name;
      a.click();
    }
    function draw() {
      if (!box.isConnected && box.dataset.mounted) return;
      box.dataset.mounted = '1';
      actions.replaceChildren();
      notes.replaceChildren();
      const release = cached?.release,
        available = release && newer(release.version, SferaBuild.version);
      headline.textContent = available ? __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0421\u0444\u0435\u0440\u0430 ") + release.version : __sferaText("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u0421\u0444\u0435\u0440\u0430 ") + SferaBuild.version;
      status.textContent = release ? available ? __sferaText("\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442 \u0432\u0430\u0448\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u044B \u0438 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438.") : __sferaText("\u042D\u0442\u043E \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0432\u044B\u043F\u0443\u0441\u043A.") : __sferaText("\u041D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0439.");
      if (release) for (const line of release.notes) notes.append(C.el('li', null, line));
      meter.hidden = progress.phase !== 'downloading';
      if (!meter.hidden) {
        meter.value = progress.total ? 100 * progress.received / progress.total : 0;
        status.textContent = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u043E ") + Math.floor(meter.value) + '%';
        if (window.sfera?.update) action(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443"), () => sfera.update('cancel'));
        return;
      }
      if (['error', 'cancelled'].includes(progress.phase)) status.textContent = progress.message || __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430");
      if (progress.phase === 'ready') {
        status.textContent = __sferaText("\u0424\u0430\u0439\u043B \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D. \u041C\u043E\u0436\u043D\u043E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435.");
        action(window.SferaAndroid ? __sferaText("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C APK") : __sferaText("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0438 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C"), async () => {
          if (state.call) throw Error('Сначала завершите звонок');
          if (state.outbox?.length) throw Error('Дождитесь отправки сообщений из очереди');
          await sferaUI.flushDraft();
          if (window.SferaAndroid) SferaAndroid.installUpdate();else await sfera.update('install');
        }, 'primary');
      } else if (available && release.files?.[window.sfera?.platform === 'android' ? 'android' : 'windows']) action(window.SferaAndroid ? __sferaText("\u0421\u043A\u0430\u0447\u0430\u0442\u044C APK") : __sferaText("\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435"), download, 'primary');
      action(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430"), refresh);
    }
    activeDraw = () => {
      if (box.isConnected) draw();
    };
    void refresh();
    return box;
  }
  window.sferaUpdates = {
    panel,
    check
  };
  async function notifyAvailable(epoch) {
    if (sferaUI.device.checkUpdates === false) return;
    try {
      const {
        release
      } = await check();
      if (state.authEpoch === epoch && state.user && release && newer(release.version, SferaBuild.version) && sessionStorage.getItem('release-notified') !== release.version) {
        sessionStorage.setItem('release-notified', release.version);
        const banner = C.el('div', 'release-banner');
        banner.append(C.el('span', null, __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0421\u0444\u0435\u0440\u0430 ") + release.version));
        const b = C.button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435"), () => {
          banner.remove();
          return sferaUI.openSettings('updates');
        }, 'secondary');
        b.textContent = __sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C");
        const close = C.button(__sferaText("\u0421\u043A\u0440\u044B\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u043E\u0431 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0438"), () => banner.remove(), 'icon-button');
        close.append(C.glyph('close'));
        banner.append(b, close);
        $('.sidebar').prepend(banner);
      }
    } catch {}
  }
  const load = sferaUI.loadAccount;
  sferaUI.loadAccount = async function (...args) {
    const epoch = state.authEpoch;
    await load(...args);
    if (state.authEpoch === epoch) setTimeout(() => {
      if (state.authEpoch === epoch && state.user) void notifyAvailable(epoch);
    }, 0);
  };
})();
