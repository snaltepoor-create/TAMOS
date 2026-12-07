// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    ui = window.sferaUI;
  const sections = [['security', __sferaText("\u0411\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C"), 'shield', __sferaText("\u0412\u0445\u043E\u0434\u044B, \u0437\u0430\u043F\u0440\u043E\u0441\u044B, \u0441\u043E\u0431\u044B\u0442\u0438\u044F, \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430")], ['account', __sferaText("\u041C\u043E\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442"), 'user', __sferaText("\u0418\u043C\u044F, \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435, \u0432\u044B\u0445\u043E\u0434")], ['notifications', __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u0438 \u0437\u0432\u0443\u043A\u0438"), 'bell', __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F, \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440, \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C")], ['privacy', __sferaText("\u041A\u043E\u043D\u0444\u0438\u0434\u0435\u043D\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C"), 'shield', __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438, \u0441\u0442\u0430\u0442\u0443\u0441 \u043D\u0430\u0431\u043E\u0440\u0430, \u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u043A\u0430")], ['appearance', __sferaText("\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435"), 'palette', __sferaText("\u0422\u0435\u043C\u0430, \u0440\u0430\u0437\u043C\u0435\u0440 \u0442\u0435\u043A\u0441\u0442\u0430, \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438")], ['chats', __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0447\u0430\u0442\u043E\u0432"), 'chat', __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430, \u0433\u043E\u0440\u044F\u0447\u0438\u0435 \u043A\u043B\u0430\u0432\u0438\u0448\u0438")], ['folders', __sferaText("\u041F\u0430\u043F\u043A\u0438 \u0441 \u0447\u0430\u0442\u0430\u043C\u0438"), 'folder', __sferaText("\u041A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0438, \u043F\u043E\u0440\u044F\u0434\u043E\u043A, \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F")], ['data', __sferaText("\u0414\u0430\u043D\u043D\u044B\u0435 \u0438 \u043F\u0430\u043C\u044F\u0442\u044C"), 'file', __sferaText("\u041A\u044D\u0448, \u043E\u0447\u0438\u0441\u0442\u043A\u0430")], ['advanced', __sferaText("\u041F\u0440\u043E\u0434\u0432\u0438\u043D\u0443\u0442\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438"), 'sliders', __sferaText("\u041C\u0430\u0441\u0448\u0442\u0430\u0431, \u0448\u0438\u0440\u0438\u043D\u0430, \u0441\u0435\u0440\u0432\u0435\u0440")], ['stickers', __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440\u044B \u0438 GIF"), 'smile', __sferaText("\u041D\u0430\u0431\u043E\u0440\u044B, \u043D\u0435\u0434\u0430\u0432\u043D\u0438\u0435, \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u044B\u0435")], ['devices', __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"), 'screen', __sferaText("\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B")], ['language', __sferaText("\u042F\u0437\u044B\u043A"), 'globe', __sferaText("\u0420\u0443\u0441\u0441\u043A\u0438\u0439, \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438")], ['updates', __sferaText("\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"), 'download', __sferaText("\u0412\u0435\u0440\u0441\u0438\u044F, \u043D\u043E\u0432\u0430\u044F \u0441\u0431\u043E\u0440\u043A\u0430, \u0441\u043F\u0438\u0441\u043E\u043A \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439")], ['diagnostics', __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0437\u0432\u043E\u043D\u043A\u0430"), 'phone', __sferaText("\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D, \u043A\u0430\u043C\u0435\u0440\u0430, \u0434\u0438\u043D\u0430\u043C\u0438\u043A, \u0441\u0432\u044F\u0437\u044C")], ['help', __sferaText("\u041F\u043E\u043C\u043E\u0449\u044C"), 'help', __sferaText("\u0421\u043F\u0440\u0430\u0432\u043A\u0430")], ['about', __sferaText("\u041E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438"), 'info', __sferaText("\u0412\u0435\u0440\u0441\u0438\u044F, \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430")]];
  if (window.TamosVpnSettings?.available()) sections.push(['connection', __sferaText('Подключение'), 'shield', __sferaText('VPN TAMOS')]);
  const terms = [['notifications', __sferaText("\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439")], ['notifications', __sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F")], ['notifications', __sferaText("\u0417\u0432\u0443\u043A\u043E\u0432\u044B\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F")], ['privacy', __sferaText("\u041A\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043C\u043D\u0435 \u0437\u0432\u043E\u043D\u0438\u0442\u044C")], ['privacy', __sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C, \u0447\u0442\u043E \u044F \u043F\u0435\u0447\u0430\u0442\u0430\u044E")], ['privacy', __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438")], ['appearance', __sferaText("\u0420\u0430\u0437\u043C\u0435\u0440 \u0442\u0435\u043A\u0441\u0442\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439")], ['appearance', __sferaText("\u0422\u0435\u043C\u0430 \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044F")], ['chats', __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u043E Enter")], ['appearance', __sferaText("\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u0438")], ['advanced', __sferaText("\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430")], ['advanced', __sferaText("\u0428\u0438\u0440\u0438\u043D\u0430 \u0441\u043F\u0438\u0441\u043A\u0430 \u0447\u0430\u0442\u043E\u0432")], ['data', __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u044D\u0448")], ['advanced', __sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443")], ['devices', __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B")], ['account', __sferaText("\u0410\u0432\u0430\u0442\u0430\u0440\u043A\u0430")], ['notifications', __sferaText("\u0420\u0438\u043D\u0433\u0442\u043E\u043D")], ['notifications', __sferaText("\u0421\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0440\u0438\u043D\u0433\u0442\u043E\u043D")], ['account', __sferaText("\u0418\u043C\u044F")], ['account', __sferaText("\u041E \u0441\u0435\u0431\u0435")], ['language', __sferaText("24-\u0447\u0430\u0441\u043E\u0432\u043E\u0439 \u0444\u043E\u0440\u043C\u0430\u0442")]];
  let panel,
    body,
    title,
    query,
    screen,
    stack = [],
    current = {
      page: 'home',
      params: null,
      scroll: 0
    },
    generation = 0,
    opener,
    dirtyCheck,
    leaving = null,
    permission = null,
    cancelRendering = null;

  const roots = new Map();
  let rootKey = null;
  const text = (value, cls = 'ui-group-hint') => C.el('p', cls, value);
  function endEditing() {
    if (panel?.contains(document.activeElement)) {
      document.activeElement.blur();
      window.SferaAndroid?.keyboard?.(false);
    }
  }
  function focusHeading() {
    endEditing();
    title.focus({
      preventScroll: true
    });
  }
  function invalidate() {
    generation++;
    cancelRendering?.();
    cancelRendering = null;
  }
  async function close(options = {}) {
    if (!panel?.open) return true;
    if (leaving && !options.immediate) return leaving;
    const dirty = !!dirtyCheck?.();
    if (!(await mayLeave())) return false;
    if (options.preserve && rootKey && !dirty) {
      remember();
      roots.set(rootKey, {
        current: {
          ...current
        },
        stack: [...stack]
      });
    } else if (rootKey) roots.delete(rootKey);
    endEditing();
    invalidate();
    const done = () => {
      panel.close();
      if (!options.immediate) {
        sferaMotion.restoreFocus(opener);
        if (panel.classList.contains('orb-root')) void window.sferaOrbita?.rootPage('chats');
      }
    };
    if (options.immediate) {
      sferaMotion.cancel(panel);
      leaving = null;
      done();
      return true;
    }
    if (panel.classList.contains('orb-root') && !stack.length) {
      sferaMotion.cancel(panel);
      leaving = null;
      done();
      return true;
    }
    const task = sferaMotion.leave(panel).then(finished => {
      if (finished && leaving === task) done();
      return finished;
    }).finally(() => {
      if (leaving === task) leaving = null;
    });
    leaving = task;
    return task;
  }
  async function mayLeave() {
    if (!dirtyCheck?.()) return true;
    if (!permission) permission = C.confirmAction(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F?"), __sferaText("\u0427\u0442\u043E\u0431\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C, \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u041E\u0442\u043C\u0435\u043D\u0430 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C."), __sferaText("\u041D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u044C")).finally(() => {
      permission = null;
    });
    return permission;
  }
  function remember() {
    current.scroll = body.scrollTop;
    current.cache = body.hasAttribute('aria-busy') ? null : {
      nodes: [...body.childNodes],
      profile: screen.querySelector('.settings-root-profile'),
      actions: screen.querySelector('#settings-actions'),
      query: query.value,
      dirtyCheck
    };
  }
  async function navigate(page, params = null, back = false) {
    const source = current;
    if (page === source.page && params === source.params || leaving || !(await mayLeave()) || current !== source) return;
    remember();
    focusHeading();
    dirtyCheck = null;
    if (!back) stack.push(current);
    current = {
      page,
      params,
      scroll: 0
    };
    query.value = '';
    await sferaMotion.swap(screen, render);
  }
  async function back() {
    const source = current;
    if (leaving || !(await mayLeave()) || current !== source) return;
    focusHeading();
    dirtyCheck = null;
    if (stack.length) {
      current = stack.pop();
      query.value = current.cache?.query || '';
      await sferaMotion.swap(screen, () => render(true), true);
    } else return close();
  }
  function action(label, run, cls = 'primary') {
    const b = C.button(label, run, cls);
    b.textContent = label;
    return b;
  }
  const pref = (name, value) => ui.setPref(name, value);
  function profileBlock() {
    const b = C.button(__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C"), () => navigate('account'), 'settings-profile');
    b.innerHTML = avatar(state.user.name, null, false, state.user.avatar);
    const content = C.el('span');
    content.append(C.el('strong', null, state.user.name), C.el('small', null, state.user.username ? '@' + state.user.username : __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u043D\u0435 \u0437\u0430\u0434\u0430\u043D")), C.el('small', 'profile-status', state.ws?.readyState === WebSocket.OPEN ? __sferaText("\u0432 \u0441\u0435\u0442\u0438") : __sferaText("\u043D\u0435\u0442 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F")));
    b.append(content, C.glyph('chevron'));
    return b;
  }
  async function render(restore = false) {
    invalidate();
    panel.querySelector('.settings-root-profile')?.remove();
    const gen = generation,
      page = current.page;
    panel.dataset.page = page;
    query.closest('label').hidden = !['home', 'calls'].includes(page);
    query.placeholder = __sferaText(page === 'calls' ? 'Поиск звонков' : 'Поиск по настройкам');
    query.setAttribute('aria-label', query.placeholder);
    $('#settings-back').hidden = panel.classList.contains('orb-root') && (page === 'home' || page === 'calls');
    $('#settings-close').hidden = panel.classList.contains('orb-root');
    title.textContent = page === 'privacy-rule' ? current.params.label : page === 'home' ? __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438") : sections.find(s => s[0] === page)?.[1] || {
      shortcuts: __sferaText("\u0413\u043E\u0440\u044F\u0447\u0438\u0435 \u043A\u043B\u0430\u0432\u0438\u0448\u0438"),
      'folder-edit': current.params ? __sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0430\u043F\u043A\u0443") : __sferaText("\u041D\u043E\u0432\u0430\u044F \u043F\u0430\u043F\u043A\u0430"),
      calls: __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"),
      'privacy-calls': __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"),
      'privacy-blocked': __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435"),
      'gif-library': __sferaText("\u041C\u043E\u0438 GIF")
    }[page] || __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438");
    body.setAttribute('aria-busy', 'true');
    body.replaceChildren(C.loading(__sferaText('Загрузка настроек…')));
    $('#settings-back').setAttribute('aria-label', stack.length ? __sferaText("\u041D\u0430\u0437\u0430\u0434") : __sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043A \u0447\u0430\u0442\u0430\u043C"));
    $('#settings-actions')?.remove();
    if (restore && current.cache && page !== 'folders') {
      const cache = current.cache;
      body.dataset.page = page;
      body.removeAttribute('aria-busy');
      body.replaceChildren(...cache.nodes);
      if (cache.profile) {
        const profile = page === 'home' ? profileBlock() : cache.profile;
        profile.classList.add('settings-root-profile');
        query.closest('label').before(profile);
      }
      if (cache.actions) screen.append(cache.actions);
      dirtyCheck = cache.dirtyCheck;
      body.scrollTop = current.scroll || 0;
      ui.syncSettings?.();
      return;
    }
    try {
      const cancelled = new Promise(resolve => {
        cancelRendering = () => resolve(null);
      });
      const nodes = await Promise.race([build(page), cancelled]);
      if (!nodes || gen !== generation || !panel.open) return;
      const actions = nodes.flatMap(n => [...n.querySelectorAll('.ui-actions')]).find(n => n.querySelector('#save-profile,#save-folder'));
      if (actions) {
        actions.id = 'settings-actions';
        screen.append(actions);
      }
      body.dataset.page = page;
      if (page === 'home' && nodes[0]?.classList.contains('settings-profile')) {
        const profile = nodes.shift();
        profile.classList.add('settings-root-profile');
        query.closest('label').before(profile);
      }
      body.removeAttribute('aria-busy');
      body.replaceChildren(...nodes);
      body.scrollTop = current.scroll || 0;
    } catch (e) {
      if (gen === generation) {
        body.removeAttribute('aria-busy');
        body.replaceChildren(text(__sferaError(e.message)), action(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), () => render(), 'secondary'));
      }
    } finally {
      if (gen === generation) cancelRendering = null;
    }
  }
  async function backgroundSettings() {
    const prefs = await window.sfera.background();
    return C.group(__sferaText("\u0420\u0430\u0431\u043E\u0442\u0430 \u0432 \u0444\u043E\u043D\u0435"), [C.toggle(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0432\u0430\u0442\u044C \u043E\u043A\u043D\u043E \u0432 \u0442\u0440\u0435\u0439"), prefs.closeToTray, v => window.sfera.background({
      closeToTray: v
    }), __sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u0432\u044B\u0445\u043E\u0434 \u2014 \u0447\u0435\u0440\u0435\u0437 \u043C\u0435\u043D\u044E \u0437\u043D\u0430\u0447\u043A\u0430 \u0421\u0444\u0435\u0440\u044B \u0440\u044F\u0434\u043E\u043C \u0441 \u0447\u0430\u0441\u0430\u043C\u0438.")), C.toggle(__sferaText("\u0417\u0430\u043F\u0443\u0441\u043A\u0430\u0442\u044C \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 Windows"), prefs.autostart, v => window.sfera.background({
      autostart: v
    })), C.toggle(__sferaText("\u041F\u0440\u0438 \u0430\u0432\u0442\u043E\u0437\u0430\u043F\u0443\u0441\u043A\u0435 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0442\u044C \u0441\u0432\u0451\u0440\u043D\u0443\u0442\u043E\u0439"), prefs.startMinimized, v => window.sfera.background({
      startMinimized: v
    }))]);
  }
  async function build(page) {
    if (page === 'connection' && window.TamosVpnSettings?.available()) return TamosVpnSettings.page();
    if(page==='home'){
      const accounts = window.sfera?.credentials ? [C.group(null, [C.row({
        label: __sferaText('Аккаунты'),
        icon: 'users',
        action: () => ui.showAccounts()
      })])] : [];
      const short={notifications:'Уведомления',chats:'Чаты',folders:'Папки',advanced:'Дополнительно'},theme={dark:'Тёмная',light:'Светлая',system:'Как в системе'};
      const values={appearance:theme[ui.device.theme],notifications:ui.account.notifications?'Включены':'Выключены',chats:ui.device.enterSend?'Enter — отправить':'Кнопка отправки',data:(ui.device.cacheDays||7)+' дн. кэша',language:window.sferaLocale?.rows.find(r=>r[0]===sferaLocale.code)?.[1],updates:window.SferaBuild?.version};
      const rows=ids=>C.group(null,ids.map(id=>{const section=sections.find(x=>x[0]===id);return C.row({label:__sferaText(short[id]||section[1]),icon:section[2],value:values[id]===undefined?undefined:__sferaText(values[id]),action:()=>navigate(id)});}));
      return [profileBlock(),...accounts,...(state.user.tamosAdministrator&&!window.sferaNetwork?.strict()?[C.group(null,[C.row({label:'Администрация TAMOS',icon:'shield',action:()=>window.tamosAdmin.open()})])]:[]),rows(window.TamosVpnSettings?.available()?['security','privacy','notifications','connection']:['security','privacy','notifications']),rows(['appearance','chats','folders','data']),rows(['devices','language','updates','advanced']),rows(['diagnostics','help','about'])];
    }

    if (page === 'security') return sferaSecurity.page();
    if (page === 'account') {
      const name = C.field(__sferaText("\u0418\u043C\u044F"), state.user.name, 60),
        bio = C.field(__sferaText("\u041E \u0441\u0435\u0431\u0435"), state.user.bio, 200, true),
        nick = C.field(__sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C @username"), state.user.username || '', 33),
        status = text(''),
        original = state.user.username || '';
      name.input.id = 'profile-name';
      bio.input.id = 'profile-bio';
      nick.input.id = 'profile-username';
      nick.input.autocapitalize = 'none';
      nick.input.autocomplete = 'off';
      nick.input.spellcheck = false;
      status.id = 'username-status';
      status.setAttribute('aria-live', 'polite');
      nick.input.setAttribute('aria-describedby', status.id);
      let timer,
        revision = 0,
        available = true,
        saving = false;
      dirtyCheck = () => name.input.value !== state.user.name || bio.input.value !== (state.user.bio || '') || sferaUsernames.normalize(nick.input.value) !== original;
      const save = action(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C"), async () => {
        saving = true;
        updateButton();
        try {
          const user = await api('/me', {
            method: 'PATCH',
            body: {
              name: name.input.value,
              bio: bio.input.value,
              username: sferaUsernames.normalize(nick.input.value)
            }
          });
          state.user = user;
          await localStore.put(user.id + ':profile', user);
          await storeCredentials(state.token, user.id);
          $('#my-avatar').textContent = initials(user.name);
          await refreshChats();
          toast(__sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D"));
          dirtyCheck = null;
          await back();
        } catch (e) {
          if (e.status === 409) {
            available = false;
            status.textContent = __sferaError(e.message);
            nick.input.setAttribute('aria-invalid', 'true');
          }
          throw e;
        } finally {
          saving = false;
          updateButton();
        }
      });
      save.id = 'save-profile';
      function updateButton() {
        save.disabled = saving || !available || !name.input.value.trim();
      }
      nick.input.oninput = () => {
        clearTimeout(timer);
        const rev = ++revision,
          value = sferaUsernames.normalize(nick.input.value);
        available = false;
        nick.input.removeAttribute('aria-invalid');
        if (value === original) {
          available = true;
          status.textContent = value ? __sferaText("\u042D\u0442\u043E \u0432\u0430\u0448 \u043D\u0438\u043A\u043D\u0435\u0439\u043C") : __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u043D\u0435 \u0437\u0430\u0434\u0430\u043D");
          updateButton();
          return;
        }
        if (!value) {
          available = true;
          status.textContent = __sferaText("\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u043F\u0440\u0435\u0436\u043D\u0435\u043C\u0443 \u043D\u0438\u043A\u0443 \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u043D\u0435\u0442 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u044C \u0432\u0430\u0441. \u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F.");
          updateButton();
          return;
        }
        if (!sferaUsernames.valid(value)) {
          nick.input.setAttribute('aria-invalid', 'true');
          status.textContent = __sferaText("5\u201332 \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B \u0438\u043B\u0438 _. \u041D\u0430\u0447\u043D\u0438\u0442\u0435 \u0441 \u0431\u0443\u043A\u0432\u044B, \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u0442\u0435 \u0431\u0443\u043A\u0432\u043E\u0439 \u0438\u043B\u0438 \u0446\u0438\u0444\u0440\u043E\u0439.");
          updateButton();
          return;
        }
        if (!sferaUsernames.registryAvailable()) {
          status.textContent = __sferaText("\u0414\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043D\u0438\u043A\u0430 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435\u0441\u044C \u043A \u0440\u0435\u0435\u0441\u0442\u0440\u0443 \u0432 Centralized \u0438\u043B\u0438 Automatic.");
          updateButton();
          return;
        }
        status.textContent = __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u043D\u0438\u043A\u043D\u0435\u0439\u043C\u2026");
        updateButton();
        timer = setTimeout(async () => {
          try {
            const result = await api('/usernames/check?q=' + encodeURIComponent(value));
            if (rev !== revision || !nick.input.isConnected) return;
            available = result.valid && result.available;
            status.textContent = available ? __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u0441\u0432\u043E\u0431\u043E\u0434\u0435\u043D") : result.error || __sferaText("\u042D\u0442\u043E\u0442 \u043D\u0438\u043A\u043D\u0435\u0439\u043C \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442");
            nick.input.setAttribute('aria-invalid', String(!available));
          } catch (e) {
            if (rev !== revision) return;
            available = false;
            status.textContent = __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0430: ") + __sferaError(e.message);
          }
          if (rev === revision) updateButton();
        }, 250);
      };
      name.input.oninput = updateButton;
      nick.input.oninput();
      const actions = C.el('div', 'ui-actions');
      actions.append(action(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0430"), back, 'secondary'), save);
      return [window.sferaMedia.avatarSettings(), C.group(__sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C"), [name.wrapper, bio.wrapper, nick.wrapper, status, text(__sferaText("\u041D\u0438\u043A \u0443\u043D\u0438\u043A\u0430\u043B\u0435\u043D \u0431\u0435\u0437 \u0443\u0447\u0451\u0442\u0430 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430. \u0415\u0433\u043E \u043C\u043E\u0436\u043D\u043E \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043B\u0438 \u0443\u0434\u0430\u043B\u0438\u0442\u044C. \u041F\u043E\u0441\u043B\u0435 \u043E\u0441\u0432\u043E\u0431\u043E\u0436\u0434\u0435\u043D\u0438\u044F \u0435\u0433\u043E \u0441\u043C\u043E\u0436\u0435\u0442 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442. \u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430 \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D\u0430 \u043A ID \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430.")), text(__sferaText("\u041B\u043E\u0433\u0438\u043D \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0430: ") + (state.user.login || __sferaText("\u0443\u043A\u0430\u0437\u0430\u043D \u0432 \u0432\u044B\u0434\u0430\u043D\u043D\u043E\u043C \u0434\u043E\u0441\u0442\u0443\u043F\u0435")) + __sferaText(" \u2014 \u043F\u0440\u0438 \u0441\u043C\u0435\u043D\u0435 \u043D\u0438\u043A\u0430 \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.")), actions], __sferaText("\u0418\u043C\u044F \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C\u0441\u044F. \u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043F\u0440\u043E\u0444\u0438\u043B\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435.")), C.group(__sferaText("\u0411\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C"), [C.row({
        label: __sferaText("\u0424\u0440\u0430\u0437\u0430 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"),
        icon: 'shield',
        action: () => sferaAccess.setup()
      }), C.row({
        label: __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441\u044B \u0432\u0445\u043E\u0434\u0430"),
        icon: 'screen',
        action: () => sferaAccess.requests()
      }), C.row({
        label: __sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"),
        icon: 'shield',
        action: () => sferaAccess.password()
      })]), C.group(__sferaText('Действия с аккаунтом'), [C.row({
        label: __sferaText("\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442"),
        icon: 'users',
        action: async () => {
          if (await close()) return ui.showAccounts();
        }
      }), C.row({
        label: __sferaText("\u0412\u044B\u0439\u0442\u0438 \u0438\u0437 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"),
        icon: 'logout',
        danger: true,
        action: async () => {
          if (!(await C.confirmAction(__sferaText("\u0412\u044B\u0439\u0442\u0438 \u0438\u0437 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430?"), window.sferaNetwork?.accountBinding ? __sferaText("\u041F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 P2P, \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0438 \u043E\u0447\u0435\u0440\u0435\u0434\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435. \u0414\u043B\u044F \u0441\u043C\u0435\u043D\u044B \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430 \u043D\u0443\u0436\u0435\u043D \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C.") : __sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u044D\u0448 \u0438 \u043E\u0447\u0435\u0440\u0435\u0434\u044C \u044D\u0442\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B. \u0421\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F."), __sferaText("\u0412\u044B\u0439\u0442\u0438")))) return;
          await post('/logout');
          close();
          showAuth();
        }
      })])];
    }
    if (page === 'notifications') return [C.group(__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u0445"), [C.toggle(__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u0445"), ui.account.notifications, v => pref('notifications', v)), C.toggle(__sferaText("\u041B\u0438\u0447\u043D\u044B\u0435 \u0447\u0430\u0442\u044B"), ui.account.notifyDirect !== false, v => pref('notifyDirect', v)), C.toggle(__sferaText("\u0413\u0440\u0443\u043F\u043F\u044B"), ui.account.notifyGroup !== false, v => pref('notifyGroup', v)), C.toggle(__sferaText("\u041A\u0430\u043D\u0430\u043B\u044B"), ui.account.notifyChannel !== false, v => pref('notifyChannel', v))]), C.group(__sferaText("\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0438 \u0441\u0447\u0451\u0442\u0447\u0438\u043A\u0438"), [C.toggle(__sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F"), ui.account.preview, v => pref('preview', v)), C.toggle(__sferaText("\u0421\u0447\u0451\u0442\u0447\u0438\u043A\u0438 \u043D\u0430 \u043F\u0430\u043F\u043A\u0430\u0445"), ui.account.badge !== false, async v => {
      await pref('badge', v);
      ui.renderFolders();
    })]), C.group(__sferaText("\u0417\u0432\u0443\u043A\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439"), [C.toggle(__sferaText("\u0417\u0432\u0443\u043A\u043E\u0432\u044B\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"), ui.device.sounds, v => ui.setLocal('sounds', v)), C.slider(__sferaText("\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439"), ui.device.volume, 0, 100, 5, v => ui.setLocal('volume', v), v => v + '%'), C.row({
      label: __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0437\u0432\u0443\u043A"),
      icon: 'volume',
      action: () => ui.playSound()
    }), ...(window.sfera?.platform === 'android' ? [C.toggle(__sferaText("\u0412\u0438\u0431\u0440\u0430\u0446\u0438\u044F"), !!ui.device.vibration, v => ui.setLocal('vibration', v))] : [])]), window.sferaMedia.soundSettings()];
    if (page === 'privacy') return [C.group(__sferaText("\u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C"), [...Object.entries({
      presence: __sferaText("\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C"),
      photo: __sferaText("\u0424\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F"),
      forwarding: __sferaText("\u041F\u0435\u0440\u0435\u0441\u044B\u043B\u043A\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439"),
      invites: __sferaText("\u0413\u0440\u0443\u043F\u043F\u044B \u0438 \u043A\u0430\u043D\u0430\u043B\u044B")
    }).map(([key, label]) => C.row({
      label,
      icon: key === 'photo' ? 'image' : key === 'invites' ? 'users' : 'shield',
      value: {
        all: __sferaText("\u0412\u0441\u0435"),
        contacts: __sferaText("\u041C\u043E\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"),
        nobody: __sferaText("\u041D\u0438\u043A\u0442\u043E")
      }[ui.account[key] || 'all'],
      action: () => navigate('privacy-rule', {
        key,
        label
      })
    }))]), C.group(__sferaText("\u041E\u0431\u0449\u0435\u043D\u0438\u0435"), [C.row({
      label: __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"),
      icon: 'phone',
      value: {
        all: __sferaText("\u0412\u0441\u0435"),
        contacts: __sferaText("\u041C\u043E\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"),
        nobody: __sferaText("\u041D\u0438\u043A\u0442\u043E")
      }[ui.account.calls],
      action: () => navigate('privacy-calls')
    }), C.toggle(__sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C, \u0447\u0442\u043E \u044F \u043F\u0435\u0447\u0430\u0442\u0430\u044E"), ui.account.typing, v => pref('typing', v)), C.row({
      label: __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438"),
      icon: 'user',
      action: () => navigate('privacy-blocked')
    })]), C.group(__sferaText("\u0411\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C"), [C.row({
      label: __sferaText("\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"),
      icon: 'screen',
      action: () => navigate('devices')
    })]), C.group(__sferaText("\u0414\u0430\u043D\u043D\u044B\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u044F"), [text(__sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 \u0438\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F, \u0431\u0435\u0437 \u043D\u043E\u043C\u0435\u0440\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430. \u0418\u043C\u044F \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0432\u0438\u0434\u043D\u044B \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F\u043C \u0441\u0435\u0440\u0432\u0435\u0440\u0430. \u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C \u0444\u043E\u0442\u043E \u043D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E."))])];
    if (page === 'privacy-rule') return [C.group(current.params.label, [['all', __sferaText("\u0412\u0441\u0435")], ['contacts', __sferaText("\u041C\u043E\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B")], ['nobody', __sferaText("\u041D\u0438\u043A\u0442\u043E")]].map(([v, label]) => C.radio(label, 'privacy-rule', v, (ui.account[current.params.key] || 'all') === v, value => pref(current.params.key, value))), current.params.key === 'forwarding' ? __sferaText("\u041F\u0440\u0430\u0432\u0438\u043B\u043E \u0441\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0438\u043C\u044F \u0430\u0432\u0442\u043E\u0440\u0430 \u0443 \u043D\u043E\u0432\u044B\u0445 \u043F\u0435\u0440\u0435\u0441\u044B\u043B\u043E\u043A. \u0423\u0436\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F.") : current.params.key === 'presence' ? __sferaText("\u0423\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u0432\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C\u044E \u0441\u0442\u0430\u0442\u0443\u0441\u0430 \xAB\u0432 \u0441\u0435\u0442\u0438\xBB. \u0422\u043E\u0447\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0439 \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0438 \u043D\u0435 \u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F.") : __sferaText("\u041F\u0440\u0430\u0432\u0438\u043B\u043E \u043F\u0440\u0438\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C. \u0420\u0430\u043D\u0435\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u043A\u043E\u043F\u0438\u0438 \u0434\u0430\u043D\u043D\u044B\u0445 \u043D\u0435 \u0443\u0434\u0430\u043B\u044F\u044E\u0442\u0441\u044F."))];
    if (page === 'privacy-calls') return [C.group(__sferaText("\u041A\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043C\u043D\u0435 \u0437\u0432\u043E\u043D\u0438\u0442\u044C"), [['all', __sferaText("\u0412\u0441\u0435")], ['contacts', __sferaText("\u041C\u043E\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B")], ['nobody', __sferaText("\u041D\u0438\u043A\u0442\u043E")]].map(([v, label]) => C.radio(label, 'calls-rule', v, ui.account.calls === v, async value => {
      try {
        await pref('calls', value);
      } catch (e) {
        await render();
        throw e;
      }
    })), __sferaText("\u041F\u0440\u0430\u0432\u0438\u043B\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442\u0441\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u0434\u043E \u043F\u0435\u0440\u0435\u0434\u0430\u0447\u0438 \u0432\u044B\u0437\u043E\u0432\u0430."))];
    if (page === 'privacy-blocked') {
      const blocked = (await api('/contacts')).filter(c => c.blocked);
      return [C.group(__sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438"), blocked.length ? blocked.map(u => C.row({
        label: u.name,
        hint: '@' + u.username,
        value: __sferaText("\u0420\u0430\u0437\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C"),
        icon: 'user',
        action: async () => {
          await post('/block', {
            id: u.id,
            blocked: false
          });
          await render();
        }
      })) : [text(__sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432 \u043D\u0435\u0442."))])];
    }
    if (page === 'stickers') {
      const packs = {
        'Smileys & Emotion': __sferaText("\u041B\u0438\u0446\u0430 \u0438 \u044D\u043C\u043E\u0446\u0438\u0438"),
        'People & Body': __sferaText("\u041B\u044E\u0434\u0438"),
        'Animals & Nature': __sferaText("\u041F\u0440\u0438\u0440\u043E\u0434\u0430"),
        'Food & Drink': __sferaText("\u0415\u0434\u0430"),
        'Travel & Places': __sferaText("\u041F\u0443\u0442\u0435\u0448\u0435\u0441\u0442\u0432\u0438\u044F"),
        'Activities': __sferaText("\u0417\u0430\u043D\u044F\u0442\u0438\u044F"),
        'Objects': __sferaText("\u041F\u0440\u0435\u0434\u043C\u0435\u0442\u044B"),
        'Symbols': __sferaText("\u0421\u0438\u043C\u0432\u043E\u043B\u044B"),
        'Flags': __sferaText("\u0424\u043B\u0430\u0433\u0438")
      };
      return [C.group(__sferaText("\u041D\u0430\u0431\u043E\u0440\u044B \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432"), Object.entries(packs).map(([id, label]) => C.toggle(label, !(ui.device.hiddenStickerSets || []).includes(id), value => ui.setLocal('hiddenStickerSets', value ? (ui.device.hiddenStickerSets || []).filter(x => x !== id) : [...new Set([...(ui.device.hiddenStickerSets || []), id])]))), __sferaText("\u0412\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0435 \u043D\u0430\u0431\u043E\u0440\u044B \u043D\u0430 \u043E\u0441\u043D\u043E\u0432\u0435 Noto Emoji. \u0412\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u044B\u0439 \u043D\u0430\u0431\u043E\u0440 \u0441\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0432 \u043F\u0430\u043D\u0435\u043B\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432.")), C.group(__sferaText("\u0411\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0430"), [C.row({
        label: __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043D\u0435\u0434\u0430\u0432\u043D\u0438\u0435"),
        icon: 'trash',
        action: async () => {
          if (!(await C.confirmAction(__sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043D\u0435\u0434\u0430\u0432\u043D\u0438\u0435?"), __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u044B\u0435 \u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 GIF \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F."), __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C")))) return;
          const key = state.user.id + ':expressions',
            data = (await localStore.get(key)) || {};
          await localStore.put(key, {
            ...data,
            recent: []
          });
          toast(__sferaText("\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435 \u043E\u0447\u0438\u0449\u0435\u043D\u044B"));
        }
      }), C.row({
        label: __sferaText("\u041C\u043E\u0438 GIF"),
        icon: 'image',
        action: () => navigate('gif-library')
      })])];
    }
    if (page === 'gif-library') {
      const gifs = await localStore.list(state.user.id + ':gif:');
      return [C.group(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 GIF"), gifs.length ? gifs.map(g => C.row({
        label: g.name,
        icon: 'image',
        value: __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C"),
        action: async () => {
          if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C GIF?"), g.name))) return;
          await localStore.remove(state.user.id + ':gif:' + g.id);
          await render();
        }
      })) : [text(__sferaText("\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 GIF \u0447\u0435\u0440\u0435\u0437 \u0432\u043A\u043B\u0430\u0434\u043A\u0443 GIF \u0432 \u043F\u0430\u043D\u0435\u043B\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439. \u041F\u043E\u0438\u0441\u043A \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u043F\u043E \u0438\u043C\u0435\u043D\u0430\u043C \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0445 \u0444\u0430\u0439\u043B\u043E\u0432."))])];
    }
    if (page === 'appearance') {
      const preview = C.el('div', 'appearance-preview');
      preview.innerHTML = __sferaText("<p>\u041F\u0440\u0438\u0432\u0435\u0442! \u041A\u0430\u043A \u0442\u0435\u0431\u0435 \u041E\u0440\u0431\u0438\u0442\u0430?</p><p>\u0423\u044E\u0442\u043D\u043E \u0438 \u0443\u0434\u043E\u0431\u043D\u043E \u2728</p>");
      return [preview, C.group(__sferaText("\u0422\u0435\u043C\u0430 \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044F"), [['light', __sferaText("\u0421\u0432\u0435\u0442\u043B\u0430\u044F")], ['dark', __sferaText("\u0422\u0451\u043C\u043D\u0430\u044F")], ['system', __sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u0430\u044F")]].map(([v, label]) => C.radio(label, 'theme', v, ui.device.theme === v, value => ui.setLocal('theme', value)))), C.group(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F"), [C.slider(__sferaText("\u0420\u0430\u0437\u043C\u0435\u0440 \u0442\u0435\u043A\u0441\u0442\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439"), ui.device.fontSize, 12, 24, 1, v => ui.setLocal('fontSize', v), v => v + ' px'), C.toggle(__sferaText("\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u0438"), ui.device.animations, v => ui.setLocal('animations', v))], __sferaText("\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u0441\u0440\u0430\u0437\u0443. \u041F\u0440\u0438 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u043E\u043C \u0443\u043C\u0435\u043D\u044C\u0448\u0435\u043D\u0438\u0438 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 \u0442\u0430\u043A\u0436\u0435 \u043E\u0442\u043A\u043B\u044E\u0447\u0430\u044E\u0442\u0441\u044F."))];
    }
    if (page === 'updates' && window.SferaAndroid?.distribution?.() === 'fdroid') {
      return [C.group(null, [C.el('p', 'muted', __sferaText('Обновляйте TAMOS через репозиторий TAMOS в F-Droid.'))])];
    }
    if (page === 'updates') return [C.group(null, [window.sferaUpdates.panel()]), C.group(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0432\u044B\u043F\u0443\u0441\u043A\u043E\u0432"), [C.toggle(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0430\u0442\u044C \u043E \u043D\u043E\u0432\u044B\u0445 \u0432\u0435\u0440\u0441\u0438\u044F\u0445"), ui.device.checkUpdates !== false, v => ui.setLocal('checkUpdates', v))], __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043F\u0440\u0438 \u0432\u0445\u043E\u0434\u0435. \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E \u0432\u0430\u0448\u0435\u0439 \u043A\u043E\u043C\u0430\u043D\u0434\u0435."))];
    if (page === 'diagnostics') return [C.group(__sferaText("\u041F\u0435\u0440\u0435\u0434 \u0437\u0432\u043E\u043D\u043A\u043E\u043C"), [text(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0438 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435. \u0422\u0435\u0441\u0442 \u043D\u0435 \u0437\u0432\u043E\u043D\u0438\u0442 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0430\u043C.")), C.row({
      label: __sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432"),
      icon: 'phone',
      action: () => sferaDiagnostics.open()
    })])];
    if (page === 'about') return [C.group(__sferaText("\u0421\u0444\u0435\u0440\u0430 \xB7 \u041E\u0440\u0431\u0438\u0442\u0430"), [text(__sferaText("\u0412\u0435\u0440\u0441\u0438\u044F ") + window.SferaBuild.version), text(__sferaText("Android \u0438 Windows \xB7 \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u043C\u0435\u0441\u0441\u0435\u043D\u0434\u0436\u0435\u0440")), C.row({
      label: __sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"),
      icon: 'download',
      action: () => navigate('updates')
    }), C.row({
      label: __sferaText("\u041F\u043E\u043C\u043E\u0449\u044C"),
      icon: 'help',
      action: () => navigate('help')
    }), C.row({
      label: __sferaText("\u0421\u0442\u043E\u0440\u043E\u043D\u043D\u0438\u0435 \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u044B"),
      icon: 'info',
      action: () => navigate('licenses')
    })])];
    if (page === 'data') {
      const music = window.sferaMusic ? await sferaMusic.settings() : null;
      await sferaCache.prune();
      const stats = await sferaCache.stats();
      return [C.group(__sferaText("\u041A\u044D\u0448 \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"), [C.row({label: __sferaText('Всего в кэше'), value: bytes(Object.values(stats).reduce((total, size) => total + Number(size || 0), 0)), icon: 'file'}), ...Object.entries(stats).map(([label, size]) => C.row({
        label,
        value: bytes(size)
      }))], __sferaText("\u041C\u0435\u0434\u0438\u0430 \u2014 \u0442\u043E\u0447\u043D\u044B\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0445 \u0444\u0430\u0439\u043B\u043E\u0432; \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 JSON \u0431\u0435\u0437 \u0441\u043B\u0443\u0436\u0435\u0431\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 IndexedDB. Медиакэш до 512 МБ на аккаунт. Ранее загруженные страницы переписки хранятся отдельно.")), ...(music ? [music] : []), C.group(__sferaText("\u0410\u0432\u0442\u043E\u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0430"), [C.toggle(__sferaText("\u0424\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438"), ui.device.autoPhotos !== false, v => ui.setLocal('autoPhotos', v)), C.toggle(__sferaText("\u0412\u0438\u0434\u0435\u043E \u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u044B\u0435"), ui.device.autoMedia !== false, v => ui.setLocal('autoMedia', v))], __sferaText("\u0417\u0430\u0433\u0440\u0443\u0436\u0430\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u0440\u044F\u0434\u043E\u043C \u0441 \u0432\u0438\u0434\u0438\u043C\u043E\u0439 \u0447\u0430\u0441\u0442\u044C\u044E \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438. \u041F\u0440\u0438 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C\xBB.")), C.group(__sferaText("\u0425\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u044D\u0448"), [1, 7, 30].map(days => C.radio(days + __sferaText(" \u0434\u043D\u0435\u0439"), 'cache-days', days, (ui.device.cacheDays || 7) === days, async value => {
        ui.setLocal('cacheDays', value);
        await sferaCache.prune();
      }))), C.group(__sferaText("\u041E\u0447\u0438\u0441\u0442\u043A\u0430"), [C.row({
        label: __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u044D\u0448"),
        icon: 'trash',
        danger: true,
        action: async () => {
          if (!(await C.confirmAction(__sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u044D\u0448?"), __sferaText("Загруженные медиа будут удалены с этого устройства. Сохранённая история, черновики и очередь сохранятся."), __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C")))) return;
          await sferaCache.clear();
          await render();
        }
      })])];
    }
    if (page === 'chats') return [C.group(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430"), [C.toggle(__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u043E Enter"), ui.device.enterSend, v => ui.setLocal('enterSend', v), __sferaText("\u0415\u0441\u043B\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E: Ctrl + Enter \u2014 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C, Enter \u2014 \u043D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430."))]), ...(window.sfera?.platform === 'android' ? [] : [C.group(__sferaText("\u0413\u043E\u0440\u044F\u0447\u0438\u0435 \u043A\u043B\u0430\u0432\u0438\u0448\u0438"), [C.row({
      label: __sferaText("\u041F\u043E\u0438\u0441\u043A \u0447\u0430\u0442\u043E\u0432"),
      icon: 'search',
      value: ui.device.searchShortcut || 'Ctrl + K',
      action: () => navigate('shortcuts')
    })])])];
    if (page === 'shortcuts') {
      const selected = ui.device.searchShortcut || 'Ctrl + K';
      return [C.group(__sferaText("\u041F\u043E\u0438\u0441\u043A \u0447\u0430\u0442\u043E\u0432"), ['Ctrl + K', 'Ctrl + F', 'Alt + S'].map(v => C.radio(v, 'search-shortcut', v, selected === v, value => ui.setLocal('searchShortcut', value))), __sferaText("\u041A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u043D\u0430 \u044D\u0442\u043E\u043C \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435. Escape \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0442\u0435\u043A\u0443\u0449\u0443\u044E \u043F\u0430\u043D\u0435\u043B\u044C, Tab \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0430\u0435\u0442 \u0444\u043E\u043A\u0443\u0441."))];
    }
    if (page === 'folders') return [C.group(__sferaText("\u0412\u0430\u0448\u0438 \u043F\u0430\u043F\u043A\u0438"), [...ui.folders.map(f => C.row({
      label: f.name,
      icon: 'folder',
      value: String(state.chats.filter(c => !c.archived && (f.include.includes(c.id) || f.types.includes(c.kind)) && !f.exclude.includes(c.id) && (!f.excludeMuted || !c.muted) && (!f.unreadOnly || c.unread > 0)).length),
      action: () => navigate('folder-edit', f)
    })), C.row({
      label: __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043F\u0430\u043F\u043A\u0443"),
      icon: 'plus',
      action: () => navigate('folder-edit')
    })], __sferaText("\u041E\u0434\u0438\u043D \u0447\u0430\u0442 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0432 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u0445 \u043F\u0430\u043F\u043A\u0430\u0445. \u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u043F\u0430\u043F\u043A\u0443 \u043D\u0430 \u043B\u0435\u0432\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438 \u0434\u043B\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043F\u043E\u0440\u044F\u0434\u043A\u0430. \u041A\u043E\u043D\u0442\u0435\u043A\u0441\u0442\u043D\u043E\u0435 \u043C\u0435\u043D\u044E \u0442\u0430\u043A\u0436\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0447\u0435\u0440\u0435\u0437 Shift + F10."))];
    if (page === 'folder-edit') {
      const f = current.params ? structuredClone(current.params) : {
        name: '',
        types: [],
        include: [],
        exclude: [],
        excludeMuted: false,
        unreadOnly: false
      };
      f.include = f.include.filter(id => state.chats.some(c => c.id === id));
      f.exclude = f.exclude.filter(id => state.chats.some(c => c.id === id));
      const name = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0430\u043F\u043A\u0438"), f.name, 24);
      name.input.id = 'folder-name';
      const count = text(''),
        updateCount = () => {
          count.textContent = __sferaText("\u041F\u043E\u0434\u0445\u043E\u0434\u044F\u0442 ") + state.chats.filter(c => !c.archived && (f.include.includes(c.id) || f.types.includes(c.kind)) && !f.exclude.includes(c.id) && (!f.excludeMuted || !c.muted) && (!f.unreadOnly || c.unread > 0)).length + __sferaText(" \u0447\u0430\u0442\u043E\u0432");
        };
      count.setAttribute('aria-live', 'polite');
      const set = (list, value, on) => {
        f[list] = on ? [...new Set([...f[list], value])] : f[list].filter(x => x !== value);
        updateCount();
      };
      updateCount();
      const save = action(f.id ? __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u0430\u043F\u043A\u0443") : __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C"), async () => {
        save.disabled = true;
        try {
          f.name = name.input.value;
          await api('/folders' + (f.id ? '/' + f.id : ''), {
            method: f.id ? 'PATCH' : 'POST',
            body: f
          });
          await ui.refreshAccount(true);
          await back();
        } finally {
          save.disabled = false;
        }
      });
      save.id = 'save-folder';
      const actions = C.el('div', 'ui-actions');
      actions.append(action(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0430"), back, 'secondary'), save);
      const icons = C.el('div', 'ux-icon-choices');
      for (const ic of ['folder', 'chat', 'users', 'channel', 'bookmark', 'bell', 'globe', 'file']) {
        const button = C.button({
          folder: __sferaText("\u041F\u0430\u043F\u043A\u0430"),
          chat: __sferaText("\u0427\u0430\u0442"),
          users: __sferaText("\u0413\u0440\u0443\u043F\u043F\u0430"),
          channel: __sferaText("\u041A\u0430\u043D\u0430\u043B"),
          bookmark: __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"),
          bell: __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"),
          globe: __sferaText("\u041C\u0438\u0440"),
          file: __sferaText("\u0424\u0430\u0439\u043B")
        }[ic], () => {
          f.icon = ic;
          for (const x of icons.children) x.setAttribute('aria-pressed', String(x === button));
        }, 'icon-button');
        button.append(C.glyph(ic));
        button.setAttribute('aria-pressed', String((f.icon || 'folder') === ic));
        icons.append(button);
      }
      const filters = C.el('details', 'orb-filters');
      filters.append(C.el('summary', null, __sferaText("\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u0444\u0438\u043B\u044C\u0442\u0440\u044B")), C.toggle(__sferaText("\u0418\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0447\u0430\u0442\u044B \u0431\u0435\u0437 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439"), f.excludeMuted, v => {
        f.excludeMuted = v;
        updateCount();
      }), C.toggle(__sferaText("\u0422\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u0435"), f.unreadOnly, v => {
        f.unreadOnly = v;
        updateCount();
      }));
      return [C.group(__sferaText("\u041F\u0430\u043F\u043A\u0430"), [name.wrapper, icons, count]), C.group(__sferaText("\u0412\u043A\u043B\u044E\u0447\u0430\u0442\u044C \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0438"), [['direct', __sferaText("\u041B\u0438\u0447\u043D\u044B\u0435 \u0447\u0430\u0442\u044B")], ['group', __sferaText("\u0413\u0440\u0443\u043F\u043F\u044B")], ['channel', __sferaText("\u041A\u0430\u043D\u0430\u043B\u044B")], ['saved', __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435")]].map(([id, label]) => C.check(label, f.types.includes(id), on => set('types', id, on)))), C.group(null, [filters]), C.group(__sferaText("\u0412\u0441\u0435\u0433\u0434\u0430 \u0432\u043A\u043B\u044E\u0447\u0430\u0442\u044C"), state.chats.filter(c => !c.archived).map(c => C.check(c.title, f.include.includes(c.id), on => set('include', c.id, on)))), C.group(__sferaText("\u0412\u0441\u0435\u0433\u0434\u0430 \u0438\u0441\u043A\u043B\u044E\u0447\u0430\u0442\u044C"), state.chats.filter(c => !c.archived).map(c => C.check(c.title, f.exclude.includes(c.id), on => set('exclude', c.id, on))), __sferaText("\u0418\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u0438\u043C\u0435\u044E\u0442 \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442. \u0410\u0440\u0445\u0438\u0432 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439 \u0432 \u0441\u043F\u0438\u0441\u043A\u0435 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043E\u043A.")), C.group(null, [actions, ...(f.id ? [C.row({
        label: __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0430\u043F\u043A\u0443"),
        icon: 'trash',
        danger: true,
        action: async () => {
          await ui.deleteFolder(f);
          if (!ui.folders.some(x => x.id === f.id)) await back();
        }
      })] : [])])];
    }
    if (page === 'advanced') return [...(await window.sferaNetwork.settings()), ...(window.sfera?.background ? [await backgroundSettings()] : []), ...(window.sfera?.platform === 'android' ? [] : [C.group(__sferaText("\u0418\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441"), [C.slider(__sferaText("\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430"), Math.round(ui.device.zoom * 100), 80, 150, 5, v => ui.setLocal('zoom', v / 100), v => v + '%'), C.slider(__sferaText("\u0428\u0438\u0440\u0438\u043D\u0430 \u0441\u043F\u0438\u0441\u043A\u0430 \u0447\u0430\u0442\u043E\u0432"), ui.device.sidebar, 280, 400, 10, v => ui.setLocal('sidebar', v), v => v + ' px')])]), C.group(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435"), [C.row({
      label: __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u044D\u0448"),
      icon: 'trash',
      action: async () => {
        if (!(await C.confirmAction(__sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u044D\u0448 \u0438\u0441\u0442\u043E\u0440\u0438\u0438?"), __sferaText("\u0411\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u044D\u0442\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430. \u041E\u0447\u0435\u0440\u0435\u0434\u044C \u0438\u0441\u0445\u043E\u0434\u044F\u0449\u0438\u0445, \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0438 \u0438 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F. \u0411\u0435\u0437 \u0441\u0435\u0442\u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u0431\u0443\u0434\u0443\u0442 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B."), __sferaText("\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C")))) return;
        await localStore.clear(state.user.id + ':cache:');
        for (const url of state.blobs.values()) if (typeof url === 'string') URL.revokeObjectURL(url);
        state.blobs.clear();
        toast(__sferaText("\u041A\u044D\u0448 \u043E\u0447\u0438\u0449\u0435\u043D"));
      }
    }), C.row({
      label: __sferaText("\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435"),
      icon: 'sliders',
      action: async () => {
        if (!(await C.confirmAction(__sferaText("\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435?"), __sferaText("\u0421\u0432\u0435\u0442\u043B\u0430\u044F \u0442\u0435\u043C\u0430, \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u044B\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u0442\u0435\u043A\u0441\u0442\u0430, \u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438 \u0448\u0438\u0440\u0438\u043D\u0430 \u0441\u043F\u0438\u0441\u043A\u0430."), __sferaText("\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C")))) return;
        for (const [key, value] of Object.entries({
          theme: 'light',
          sidebar: 320,
          fontSize: 15,
          zoom: 1
        })) ui.setLocal(key, value);
        await render();
      }
    })]), C.group(__sferaText("\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435"), [C.row({
      label: __sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443"),
      icon: 'globe',
      value: location.host,
      action: () => {
        close();
        $('#server-button').click();
      }
    })], __sferaText("\u0410\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0437\u0430\u0434\u0430\u0451\u0442\u0441\u044F \u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F. \u0414\u043B\u044F \u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0447\u0435\u0440\u0435\u0437 \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u043D\u0443\u0436\u0435\u043D HTTPS."))];
    if (page === 'devices') {
      const sessions = (await api('/sessions')).sort((a, b) => Number(b.current) - Number(a.current));
      const revoke = async s => {
        if (!(await C.confirmAction(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0441\u0435\u0430\u043D\u0441?"), __sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043F\u043E\u0442\u0435\u0440\u044F\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0443 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F."), __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C")))) return;
        await api('/sessions/' + s.id, {
          method: 'DELETE'
        });
        toast(__sferaText("\u0421\u0435\u0430\u043D\u0441 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"));
        await render();
      };
      return [C.group(__sferaText("\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B"), sessions.map(s => C.row({
        label: s.current ? __sferaText("\u042D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E") : s.device,
        icon: 'screen',
        value: s.current ? __sferaText("\u0422\u0435\u043A\u0443\u0449\u0438\u0439") : __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C"),
        hint: [s.platform, s.os, __sferaText("\u0410\u043A\u0442\u0438\u0432\u0435\u043D: ") + new Date(s.last_seen).toLocaleString(__sferaLocaleTag()), s.location && s.location !== __sferaText("\u041D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043E") ? __sferaText("\u041F\u0440\u0438\u043C\u0435\u0440\u043D\u043E: ") + s.location : __sferaText("\u041C\u0435\u0441\u0442\u043E \u0432\u0445\u043E\u0434\u0430 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043E")].filter(Boolean).join(' · '),
        action: s.current ? undefined : () => revoke(s)
      }))), C.group(null, [C.row({
        label: __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B"),
        icon: 'logout',
        danger: true,
        disabled: !sessions.some(s => !s.current),
        action: async () => {
          if (!(await C.confirmAction(__sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B?"), __sferaText("\u0412\u044B \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0435\u0441\u044C \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0442\u0435\u043A\u0443\u0449\u0435\u043C \u0441\u0435\u0430\u043D\u0441\u0435."), __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C")))) return;
          await api('/sessions?others=1', {
            method: 'DELETE'
          });
          toast(__sferaText("\u041E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0430\u043D\u0441\u044B \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u044B"));
          await render();
        }
      })], __sferaText("\u041E\u0442\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0443\u0437\u043D\u0430\u0435\u0442 \u043E\u0431 \u043E\u0442\u0437\u044B\u0432\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043F\u0440\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438."))];
    }
    if (page === 'language') {
      const search = C.field(__sferaText("\u041D\u0430\u0439\u0442\u0438 \u044F\u0437\u044B\u043A"), '', 60),
        list = C.el('div');
      search.input.type = 'search';
      search.input.setAttribute('aria-label', __sferaText("\u041D\u0430\u0439\u0442\u0438 \u044F\u0437\u044B\u043A"));
      const draw = () => {
        const value = search.input.value.toLowerCase();
        list.replaceChildren(...sferaLocale.rows.filter(r => (r[0] + ' ' + r[1]).toLowerCase().includes(value)).map(([code, label]) => C.row({
          label,
          value: sferaLocale.requestedCode === code ? '✓' : '',
          action: () => {
            sferaLocale.set(code);
            draw();
          }
        })));
      };
      search.input.oninput = draw;
      draw();
      return [C.group(__sferaText("\u042F\u0437\u044B\u043A \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430"), [search.wrapper, list]), C.group(__sferaText("\u0412\u0440\u0435\u043C\u044F"), [C.toggle(__sferaText("24-\u0447\u0430\u0441\u043E\u0432\u043E\u0439 \u0444\u043E\u0440\u043C\u0430\u0442"), ui.device.time24, v => ui.setLocal('time24', v))])];
    }
    if (page === 'licenses') {
      const response = await fetch('/music-licenses.json');
      if (!response.ok) throw Error('Не удалось загрузить лицензии');
      const data = await response.json();
      const nodes = [text(data.description), ...data.components.map(c => text(c.component + ' · ' + c.licenses.map(l => l.name).join(', ')))];
      for (const [name, license] of Object.entries(data.licenseTexts)) {
        const details = C.el('details');
        details.append(C.el('summary', null, name), C.el('pre', 'third-party-license', license));
        nodes.push(details);
      }
      for (const c of data.components) for (const [name, value] of Object.entries(c.notices)) {
        const details = C.el('details');
        details.append(C.el('summary', null, c.component + ' · ' + name), C.el('pre', 'third-party-license', value));
        nodes.push(details);
      }
      return [C.group(__sferaText("\u0421\u0442\u043E\u0440\u043E\u043D\u043D\u0438\u0435 \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u044B"), nodes)];
    }
    if (page === 'help') return [C.group(__sferaText("\u042D\u043C\u043E\u0434\u0437\u0438"), [text(__sferaText("Noto Emoji \u2014 Google \u0438 \u0430\u0432\u0442\u043E\u0440\u044B \u043F\u0440\u043E\u0435\u043A\u0442\u0430. \u0428\u0440\u0438\u0444\u0442 \u0440\u0430\u0441\u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u043E SIL Open Font License 1.1; \u043B\u0438\u0446\u0435\u043D\u0437\u0438\u044F \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435. \u0414\u0430\u043D\u043D\u044B\u0435: Unicode Emoji 17.0."))]), C.group(__sferaText("\u0421\u0444\u0435\u0440\u0430 Desktop"), [text(__sferaText("\u0412\u0435\u0440\u0441\u0438\u044F ") + window.SferaBuild.version + __sferaText(" \xB7 \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u043C\u0435\u0441\u0441\u0435\u043D\u0434\u0436\u0435\u0440")), text(__sferaText("Ctrl + K \u2014 \u043F\u043E\u0438\u0441\u043A \u0447\u0430\u0442\u043E\u0432. Escape \u2014 \u0437\u0430\u043A\u0440\u044B\u0442\u044C \u043C\u0435\u043D\u044E \u0438\u043B\u0438 \u0432\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043D\u0430\u0437\u0430\u0434. Tab \u0438 Shift + Tab \u2014 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u043C\u0435\u0436\u0434\u0443 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430\u043C\u0438. \u0421\u0442\u0440\u0435\u043B\u043A\u0438 \u043D\u0430 \u0440\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u0435 \u043C\u0435\u043D\u044F\u044E\u0442 \u0448\u0438\u0440\u0438\u043D\u0443 \u0441\u043F\u0438\u0441\u043A\u0430."))]), C.group(__sferaText("\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438"), [text(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043B\u0438\u0447\u043D\u044B\u0439 \u0447\u0430\u0442 \u043F\u043E \u0438\u043C\u0435\u043D\u0438 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0413\u0440\u0443\u043F\u043F\u044B \u0438 \u043A\u0430\u043D\u0430\u043B\u044B \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0432 \u0433\u043B\u0430\u0432\u043D\u043E\u043C \u043C\u0435\u043D\u044E. \u0410\u0440\u0445\u0438\u0432, \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u0435 \u0438 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439 \u2014 \u0432 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u0438 \u043E \u0447\u0430\u0442\u0435."))]), C.group(__sferaText("\u0411\u0435\u0437 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F"), [text(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u0438 \u043E\u0447\u0435\u0440\u0435\u0434\u044C \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0435\u0436\u043D\u0435\u0433\u043E \u0432\u0445\u043E\u0434\u0430. \u041D\u043E\u0432\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0431\u0443\u0434\u0443\u0442 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u044B \u043F\u043E\u0441\u043B\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0441\u0432\u044F\u0437\u0438. \u041D\u043E\u0432\u044B\u0435 \u0444\u0430\u0439\u043B\u044B, \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044F \u0438 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u044B\u0445 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u043E\u0432 \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u0441\u0432\u044F\u0437\u0438."))]), C.group(__sferaText("\u0414\u0430\u043D\u043D\u044B\u0435 \u0438 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"), [text(__sferaText("\u041F\u0430\u043F\u043A\u0438, \u0438\u043C\u044F, \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0438 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0438\u0440\u0443\u044E\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \u0441\u0435\u0440\u0432\u0435\u0440. \u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0438 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0438\u0440\u0443\u044E\u0442\u0441\u044F \u043C\u0435\u0436\u0434\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u043C\u0438. \u0422\u0435\u043C\u0430, \u043C\u0430\u0441\u0448\u0442\u0430\u0431, \u0437\u0432\u0443\u043A \u0438 \u0436\u0443\u0440\u043D\u0430\u043B \u0437\u0432\u043E\u043D\u043A\u043E\u0432 \u043E\u0442\u043D\u043E\u0441\u044F\u0442\u0441\u044F \u043A \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0443. \u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u043E\u0447\u0435\u0440\u0435\u0434\u0438 \u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442 \u0434\u043B\u044F \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430.")), text(__sferaText("\u0414\u043B\u044F \u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0441 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0430 \u043D\u0443\u0436\u0435\u043D \u043E\u0431\u0449\u0438\u0439 \u0441\u0435\u0440\u0432\u0435\u0440. \u0410\u0434\u0440\u0435\u0441 \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \u0432\u0445\u043E\u0434\u0430."))])];
    if (page === 'calls') return callGroups();
    return [];
  }
  function callGroups(value = '') {
    const needle = value.trim().toLocaleLowerCase(__sferaLocaleTag());
    const matches = name => String(name || '').toLocaleLowerCase(__sferaLocaleTag()).includes(needle);
    const history = ui.callHistory.filter(c => matches(c.name) || matches(state.chats.find(x => x.id === c.chat)?.peer?.username));
    const contacts = state.chats.filter(c => c.kind === 'direct' && (matches(c.title) || matches(c.peer?.username)));
    const rows = history.map(c => C.row({
      label: c.name,
      icon: c.video ? 'video' : 'phone',
      hint: __sferaText(c.incoming ? 'Входящий' : 'Исходящий') + ' · ' + new Date(c.created).toLocaleString(__sferaLocaleTag()) + ' · ' + c.status + (c.durationMs ? ' · ' + sferaCall.format(c.durationMs) : ''),
      action: async () => {
        if (!state.chats.some(chat => chat.id === c.chat)) return toast(__sferaText('Чат больше недоступен'));
        await close(); await selectChat(c.chat); await beginCall(c.video);
      }
    }));
    const result = [C.group(__sferaText('Недавние звонки'), rows.length ? rows : [text(__sferaText(needle ? 'Ничего не найдено' : 'Звонков пока нет'))])];
    if (contacts.length) result.push(C.group(__sferaText('Позвонить'), contacts.map(c => C.row({
      label: c.title, icon: 'phone', hint: c.peer?.username ? '@' + c.peer.username : __sferaText(c.peer?.online ? 'В сети' : 'Не в сети'),
      action: async () => { await close(); await selectChat(c.id); await beginCall(false); }
    }))));
    result.push(C.group(null, [C.row({label: __sferaText('Проверить микрофон и камеру'), icon: 'sliders', action: () => sferaDiagnostics.open()})]));
    return result;
  }
  function init() {
    panel = $('#settings-panel');
    body = $('#settings-body');
    title = $('#settings-title');
    title.tabIndex = -1;
    title.setAttribute('autofocus', '');
    query = $('#settings-query');
    screen = C.el('div', 'settings-screen');
    screen.append(...panel.childNodes);
    panel.append(screen);
    $('#settings-back').onclick = guard(back);
    $('#settings-close').onclick = close;
    panel.oncancel = e => {
      e.preventDefault();
      back();
    };
    panel.onclick = e => {
      const r = panel.getBoundingClientRect();
      if (e.target === panel && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close();
    };
    panel.onclose = () => {
      if (!panel.open) {
        endEditing();
        invalidate();
        stack = [];
        current.cache = null;
        dirtyCheck = null;
      }
    };
    query.oninput = () => {
      const value = query.value.trim().toLowerCase();
      if (current.page === 'calls') {
        body.replaceChildren(...callGroups(value));
        return;
      }
      if (!value) {
        render();
        return;
      }
      invalidate();
      const results = [...sections.map(([id, label, ic, hint]) => ({
        id,
        label,
        ic,
        hint
      })), ...terms.map(([id, label]) => ({
        id,
        label,
        ic: sections.find(s => s[0] === id)[2],
        hint: sections.find(s => s[0] === id)[1]
      }))].filter(r => (r.label + ' ' + r.hint).toLowerCase().includes(value));
      body.replaceChildren(C.group(__sferaText("\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043F\u043E\u0438\u0441\u043A\u0430"), results.length ? results.map(r => C.row({
        label: r.label,
        hint: r.hint,
        icon: r.ic,
        action: async () => {
          await navigate(r.id);
          const labels = [...body.querySelectorAll('.ui-label,.ui-slider-heading,.ui-group-title,.ui-field')];
          const target = labels.find(x => x.textContent.includes(r.label));
          target?.scrollIntoView({
            block: 'center'
          });
          target?.closest('label,button,.ui-slider')?.querySelector('input,textarea')?.focus();
        }
      })) : [text(__sferaText("\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E"))]));
    };
  }
  ui.openSettings = async (page = 'home', params = null, options = {}) => {
    if (!panel) init();
    if (panel.open && !leaving && current.page === page && current.params === params) return;
    if (panel.open && !(await mayLeave())) return;
    const wasOpen = panel.open;
    sferaMotion.cancel(panel);
    leaving = null;
    dirtyCheck = null;
    if (!wasOpen) opener = document.activeElement;
    rootKey = options.tab ? page === 'calls' ? 'calls' : 'settings' : null;
    const saved = rootKey ? roots.get(rootKey) : null;
    stack = saved ? saved.stack : options.standalone || page === 'home' || page === 'calls' ? [] : [{
      page: 'home',
      params: null,
      scroll: 0
    }];
    current = saved ? saved.current : {
      page,
      params,
      scroll: 0
    };
    query.value = current.cache?.query || '';
    const root = !options.standalone && sferaMotion.mobile.matches && ['settings', 'calls'].includes(document.body.dataset.orbitRoot);
    panel.classList.toggle('orb-root', root);
    if (!wasOpen) {
      document.activeElement?.blur();
      window.SferaAndroid?.keyboard?.(false);
      if (root) panel.show();else panel.showModal();
      focusHeading();
    }
    const loading = options.tab ? render(!!saved) : wasOpen ? sferaMotion.swap(screen, render) : render();
    if (options.tab) void sferaMotion.tab(panel);else if (!wasOpen) void sferaMotion.enter(panel);
    if (wasOpen) focusHeading();
    await loading;
  };
  ui.dismissSettings = close;
  const auth = showAuth;
  showAuth = function (...args) {
    roots.clear();
    rootKey = null;
    invalidate();
    sferaMotion.cancel(panel);
    leaving = null;
    if (panel?.open) panel.close();
    return auth(...args);
  };
  ui.refreshSecuritySettings = () => {
    if (panel?.open && current.page === 'security') {
      remember();
      return render();
    }
  };
  ui.refreshSettings = () => {
    if (panel?.open && current.page === 'folders') return render();
  };
  ui.syncSettings = () => {
    if (!panel?.open || ui.preferencePending) return;
    const keys = {
      [__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u0445")]: 'notifications',
      [__sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F")]: 'preview',
      [__sferaText("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C, \u0447\u0442\u043E \u044F \u043F\u0435\u0447\u0430\u0442\u0430\u044E")]: 'typing'
    };
    for (const input of body.querySelectorAll('input[role="switch"]')) {
      const key = keys[input.getAttribute('aria-label')];
      if (key && !input.disabled) input.checked = ui.account[key];
    }
    if (current.page === 'privacy-calls') for (const input of body.querySelectorAll('input[name="calls-rule"]')) input.checked = input.value === ui.account.calls;
    if (current.page === 'privacy') for (const row of body.querySelectorAll('.ui-row')) {
      const key = {
          [__sferaText("\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C")]: 'presence',
          [__sferaText("\u0424\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F")]: 'photo',
          [__sferaText("\u041F\u0435\u0440\u0435\u0441\u044B\u043B\u043A\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439")]: 'forwarding',
          [__sferaText("\u0413\u0440\u0443\u043F\u043F\u044B \u0438 \u043A\u0430\u043D\u0430\u043B\u044B")]: 'invites',
          [__sferaText("\u0417\u0432\u043E\u043D\u043A\u0438")]: 'calls'
        }[row.getAttribute('aria-label')],
        value = row.querySelector('.ui-value');
      if (key && value) value.textContent = {
        all: __sferaText("\u0412\u0441\u0435"),
        contacts: __sferaText("\u041C\u043E\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"),
        nobody: __sferaText("\u041D\u0438\u043A\u0442\u043E")
      }[ui.account[key] || 'all'];
    }
  };
})();
