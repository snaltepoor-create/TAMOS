// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const N = sferaNetwork,
    C = UIComponents,
    requests = new Set(),
    baseFetch = window.fetch.bind(window);
  // Abort renderer requests before persisting a strict policy. Reload then closes
  // its old sockets/media. Native requests have their own CentralPolicy gate.
  window.fetch = async function (input, options = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api')) return baseFetch(input, options);
    if (N.strict()) throw Object.assign(Error('Центральная сеть отключена'), {
      code: 'STRICT_MODE'
    });
    const controller = new AbortController();
    const upstream = options.signal;
    const abort = () => controller.abort(upstream.reason);
    if (upstream?.aborted) abort();
    else upstream?.addEventListener('abort', abort, { once: true });
    requests.add(controller);
    try {
      const result = await baseFetch(input, {
        ...options,
        signal: controller.signal
      });
      if (N.strict()) throw Object.assign(Error('Режим изменился'), {
        code: 'STRICT_MODE'
      });
      return result;
    } finally {
      upstream?.removeEventListener('abort', abort);
      requests.delete(controller);
    }
  };
  function abortCentral() {
    for (const c of requests) c.abort();
    requests.clear();
  }
  const baseStart = start;
  start = async function (...args) {
    await N.ready;
    if (N.accountBinding) {
      if (N.mode === 'centralized') await N.refreshStatus();
      else await N.rpc('account', { op: 'state' });
    }
    return baseStart(...args);
  };
  async function offlineApi(route, options = {}) {
    if (options.method && options.method !== 'GET') throw Object.assign(Error('Эта функция требует центрального сервера; данные сохранены'), {
      code: 'UNSUPPORTED'
    });
    const b = N.accountBinding,
      uid = b?.user.id;
    if (!uid || state.user && state.user.id !== uid) throw Object.assign(Error('Привязка аккаунта не совпадает'), {
      code: 'ACCOUNT_MISMATCH'
    });
    if (route === '/me') {
      const user = (await localStore.get(uid + ':profile')) || b.user;
      if (user.id !== uid) throw Object.assign(Error('Локальный аккаунт не совпадает'), {
        code: 'ACCOUNT_MISMATCH'
      });
      return {
        user,
        iceServers: []
      };
    }
    if (route === '/folders') return (await localStore.get(uid + ':folders')) || [];
    if (route === '/preferences') return (await localStore.get(uid + ':preferences')) || {};
    if (route === '/chats') return (await localStore.get(uid + ':chats')) || [];
    if (route === '/contacts') return (await localStore.get(uid + ':contacts')) || [];
    const m = route.match(/^\/chats\/([A-Za-z0-9_-]{1,80})\/messages(?:\?|$)/);
    if (m) return (await localStore.get(uid + ':cache:' + m[1])) || {
      messages: [],
      receipts: [],
      hasMore: false
    };
    throw Object.assign(Error('Функция недоступна в Decentralized. Центральная сеть отключена.'), {
      code: 'UNSUPPORTED'
    });
  }
  async function settings() {
    const box = C.el('div'),
      hint = t => C.el('p', 'ui-group-hint', t),
      b = N.accountBinding;
    box.append(hint(b ? __sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442 ") + b.user.username + __sferaText(" \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D \u043A \u044D\u0442\u043E\u043C\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0443. \u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + b.fingerprint : __sferaText("\u041F\u0440\u0438\u0432\u044F\u0436\u0438\u0442\u0435 \u0442\u0435\u043A\u0443\u0449\u0438\u0439 \u0432\u043E\u0448\u0435\u0434\u0448\u0438\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442. \u041F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u0432 \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u043E\u043C \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435; \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u043D\u0435 \u0437\u0430\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.")));
    if (!b) {
      const config = C.el('textarea');
      config.rows = 4;
      config.setAttribute('aria-label', __sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 \u0443\u0437\u043B\u044B \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"));
      config.placeholder = __sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0439 nodes.json, \u0431\u0435\u0437 \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0445 \u043A\u043B\u044E\u0447\u0435\u0439");
      const bind = C.button(__sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C P2P \u043A \u044D\u0442\u043E\u043C\u0443 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0443"), async () => {
        bind.disabled = true;
        try {
          await N.rpc('account', {
            op: 'bind'
          });
          if (window.SferaAndroid) await N.rpc('enable', {
            enabled: true,
            config: JSON.parse(config.value)
          });
          await N.refreshStatus();
          await localStore.migrate(state.user.id);
          toast(__sferaText("\u041F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0440\u0435\u0436\u0438\u043C \u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B."));
          location.reload();
        } finally {
          bind.disabled = false;
        }
      }, 'primary');
      bind.id = 'account-network-bind';
      box.append(config, bind);
    }
    box.append(hint(__sferaText("Centralized: \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u044B\u0439 \u043F\u0443\u0442\u044C. Decentralized: \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F, \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 \u0443\u0437\u043B\u044B. Automatic: \u043D\u043E\u0432\u044B\u0435 \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044E\u0442 \u0446\u0435\u043D\u0442\u0440, \u043F\u043E\u043A\u0430 \u0435\u0433\u043E \u043E\u0442\u043A\u0430\u0437 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D \u0434\u0432\u0443\u043C\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430\u043C\u0438; \u0437\u0430\u0442\u0435\u043C P2P \u0434\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0445 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432. \u041F\u043E\u0441\u043B\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0446\u0435\u043D\u0442\u0440\u0430 \u043D\u0443\u0436\u043D\u044B \u0434\u0432\u0435 \u0443\u0441\u043F\u0435\u0448\u043D\u044B\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438.")), hint(__sferaText("\u041D\u0430\u0447\u0430\u0442\u0430\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u0436\u0434\u0451\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u043E\u0433\u043E \u0440\u0435\u0436\u0438\u043C\u0430; \u0437\u0430\u0448\u0438\u0444\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F \u2014 P2P. \u041E\u0434\u0438\u043D ID \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442 \u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442 \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0432\u043E\u0439 \u043F\u043E\u043F\u044B\u0442\u043A\u0438. \u0418\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430 \u043D\u0435 \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F E2EE, P2P-\u0438\u0441\u0442\u043E\u0440\u0438\u044F \u043D\u0435 \u0432\u044B\u0433\u0440\u0443\u0436\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440.")), hint(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442 \u0431\u0435\u0437 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u0433\u043E \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043A\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0434\u043B\u044F P2P. \u0414\u043B\u044F \u0433\u0440\u0443\u043F\u043F \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0439 \u0441\u043E\u0441\u0442\u0430\u0432. \u0412 Automatic \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0438 \u0437\u0432\u043E\u043D\u043A\u0438 \u0438\u0434\u0443\u0442 \u0447\u0435\u0440\u0435\u0437 P2P \u0438 \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u0439 \u043B\u0438\u0447\u043D\u043E\u0439 \u0441\u0435\u0441\u0441\u0438\u0438.")));
    if (b && window.SferaAndroid) {
      const background = C.button(__sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u0438 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438"), () => sferaLocal.backgroundSettings(), 'secondary');
      box.append(background);
    }
    return C.group(__sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0438 \u0434\u0435\u0446\u0435\u043D\u0442\u0440\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F"), [box]);
  }
  const oldForget = forgetCredentials;
  forgetCredentials = async uid => {
    if (N.accountBinding && uid === N.accountBinding.user.id) {
      clearInterval(backgroundTimer);
      credentialUserId = null;
      await window.sfera.credentials('select', null);
      return;
    }
    return oldForget(uid);
  };
  window.sferaAccount = {
    offlineApi,
    settings,
    abortCentral
  };
})();
