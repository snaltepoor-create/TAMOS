// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const motion = sferaMotion,
    app = $('#app'),
    conversation = $('.conversation'),
    list = $('#chat-list');
  const select = selectChat;
  let closing = null,
    selection = 0,
    listTop = 0;
  const sidebar = $('#chat-sidebar');
  function accessibility() {
    const open = app.classList.contains('chat-open');
    sidebar.inert = motion.mobile.matches && open;
    for (const row of list.querySelectorAll('[data-chat]')) {
      const selected = row.dataset.chat === state.active && (!motion.mobile.matches || open);
      row.classList.toggle('selected', selected);
      row.setAttribute('aria-current', String(selected));
    }
  }
  new MutationObserver(accessibility).observe(app, {
    attributes: true,
    attributeFilter: ['class']
  });
  motion.mobile.addEventListener('change', accessibility);
  new MutationObserver(accessibility).observe(list, {
    childList: true
  });
  accessibility();
  selectChat = async function (id) {
    const alreadyOpen = app.classList.contains('chat-open');
    if (state.active === id && alreadyOpen && !closing) return;
    const same = state.active === id,
      ticket = ++selection;
    if (!alreadyOpen) listTop = list.scrollTop;
    const reversing = !!closing;
    closing = null;
    // Reopening the mounted conversation preserves its editor, playback and scroll.
    if (same) {
      window.sferaOrbita?.enterChat();
      app.classList.add('chat-open');
      if (motion.mobile.matches) void motion.enter(conversation, $('#chat-sidebar'));else motion.cancel(conversation);
      return;
    }
    const change = () => {
      const loading = select(id);
      const placeholder = document.createElement('p');
      placeholder.className = 'navigation-loading';
      placeholder.textContent = __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439\u2026");
      placeholder.setAttribute('role', 'status');
      $('#message-list').replaceChildren(placeholder);
      return loading;
    };
    try {
      const loading = alreadyOpen && !reversing ? motion.swap($('#active-conversation'), change) : change();
      if (!alreadyOpen || reversing) {
        if (motion.mobile.matches) void motion.enter(conversation, $('#chat-sidebar'));else void motion.enter($('#active-conversation'), null);
      }
      await loading;
    } catch (e) {
      if (ticket !== selection || state.active !== id) return;
      const retry = document.createElement('button');
      retry.className = 'secondary';
      retry.textContent = __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0443");
      retry.onclick = guard(async () => {
        await loadMessages(true);
      });
      const error = document.createElement('p');
      error.className = 'navigation-loading';
      error.textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F");
      error.append(document.createElement('br'), retry);
      $('#message-list').replaceChildren(error);
    }
  };
  $('#chat-back').onclick = () => {
    if (closing || !app.classList.contains('chat-open')) return;
    const done = () => {
      app.classList.remove('chat-open');
      sidebar.inert = false;
      list.scrollTop = listTop;
      sferaMotion.restoreFocus(list.querySelector('[data-chat="' + CSS.escape(state.active || '') + '"]'));
    };
    if (!motion.mobile.matches) {
      done();
      return;
    }
    const task = motion.leave(conversation, $('#chat-sidebar')).then(finished => {
      if (finished && closing === task) done();
    }).finally(() => {
      if (closing === task) closing = null;
    });
    closing = task;
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]') && app.classList.contains('chat-open') && motion.mobile.matches) {
      e.preventDefault();
      $('#chat-back').click();
    }
  });
  const auth = showAuth;
  showAuth = function (...args) {
    selection++;
    motion.finishAll();
    closing = null;
    return auth(...args);
  };
})();
