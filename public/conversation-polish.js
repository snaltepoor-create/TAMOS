// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    list = $('#message-list');
  let reading = false,
    timer,
    loadingNext = false;
  async function nextPage() {
    if (loadingNext || state.search || state.scheduled) return;
    const cid = state.active,
      uid = state.user?.id,
      tail = state.messages.at(-1)?.seq;
    if (!cid || !uid || !tail) return;
    loadingNext = true;
    const generation = ++state.loading,
      box = list.getBoundingClientRect(),
      anchor = [...list.querySelectorAll('[data-message]')].find(r => r.getBoundingClientRect().bottom > box.top),
      anchorId = anchor?.dataset.message,
      anchorTop = anchor?.getBoundingClientRect().top;
    try {
      const data = await api('/chats/' + cid + '/messages?after=' + tail + '&limit=100');
      if (state.active !== cid || state.user?.id !== uid || state.loading !== generation) return;
      state.messages = [...new Map([...state.messages, ...data.messages].map(m => [m.id, m])).values()].sort((a, b) => a.seq - b.seq);
      if (state.messages.length > 200) {
        state.messages = state.messages.slice(-200);
        state.hasMore = true;
      }
      state.receipts = data.receipts;
      renderMessages(false);
      const row = anchorId && list.querySelector('[data-message="' + anchorId + '"]');
      if (row) list.scrollTop += row.getBoundingClientRect().top - anchorTop;
      await acknowledge(cid, state.messages.at(-1)?.seq);
      await sferaReadVisible();
    } finally {
      loadingNext = false;
    }
  }
  const newer = C.button(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F"), nextPage, 'load-older load-newer');
  newer.textContent = __sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F");
  const jump = C.button(__sferaText("\u041A \u043F\u0435\u0440\u0432\u043E\u043C\u0443 \u043D\u0435\u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u043E\u043C\u0443"), () => {
    const divider = list.querySelector('[data-unread-divider]');
    divider?.scrollIntoView({
      block: 'start',
      behavior: sferaUI.device.animations ? 'smooth' : 'instant'
    });
  }, 'first-unread-button');
  jump.textContent = __sferaText("\u041A \u043F\u0435\u0440\u0432\u043E\u043C\u0443 \u043D\u0435\u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u043E\u043C\u0443");
  jump.hidden = true;
  $('#active-conversation').append(jump);
  function mark() {
    for (const divider of list.querySelectorAll('[data-unread-divider]')) divider.remove();
    if (state.unreadSeq && !state.search && !state.scheduled) {
      const row = state.messages.find(m => m.seq >= state.unreadSeq),
        target = row && list.querySelector('[data-message="' + row.id + '"]');
      if (target) {
        const divider = C.el('div', 'unread-divider', __sferaText("\u041D\u0435\u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F"));
        divider.dataset.unreadDivider = 'true';
        target.before(divider);
      }
    }
    for (const m of state.messages) {
      const indicator = list.querySelector('[data-message="' + m.id + '"] .message-status');
      if (!indicator) continue;
      const label = deliveryLabel(m);
      indicator.title = label;
      indicator.setAttribute('aria-label', label);
      indicator.dataset.delivery = label.includes('Прочитано') ? 'read' : label.includes('Доставлено') ? 'delivered' : 'sent';
    }
    newer.remove();
    if (!state.search && !state.scheduled && (current()?.latest?.seq || 0) > (state.messages.at(-1)?.seq || 0)) list.append(newer);
    notice();
  }
  function notice() {
    const divider = list.querySelector('[data-unread-divider]');
    if (!divider) {
      jump.hidden = true;
      return;
    }
    const rect = divider.getBoundingClientRect(),
      box = list.getBoundingClientRect();
    jump.hidden = rect.top >= box.top && rect.bottom <= box.bottom;
  }
  window.sferaReadVisible = async () => {
    if (reading || state.selectingChat || document.hidden || document.querySelector('dialog[open]') || !state.user || !state.active || state.search || state.scheduled || !$('#app').classList.contains('chat-open')) return;
    const box = list.getBoundingClientRect();
    if (box.height < 1) return;
    const visible = [...list.querySelectorAll('[data-message]')].filter(row => {
      const r = row.getBoundingClientRect();
      return r.top < box.bottom && r.bottom > box.top;
    });
    const ids = new Set(visible.map(r => r.dataset.message)),
      seq = Math.max(0, ...state.messages.filter(m => ids.has(m.id)).map(m => m.seq)),
      c = current();
    if (!seq || seq <= (c?.read_seq || 0)) return;
    const uid = state.user.id,
      cid = state.active;
    reading = true;
    try {
      if ((await acknowledge(cid, seq, true)) === false) return;
      if (state.user?.id === uid && c) {
        c.read_seq = seq;
        if (seq >= (c.latest?.seq || 0)) c.unread = 0;else await refreshChats();
        renderChats();
      }
    } finally {
      reading = false;
    }
  };
  const select = selectChat;
  selectChat = async function (cid, ...args) {
    const selection = {};
    state.selectingChat = selection;
    try {
      return await select(cid, ...args);
    } finally {
      if (state.selectingChat === selection) {
        state.selectingChat = null;
        requestAnimationFrame(() => void sferaReadVisible().catch(() => {}));
      }
    }
  };
  const render = renderMessages;
  renderMessages = function (...args) {
    const result = render(...args);
    mark();
    return result;
  };
  list.addEventListener('scroll', () => {
    notice();
    clearTimeout(timer);
    timer = setTimeout(() => void sferaReadVisible().catch(() => {}), 200);
  }, {
    passive: true
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      const input = $('#message-input');
      if (state.reply || state.edit) {
        e.preventDefault();
        clearReply();
        input.focus();
      }
    }
  });
})();
