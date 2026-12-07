// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaMessages = (() => {
  const C = UIComponents,
    list = $('#message-list'),
    head = $('.conversation-header'),
    selected = new Set();
  let selecting = false,
    busy = false;
  const bar = C.el('div', 'message-selection');
  bar.hidden = true;
  head.append(bar);
  const messages = () => state.messages.filter(m => selected.has(m.id));
  function clear() {
    selected.clear();
    selecting = false;
    draw();
  }
  function draw() {
    for (const id of selected) if (!state.messages.some(m => m.id === id)) selected.delete(id);
    for (const row of list.querySelectorAll('[data-message]')) {
      row.classList.toggle('message-selected', selected.has(row.dataset.message));
      row.querySelector('.message-select-marker')?.remove();
      if (selecting) {
        const mark = C.el('span', 'message-select-marker', selected.has(row.dataset.message) ? '✓' : '');
        mark.setAttribute('aria-hidden', 'true');
        row.prepend(mark);
        row.setAttribute('role', 'checkbox');
        row.setAttribute('aria-checked', String(selected.has(row.dataset.message)));
        row.tabIndex = 0;
        row.setAttribute('aria-label', __sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435: ") + (state.messages.find(m => m.id === row.dataset.message)?.text || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435")));
      } else {
        for (const a of ['role', 'aria-checked', 'tabindex', 'aria-label']) row.removeAttribute(a);
      }
    }
    bar.hidden = !selecting;
    head.classList.toggle('selecting-messages', selecting);
    bar.replaceChildren();
    if (!selecting) return;
    const add = (label, ic, run) => {
      const b = C.button(label, run, 'icon-button');
      b.innerHTML = icon(ic);
      b.disabled = busy;
      bar.append(b);
      return b;
    };
    add(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435"), 'close', clear);
    bar.append(C.el('strong', null, String(selected.size)));
    add(__sferaText("\u041F\u0435\u0440\u0435\u0441\u043B\u0430\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435"), 'send', forward).disabled = busy || !selected.size;
    add(__sferaText("\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435"), 'file', async () => {
      await navigator.clipboard.writeText(messages().map(m => m.text || m.attachment?.name || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435")).join('\n\n'));
      toast(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u044B"));
    }).disabled = busy || !selected.size;
    const remove = add(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435"), 'trash', erase);
    remove.disabled = busy || !selected.size || messages().some(m => m.sender !== state.user.id && current()?.owner !== state.user.id);
    remove.title = remove.disabled ? __sferaText("\u041C\u043E\u0436\u043D\u043E \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0438\u043B\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0432 \u0441\u0432\u043E\u0435\u0439 \u0433\u0440\u0443\u043F\u043F\u0435") : __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435");
  }
  async function erase() {
    if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C ") + selected.size + __sferaText(" \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439?"), __sferaText("\u041E\u043D\u0438 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0443 \u0432\u0441\u0435\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432."), __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C")))) return;
    busy = true;
    draw();
    try {
      for (const m of messages()) {
        await api('/messages/' + m.id, {
          method: 'DELETE'
        });
        selected.delete(m.id);
      }
      clear();
    } finally {
      busy = false;
      await loadMessages();
      draw();
    }
  }
  async function forward() {
    return sferaForward.open(messages(), {
      onDone: clear
    });
  }
  const menu = messageMenu;
  messageMenu = function (event, id) {
    menu(event, id);
    const b = C.button(__sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"), () => {
      selecting = true;
      selected.add(id);
      $('#message-menu').hidden = true;
      draw();
      bar.querySelector('button')?.focus();
    }, 'ui-row');
    b.textContent = __sferaText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C");
    $('#message-menu').append(b);
  };
  function toggle(row) {
    const id = row.dataset.message;
    selected.has(id) ? selected.delete(id) : selected.add(id);
    if (!selected.size) selecting = false;
    draw();
  }
  let hold = null, suppressClickUntil = 0;
  const cancelHold = () => { if (hold) clearTimeout(hold.timer); hold = null; };
  list.addEventListener('pointerdown', e => {
    cancelHold();
    if (e.pointerType !== 'touch' || busy || selecting || e.target.closest('button,input,textarea,a,audio,video')) return;
    const row = e.target.closest('[data-message]');
    if (!row) return;
    const point = { id: e.pointerId, x: e.clientX, y: e.clientY, row };
    point.timer = setTimeout(() => {
      if (hold !== point || !row.isConnected) return;
      selecting = true; selected.add(row.dataset.message);
      suppressClickUntil = performance.now() + 1000;
      window.getSelection()?.removeAllRanges();
      $('#message-menu').hidden = true;
      draw();
    }, 420);
    hold = point;
  }, { passive: true });
  list.addEventListener('pointermove', e => {
    if (hold?.id === e.pointerId && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) cancelHold();
  }, { passive: true });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'scroll']) list.addEventListener(name, cancelHold, { passive: true });
  list.addEventListener('contextmenu', e => {
    if (!selecting || !e.target.closest('[data-message]')) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  list.addEventListener('click', e => {
    const row = e.target.closest('[data-message]');
    if (!selecting || busy || !row) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (performance.now() < suppressClickUntil) { suppressClickUntil = 0; return; }
    toggle(row);
  }, true);
  list.addEventListener('keydown', e => {
    if (selecting && [' ', 'Enter'].includes(e.key) && e.target.matches('[data-message]')) {
      e.preventDefault();
      toggle(e.target);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && selecting && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      clear();
    }
  });
  const select = selectChat;
  selectChat = async function (...args) {
    clear();
    return select(...args);
  };
  const latest = C.button(__sferaText("\u041F\u0435\u0440\u0435\u0439\u0442\u0438 \u043A \u043D\u043E\u0432\u044B\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u043C"), async () => {
    await loadMessages(true);
    notice();
  }, 'orb-latest');
  latest.hidden = true;
  $('#active-conversation').append(latest);
  function notice() {
    const c = current(),
      newer = (c?.latest?.seq || 0) > (state.messages.at(-1)?.seq || 0),
      away = list.scrollHeight - list.scrollTop - list.clientHeight > 120;
    latest.hidden = !away && !newer;
    latest.textContent = '↓' + (c?.unread ? ' ' + c.unread : '');
    latest.title = c?.unread ? __sferaText("\u041D\u043E\u0432\u044B\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439: ") + c.unread : __sferaText("\u041A \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u043C");
  }
  list.addEventListener('scroll', notice, {
    passive: true
  });
  const render = renderMessages;
  renderMessages = function (...args) {
    const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 32;
    const result = render(...args);
    draw();
    let previous;
    for (const m of state.messages) {
      const row = list.querySelector('[data-message="' + m.id + '"]');
      if (!row) continue;
      const reply = row.querySelector('.reply-preview');
      if (reply && m.reply) {
        reply.tabIndex = 0;
        reply.role = 'button';
        reply.setAttribute('aria-label', __sferaText("\u041F\u0435\u0440\u0435\u0439\u0442\u0438 \u043A \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044E ") + m.reply.name);
        const jump = guard(async () => {
          let found = list.querySelector('[data-message="' + m.reply.id + '"]');
          while (!found && state.hasMore) {
            await loadMessages(false, true);
            found = list.querySelector('[data-message="' + m.reply.id + '"]');
          }
          if (found) {
            found.scrollIntoView({
              block: 'center'
            });
            found.classList.add('profile-highlight');
            setTimeout(() => found.classList.remove('profile-highlight'), 1800);
          } else toast(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0438\u043B\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E"));
        });
        reply.onclick = jump;
        reply.onkeydown = e => {
          if (['Enter', ' '].includes(e.key)) {
            e.preventDefault();
            jump();
          }
        };
      }
    }
    if (args[0] || atEnd) list.scrollTop = list.scrollHeight;
    notice();
    return result;
  };
  const composerBack = window.sferaComposer?.back;
  if (composerBack) window.sferaComposer.back = function (...args) {
    if (selecting && !document.querySelector('dialog[open]')) { clear(); return true; }
    return composerBack(...args);
  };
  return {
    clear,
    notice,
    get selecting() { return selecting; }
  };
})();
