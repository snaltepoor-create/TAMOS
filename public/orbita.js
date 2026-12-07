// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    ui = sferaUI,
    app = $('#app');
  Object.assign(paths, {
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    palette: 'M21 12a9 9 0 1 0-9 9h2a2 2 0 0 0 1-4 2 2 0 0 1 1-4h3a2 2 0 0 0 2-1 M7 10h.01 M10 6h.01 M15 7h.01',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v6 M12 7h.01'
  });
  let favorites = [],
    listScroll = 0,
    opener,
    root = 'chats',
    rootRequest = 0;
  const narrow = () => matchMedia('(max-width:850px),(max-height:500px) and (pointer:coarse)').matches;
  const button = (label, ic, fn) => {
    const b = C.button(label, fn, 'orbit-nav-button');
    b.append(C.glyph(ic), C.el('span', null, label));
    b.title = label;
    return b;
  };
  async function rootPage(page) {
    const settings = $('#settings-panel'),
      contactsPanel = window.sferaContacts?.dialog;
    const visible = page === 'chats' ? !app.classList.contains('chat-open') && !settings.open && !contactsPanel?.open : page === 'contacts' ? contactsPanel?.open : settings.open;
    if (page === root && visible) return;
    const request = ++rootRequest;
    if (settings.open && ui.dismissSettings && !(await ui.dismissSettings({
      immediate: true,
      preserve: true
    }))) return;
    if (request !== rootRequest) return;
    sferaMotion.finishAll();
    root = page;
    document.body.dataset.orbitRoot = page;
    for (const d of document.querySelectorAll('dialog.orb-root,dialog.orb-root-modal')) {
      d.close();
      d.classList.remove('orb-root', 'orb-root-modal');
    }
    app.classList.remove('chat-open');
    markNav();
    if (page === 'chats') {
      $('#chat-list').scrollTop = listScroll;
      void sferaMotion.tab($('#chat-sidebar'));
    } else if (page === 'saved') {
      const c = state.chats.find(c => c.kind === 'saved');
      if (c) void selectChat(c.id);
    } else if (page === 'settings' || page === 'calls') {
      void ui.openSettings(page === 'calls' ? 'calls' : 'home', null, {
        tab: true
      });
    } else if (page === 'contacts') {
      void contacts({
        root: narrow(),
        tab: true
      });
    }
  }
  function markNav() {
    for (const b of document.querySelectorAll('[data-orbit-page]')) b.setAttribute('aria-current', String(b.dataset.orbitPage === root));
  }
  const nav = $('#orbit-nav');
  for (const [id, label, ic] of [['chats', __sferaText("\u0427\u0430\u0442\u044B"), 'chat'], ['calls', __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"), 'phone'], ['saved', __sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), 'bookmark']]) {
    const b = button(label, ic, () => rootPage(id));
    b.dataset.orbitPage = id;
    nav.append(b);
  }
  const bottom = C.el('nav', 'orb-bottom-nav');
  bottom.setAttribute('aria-label', __sferaText("\u041E\u0441\u043D\u043E\u0432\u043D\u0430\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F"));
  for (const [id, label, ic] of [['chats', __sferaText("\u0427\u0430\u0442\u044B"), 'chat'], ['calls', __sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"), 'phone'], ['contacts', __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), 'user'], ['settings', __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438"), 'settings']]) {
    const b = button(label, ic, () => rootPage(id));
    b.dataset.orbitPage = id;
    bottom.append(b);
  }
  document.body.append(bottom);
  $('#settings-button').onclick = () => rootPage('settings');
  $('#my-avatar').hidden = false;
  $('#my-avatar').onclick = () => $('#main-menu-button').click();
  $('#my-avatar').title = __sferaText("\u0410\u043A\u043A\u0430\u0443\u043D\u0442\u044B");
  const sidebar = $('#chat-sidebar'),
    listScreen = C.el('div', 'chat-list-screen');
  listScreen.append(...sidebar.childNodes);
  sidebar.append(listScreen);
  async function loadFavorites() {
    if (!state.user) return;
    const uid = state.user.id;
    try {
      const data = await api('/favorites');
      if (state.user?.id !== uid) return;
      favorites = data;
      await localStore.put(uid + ':favorite-contacts', favorites);
    } catch {
      favorites = (await localStore.get(uid + ':favorite-contacts')) || [];
    }
    drawFavorites();
  }
  let favoriteHintOwner=null;
  function drawFavorites() {
    const row = $('#favorite-contacts');
    row.replaceChildren();
    const uid=state.user?.id,introKey='tamos.quick-contacts-intro:'+uid;
    if(!favorites.length&&!localStorage.getItem(introKey)){localStorage.setItem(introKey,'1');favoriteHintOwner=uid;}
    row.hidden=!favorites.length&&favoriteHintOwner!==uid;
    if(row.hidden)return;
    const add = C.button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0431\u044B\u0441\u0442\u0440\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), chooseFavorite, 'favorite-contact');
    const plus = C.el('span', 'favorite-add');
    plus.append(C.glyph('plus'));
    add.append(plus, C.el('span', null, __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C")));
    row.append(add);
    if (!favorites.length) row.append(C.el('p', 'favorite-empty', __sferaText("\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0431\u043B\u0438\u0437\u043A\u0438\u0445 \u0432 \u0431\u044B\u0441\u0442\u0440\u044B\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B")));
    if(!favorites.length){const dismiss=C.button('Скрыть подсказку быстрых контактов',()=>{favoriteHintOwner=null;drawFavorites();},'icon-button favorite-intro-close');dismiss.append(C.glyph('close'));row.append(dismiss);}
    for (const u of favorites) {
      const b = C.button(u.name, () => sferaProfiles.open(u.id), 'favorite-contact'),
        av = C.el('span');
      av.innerHTML = avatar(u.name, null, u.online, u.avatar);
      b.append(av.firstChild, C.el('span', null, u.name));
      b.title = u.name;
      b.oncontextmenu = e => {
        e.preventDefault();
        modal(__sferaText("\u0411\u044B\u0441\u0442\u0440\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), '');
        $('#modal-body').append(C.row({
          label: __sferaText("\u0423\u0431\u0440\u0430\u0442\u044C \u0438\u0437 \u0431\u044B\u0441\u0442\u0440\u044B\u0445 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432"),
          icon: 'trash',
          action: async () => {
            await api('/favorites?id=' + u.id, {
              method: 'DELETE'
            });
            $('#modal').close();
            await loadFavorites();
          }
        }));
      };
      row.append(b);
    }
  }
  async function chooseFavorite() {
    modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0431\u044B\u0441\u0442\u0440\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), '');
    const field = C.field(__sferaText("\u041F\u043E\u0438\u0441\u043A \u043F\u043E @username"), '', 60),
      results = C.el('div');
    $('#modal-body').append(field.wrapper, results);
    userSearch(field.input, results, async u => {
      await post('/favorites', {
        id: u.id
      });
      $('#modal').close();
      await loadFavorites();
    });
    field.input.focus();
  }
  function enterChat() {
    rootRequest++;
    listScroll = $('#chat-list').scrollTop;
    for (const d of document.querySelectorAll('dialog.orb-root,dialog.orb-root-modal')) d.close();
    root = 'chats';
    document.body.dataset.orbitRoot = 'chats';
    markNav();
  }
  const oldSelect = selectChat;
  selectChat = async function (id) {
    enterChat();
    await oldSelect(id);
    if (state.active === id && state.user) await localStore.put(state.user.id + ':last-chat', id);
    markNav();
  };
  $('#chat-back').addEventListener('click', () => {
    $('#chat-list').scrollTop = listScroll;
    markNav();
  });
  const oldStart = start;
  start = async function (...args) {
    const value = await oldStart(...args);
    await loadFavorites();
    const last = await localStore.get(state.user.id + ':last-chat');
    if (!state.active && !narrow() && state.chats.some(c => c.id === last)) await selectChat(last);
    markNav();
    return value;
  };
  const oldRender = renderMessages;
  renderMessages = function (...args) {
    const value = oldRender(...args);
    for (const el of document.querySelectorAll('.message-status')) {
      const text = el.textContent;
      el.title = text;
      el.setAttribute('aria-label', text);
      el.textContent = text.startsWith('✓✓') ? '✓✓' : text.startsWith('✓') ? '✓' : text;
    }
    return value;
  };
  new MutationObserver(() => {
    const text = $('#connection-label').textContent;
    $('.sidebar-footer').classList.toggle('connection-needed', ![__sferaText("\u0412\u044B \u043D\u0430 \u0441\u0432\u044F\u0437\u0438"), ''].includes(text));
  }).observe($('#connection-label'), {
    childList: true,
    subtree: true
  });
  const password = $('#auth-password'),
    wrap = C.el('div', 'password-control'),
    show = C.button(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"), () => {
      password.type = password.type === 'password' ? 'text' : 'password';
      show.setAttribute('aria-pressed', String(password.type === 'text'));
      show.setAttribute('aria-label', password.type === 'text' ? __sferaText("\u0421\u043A\u0440\u044B\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C") : __sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C"));
    }, 'icon-button');
  show.type = 'button';
  show.append(C.glyph('eye'));
  password.before(wrap);
  wrap.append(password, show);
  window.sferaOrbita = {
    rootPage,
    loadFavorites,
    chooseFavorite,
    enterChat
  };
  markNav();
  let swipe;
  const list = $('#message-list');
  list.addEventListener('pointerdown', e => {
    if (window.sferaMessages?.selecting) return;
    if (e.pointerType !== 'touch' || e.target.closest('button,input,a,audio,video')) return;
    const row = e.target.closest('[data-message]');
    if (row) swipe = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      row
    };
  }, {
    passive: true
  });
  list.addEventListener('pointermove', e => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const x = e.clientX - swipe.x,
      y = e.clientY - swipe.y;
    if (Math.abs(y) > 24 && Math.abs(y) > Math.abs(x)) {
      swipe = null;
      return;
    }
    swipe.dx = x;
    swipe.row.classList.toggle('swipe-ready', x > 70 && Math.abs(y) < 24);
  }, {
    passive: true
  });
  const resetSwipe = () => {
    swipe?.row.classList.remove('swipe-ready');
    swipe = null;
  };
  list.addEventListener('pointercancel', resetSwipe);
  list.addEventListener('pointerup', e => {
    if (swipe?.dx > 70 && e.pointerId === swipe.id) {
      messageMenu({
        clientX: e.clientX,
        clientY: e.clientY
      }, swipe.row.dataset.message);
      $('#message-menu [data-action="reply"]')?.click();
    }
    resetSwipe();
  });
})();
