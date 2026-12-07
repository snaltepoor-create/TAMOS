// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    ui = sferaUI;
  let popover = null,
    trigger = null,
    wizard = null;
  Object.assign(paths, {
    moreVertical: 'M12 5h.01 M12 12h.01 M12 19h.01',
    camera: 'M3 7h4l2-3h6l2 3h4v14H3Z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    location: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    poll: 'M5 20V10 M12 20V4 M19 20v-7',
    image: 'M3 3h18v18H3Z m0 14 5-5 4 4 3-3 6 6 M9 8h.01',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2'
  });
  const action = (label, run, cls = 'primary') => {
    const b = C.button(label, run, cls);
    b.textContent = label;
    return b;
  };
  function closeMenu(focus = false) {
    if (!popover) return false;
    popover.remove();
    popover = null;
    trigger?.setAttribute('aria-expanded', 'false');
    if (focus) trigger?.focus();
    return true;
  }
  function closeLoose() {
    closeMenu();
    for (const id of ['message-menu', 'folder-menu']) {
      const n = $('#' + id);
      if (n) n.hidden = true;
    }
    sferaComposer.closePicker(false);
  }
  function positionMenu() {
    if (!popover) return;
    if (popover.classList.contains('ux-attachment-sheet')) {
      const h = visualViewport?.height || innerHeight;
      Object.assign(popover.style, {
        left: '0',
        top: 'auto',
        bottom: Math.max(0, innerHeight - h) + 'px',
        maxHeight: Math.round(h * .72) + 'px'
      });
      return;
    }
    const r = trigger.getBoundingClientRect(),
      h = visualViewport?.height || innerHeight,
      above = r.top - 16,
      below = h - r.bottom - 16,
      useAbove = above >= below;
    popover.style.maxHeight = Math.max(48, useAbove ? above : below) + 'px';
    const width = popover.offsetWidth,
      height = popover.offsetHeight;
    popover.style.left = Math.max(8, Math.min(innerWidth - width - 8, r.left)) + 'px';
    popover.style.top = Math.max(8, Math.min(h - height - 8, useAbove ? r.top - height - 8 : r.bottom + 8)) + 'px';
  }
  function menu(button, items) {
    if (popover && trigger === button) {
      closeMenu(true);
      return;
    }
    closeLoose();
    trigger = button;
    popover = C.el('div', 'ux-popover');
    if (button.id === 'attach' && matchMedia('(max-width:850px),(max-height:500px) and (pointer:coarse)').matches) {
      popover.classList.add('ux-attachment-sheet');
      window.SferaAndroid?.keyboard?.(false);
    }
    popover.setAttribute('role', 'menu');
    button.setAttribute('aria-expanded', 'true');
    for (const [label, ic, run, id] of items) {
      const b = C.button(label, () => {
        closeMenu();
        return run();
      }, 'ux-menu-item');
      if (id) b.id = id;
      b.setAttribute('role', 'menuitem');
      b.append(C.glyph(ic), C.el('span', null, label));
      popover.append(b);
    }
    document.body.append(popover);
    positionMenu();
    popover.firstElementChild?.focus();
  }
  document.addEventListener('pointerdown', e => {
    if (popover && !popover.contains(e.target) && !trigger.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if (!popover) return;
    if (e.key === 'Escape') {
      closeMenu(true);
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      const rows = [...popover.querySelectorAll('button')],
        i = rows.indexOf(document.activeElement);
      rows[e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
      e.preventDefault();
    }
  }, true);
  window.addEventListener('resize', positionMenu);
  visualViewport?.addEventListener('resize', positionMenu);
  function closeContext() {
    for (const id of ['message-menu', 'folder-menu']) {
      const el = $('#' + id);
      if (el && !el.hidden) {
        el.hidden = true;
        return true;
      }
    }
    return false;
  }
  const oldBack = sferaComposer.back;
  sferaComposer.back = () => closeMenu(true) || closeContext() || wizard && $('#modal').open && wizard.back() || oldBack();
  const baseModal = modal;
  modal = function (...args) {
    closeLoose();
    $('#wizard-actions')?.remove();
    $('#modal').classList.remove('ux-wizard');
    baseModal(...args);
  };
  $('#modal').onclick = e => {
    if (e.target !== e.currentTarget) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
  };
  $('#modal').addEventListener('close', () => {
    if ($('#modal').open) return;
    wizard = null;
    $('#modal').classList.remove('ux-wizard');
    $('#wizard-actions')?.remove();
  });
  $('#modal').addEventListener('cancel', e => {
    if (wizard?.back()) {
      e.preventDefault();
    }
  });
  for (const id of ['main-menu-button', 'emoji-button', 'settings-button']) $('#' + id)?.addEventListener('click', () => closeMenu(), true);
  function filePicker(accept = '', capture = false) {
    const f = C.el('input');
    f.type = 'file';
    f.accept = accept;
    if (capture) f.setAttribute('capture', 'environment');
    f.hidden = true;
    document.body.append(f);
    f.onchange = guard(async () => {
      try {
        if (f.files[0]) await upload(f.files[0]);
      } finally {
        f.remove();
      }
    });
    f.addEventListener('cancel', () => f.remove());
    f.click();
  }
  const send = $('#send-button');
  const sendMenu = () => menu(send, [[__sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0437\u0436\u0435"), 'clock', () => scheduleModal(), 'schedule-message']]);
  send.oncontextmenu = e => {
    e.preventDefault();
    sendMenu();
  };
  send.title = __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \xB7 \u0443\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0439\u0442\u0435 \u0438\u043B\u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u043F\u0440\u0430\u0432\u043E\u0439 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u0434\u043B\u044F \u043C\u0435\u043D\u044E");
  send.addEventListener('keydown', e => {
    if (e.key === 'ContextMenu' || e.shiftKey && e.key === 'F10') {
      e.preventDefault();
      sendMenu();
    }
  });
  let sendHold,
    suppressSend = false;
  send.addEventListener('pointerdown', e => {
    suppressSend = false;
    if (e.pointerType === 'touch') sendHold = setTimeout(() => {
      suppressSend = true;
      sendMenu();
    }, 500);
  });
  for (const event of ['pointerup', 'pointercancel', 'pointerleave']) send.addEventListener(event, () => clearTimeout(sendHold));
  send.addEventListener('click', e => {
    if (suppressSend) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressSend = false;
    }
  }, true);
  $('#attach').onclick = () => menu($('#attach'), [[__sferaText("\u0424\u043E\u0442\u043E \u0438\u043B\u0438 \u0432\u0438\u0434\u0435\u043E"), 'image', () => sferaGallery.open()], [__sferaText("\u0424\u0430\u0439\u043B"), 'file', () => sferaMediaFlow.picker('document')], [__sferaText("\u041A\u0430\u043C\u0435\u0440\u0430"), 'camera', () => sferaShares.camera()], [__sferaText("\u041C\u0443\u0437\u044B\u043A\u0430"), 'volume', () => sferaMediaFlow.picker('music')], [__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442"), 'user', () => sferaShares.contact()], [__sferaText("\u0413\u0435\u043E\u043F\u043E\u0437\u0438\u0446\u0438\u044F"), 'location', () => sferaShares.location()], [__sferaText("\u041E\u043F\u0440\u043E\u0441"), 'poll', () => pollModal(), 'new-poll'], [__sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"), 'mic', () => record(false)], [__sferaText("\u0412\u0438\u0434\u0435\u043E\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"), 'video', () => record(true), 'record-video'], [__sferaText("\u041E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F"), 'clock', async () => {
    state.scheduled = !state.scheduled;
    await loadMessages(true);
  }, 'show-scheduled']]);
  function footer(children) {
    $('#wizard-actions')?.remove();
    const box = C.el('div', 'ui-actions ux-footer');
    box.id = 'wizard-actions';
    box.append(...children);
    $('#modal').append(box);
  }
  function wizardPage(title, step, total, nodes, buttons) {
    modal(title, '');
    $('#modal').classList.add('ux-wizard');
    $('#modal-body').append(C.el('p', 'ux-step', __sferaText("\u0428\u0430\u0433 ") + step + __sferaText(" \u0438\u0437 ") + total), ...nodes);
    footer(buttons);
  }
  const originalNewChat = newChat;
  newChat = function (kind = 'direct') {
    if (kind === 'direct') return originalNewChat(kind);
    return window.tamosCreate.open(kind);
  };
  pollModal = function () {
    let options = ['', ''],
      question = '',
      multiple = false,
      anonymous = true;
    modal(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043E\u043F\u0440\u043E\u0441"), '');
    $('#modal').classList.add('ux-wizard');
    const q = C.field(__sferaText("\u0412\u043E\u043F\u0440\u043E\u0441"), '', 200);
    q.input.id = 'poll-question';
    q.input.placeholder = __sferaText("\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u0432\u043E\u043F\u0440\u043E\u0441");
    q.input.oninput = () => question = q.input.value;
    const rows = C.el('div', 'ux-poll-options'),
      add = action(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442"), () => {
        if (options.length < 10) {
          options.push('');
          draw();
          rows.lastElementChild.querySelector('input').focus();
        }
      }, 'secondary');
    function draw() {
      rows.replaceChildren(...options.map((value, index) => {
        const row = C.el('div', 'ux-option'),
          input = C.el('input');
        input.value = value;
        input.maxLength = 100;
        input.placeholder = __sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442 ") + (index + 1);
        input.setAttribute('aria-label', input.placeholder);
        input.oninput = () => options[index] = input.value;
        const remove = C.button(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442 ") + (index + 1), () => {
          options.splice(index, 1);
          draw();
        }, 'icon-button');
        remove.disabled = options.length <= 2;
        remove.append(C.glyph('close'));
        row.append(input, remove);
        return row;
      }));
      add.disabled = options.length >= 10;
    }
    draw();
    $('#modal-body').append(q.wrapper, C.group(__sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0442\u0432\u0435\u0442\u0430"), [rows, add]), C.group(__sferaText("\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B"), [C.toggle(__sferaText("\u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043E\u0442\u0432\u0435\u0442\u043E\u0432"), false, v => multiple = v), C.toggle(__sferaText("\u0410\u043D\u043E\u043D\u0438\u043C\u043D\u044B\u0439 \u043E\u043F\u0440\u043E\u0441"), true, v => anonymous = v)]));
    const send = action(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043E\u043F\u0440\u043E\u0441"), async () => {
      send.disabled = true;
      try {
        if (!question.trim() || options.some(v => !v.trim()) || new Set(options.map(v => v.trim())).size !== options.length) throw Error('Заполните вопрос и разные варианты ответа');
        await sendMessage({
          poll: {
            question,
            options: options.map(v => v.trim()),
            multiple,
            anonymous
          }
        });
        $('#modal').close();
      } finally {
        send.disabled = false;
      }
    });
    send.id = 'send-poll';
    footer([action(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0430"), () => $('#modal').close(), 'secondary'), send]);
    q.input.focus();
  };
  // Keep voice controls with their audio element when messages are reconciled.
  const baseEnhance = sferaComposer.enhanceMessages;
  function enhanceVoice() {
    for (const player of $$('.voice-player')) {
      if (player.querySelector('.voice-speed')) continue;
      const audio = player.querySelector('audio'),
        key = state.user?.id + ':heard:' + player.dataset.voice,
        speed = action(__sferaText("\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0434\u0435\u043D\u0438\u044F"), () => {
          audio.playbackRate = audio.playbackRate === 1 ? 1.5 : audio.playbackRate === 1.5 ? 2 : 1;
          speed.textContent = audio.playbackRate + '×';
          speed.setAttribute('aria-label', __sferaText("\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0434\u0435\u043D\u0438\u044F ") + audio.playbackRate);
        }, 'voice-speed');
      speed.textContent = '1×';
      player.append(speed);
      localStore.get(key).then(value => {
        if (value) player.classList.add('heard');
      });
      audio.addEventListener('ended', () => {
        player.classList.add('heard');
        player.setAttribute('aria-label', __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \xB7 \u043F\u0440\u043E\u0441\u043B\u0443\u0448\u0430\u043D\u043E"));
        localStore.put(key, true);
      });
    }
  }
  sferaComposer.enhanceMessages = () => {
    baseEnhance();
    enhanceVoice();
  };
  const renderBase = renderMessages;
  renderMessages = function (...args) {
    const result = renderBase(...args);
    enhanceVoice();
    return result;
  };
  // Public channels are discovered separately from people; joining is always explicit.
  const baseProfile = profile;
  profile = function () {
    baseProfile();
    const c = current();
    if (c?.description || c?.slug) {
      const info = C.el('p', 'ui-group-hint', [c.description, c.slug ? '@' + c.slug : ''].filter(Boolean).join('\n'));
      $('#modal-body').prepend(info);
      if (c.slug) $('#modal-body').append(C.row({
        label: __sferaText("\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u043A\u0430\u043D\u0430\u043B"),
        icon: 'channel',
        action: async () => {
          await navigator.clipboard.writeText(location.origin + '/?channel=' + encodeURIComponent(c.slug));
          toast(__sferaText("\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430"));
        }
      }));
    }
  };
  const newButton = $('#new-chat');
  newButton.setAttribute('aria-label','Действия');newButton.title='Действия';newButton.dataset.icon='moreVertical';newButton.innerHTML=icon('moreVertical');
  newButton.onclick=()=>menu(newButton,[['Создать группу','users',()=>newChat('group')],['Создать канал','channel',()=>newChat('channel')],[document.body.classList.contains('light')?'Тёмный режим':'Дневной режим',document.body.classList.contains('light')?'moon':'sun',()=>ui.setLocal('theme',document.body.classList.contains('light')?'dark':'light')],['Быстрые контакты','users',()=>window.sferaOrbita.chooseFavorite()],['Вступить по ссылке','link',()=>window.tamosGroups.openInvite()],['Аккаунты','user',()=>ui.showAccounts()]]);
  const slug = new URL(location.href).searchParams.get('channel');
  if (slug && /^[a-z][a-z0-9_]{4,31}$/.test(slug)) {
    let offered = false;
    const originalStart = start;
    start = async function (...args) {
      const result = await originalStart(...args);
      if (state.user && !offered) {
        offered = true;
        modal(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0430\u043D\u0430\u043B"), '');
        $('#modal-body').append(C.el('p', 'ui-group-hint', __sferaText("\u041A\u0430\u043D\u0430\u043B @") + slug + __sferaText(" \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 ") + location.host), action(__sferaText("\u0412\u0441\u0442\u0443\u043F\u0438\u0442\u044C \u0432 \u043A\u0430\u043D\u0430\u043B"), async () => {
          const chat = await post('/channels/join', {
            slug
          });
          $('#modal').close();
          await refreshChats();
          await selectChat(chat.id);
        }));
      }
      return result;
    };
  }
  window.sferaUX = {
    menu,closeMenu
  };
})();
