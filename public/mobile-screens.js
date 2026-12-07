// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents;
  Object.assign(paths, {
    grip: 'M9 5h.01 M15 5h.01 M9 12h.01 M15 12h.01 M9 19h.01 M15 19h.01',
    userPlus: 'M16 21v-2a6 6 0 0 0-12 0v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M20 6v8 M16 10h8'
  });
  const button = (label, ic, fn, cls = 'screen-icon') => {
    const b = C.button(label, fn, cls);
    b.title = label;
    b.append(C.glyph(ic));
    return b;
  };
  const screen = (name, cls) => {
    const d = C.el('dialog', 'mobile-screen ' + cls);
    d.setAttribute('aria-label', name);
    document.body.append(d);
    return d;
  };
  const poll = screen(__sferaText("\u041D\u043E\u0432\u044B\u0439 \u043E\u043F\u0440\u043E\u0441"), 'poll-screen');
  let pollEpoch = 0,
    persistPoll = () => Promise.resolve();
  poll.addEventListener('close', () => {
    void persistPoll();
  });
  poll.addEventListener('cancel', () => void persistPoll());
  window.addEventListener('pagehide', () => void persistPoll());
  pollModal = async function () {
    if (!state.user || !state.active) return;
    const epoch = ++pollEpoch,
      uid = state.user.id,
      cid = state.active,
      key = uid + ':poll-draft:' + cid;
    const saved = await localStore.get(key);
    if (epoch !== pollEpoch || uid !== state.user?.id || cid !== state.active) return;
    const model = {
      question: '',
      options: ['', ''].map(text => ({
        id: crypto.randomUUID(),
        text
      })),
      anonymous: true,
      multiple: false,
      ...saved
    };
    let writes = Promise.resolve(),
      submitted = false,
      sending = false;
    persistPoll = () => {
      if (submitted) return writes;
      const data = structuredClone(model);
      writes = writes.catch(() => {}).then(() => localStore.put(key, data));
      return writes;
    };
    const head = C.el('header', 'screen-header'),
      title = C.el('h2', null, __sferaText("\u041D\u043E\u0432\u044B\u0439 \u043E\u043F\u0440\u043E\u0441")),
      send = C.el('button', 'screen-primary', __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C"));
    send.type = 'button';
    send.id = 'send-poll';
    head.append(button(__sferaText("\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043E\u043F\u0440\u043E\u0441"), 'close', () => poll.close()), title, send);
    const body = C.el('div', 'screen-scroll'),
      question = C.field(__sferaText("\u0412\u043E\u043F\u0440\u043E\u0441"), model.question, 200, true);
    question.input.rows = 2;
    question.input.id = 'poll-question';
    question.input.placeholder = __sferaText("\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u0432\u043E\u043F\u0440\u043E\u0441");
    question.input.setAttribute('aria-label', __sferaText("\u0412\u043E\u043F\u0440\u043E\u0441"));
    const rows = C.el('div', 'poll-edit-options'),
      group = C.el('section', 'screen-section'),
      list = C.el('div', 'screen-group'),
      live = C.el('div', 'screen-live');
    live.setAttribute('aria-live', 'polite');
    const add = C.button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442"), () => {
      model.options.push({
        id: crypto.randomUUID(),
        text: ''
      });
      draw();
      changed();
      rows.lastElementChild.querySelector('input').focus();
    }, 'poll-add');
    add.append(C.glyph('plus'), C.el('span', null, __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442")));
    list.append(rows, add);
    group.append(C.el('h3', null, __sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0442\u0432\u0435\u0442\u0430")), list);
    const valid = () => !!model.question.trim() && model.options.length >= 2 && model.options.length <= 10 && model.options.every(o => o.text.trim()) && new Set(model.options.map(o => o.text.trim())).size === model.options.length;
    function changed() {
      send.disabled = sending || !valid();
      add.disabled = model.options.length >= 10;
      void persistPoll().catch(() => live.textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435"));
    }
    question.input.oninput = () => {
      model.question = question.input.value;
      changed();
    };
    function reorder(id, target) {
      const from = model.options.findIndex(o => o.id === id),
        to = model.options.findIndex(o => o.id === target);
      if (from === to || from < 0 || to < 0) return;
      model.options.splice(to, 0, model.options.splice(from, 1)[0]);
      draw();
      changed();
      live.textContent = __sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0451\u043D \u043D\u0430 \u043F\u043E\u0437\u0438\u0446\u0438\u044E ") + (to + 1);
      rows.querySelector('[data-option="' + id + '"] .poll-grip').focus({
        preventScroll: true
      });
    }
    function draw() {
      rows.replaceChildren(...model.options.map((option, index) => {
        const row = C.el('div', 'poll-edit-option');
        row.dataset.option = option.id;
        const input = C.el('input');
        input.value = option.text;
        input.maxLength = 100;
        input.placeholder = __sferaText("\u0412\u0430\u0440\u0438\u0430\u043D\u0442 ") + (index + 1);
        input.setAttribute('aria-label', input.placeholder);
        input.enterKeyHint = 'next';
        input.oninput = () => {
          option.text = input.value;
          changed();
        };
        input.onkeydown = e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (row.nextElementSibling?.querySelector('input') || add).focus();
          }
        };
        const grip = button(__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442 ") + (index + 1), 'grip', null, 'screen-icon poll-grip');
        grip.setAttribute('aria-description', __sferaText("\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0438\u043B\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0441\u0442\u0440\u0435\u043B\u043A\u0438 \u0432\u0432\u0435\u0440\u0445 \u0438 \u0432\u043D\u0438\u0437"));
        grip.onkeydown = e => {
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            const n = index + (e.key === 'ArrowUp' ? -1 : 1);
            if (model.options[n]) reorder(option.id, model.options[n].id);
          }
        };
        let target = null,
          start = 0;
        grip.onpointerdown = e => {
          start = e.clientY;
          target = option.id;
          grip.setPointerCapture(e.pointerId);
          row.classList.add('is-moving');
        };
        grip.onpointermove = e => {
          if (!grip.hasPointerCapture(e.pointerId)) return;
          const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-option]');
          if (over && rows.contains(over)) target = over.dataset.option;
          for (const r of rows.children) r.classList.toggle('drop-target', r.dataset.option === target);
          const box = body.getBoundingClientRect();
          if (e.clientY > box.bottom - 55) body.scrollTop += 12;else if (e.clientY < box.top + 55) body.scrollTop -= 12;
        };
        grip.onpointerup = e => {
          row.classList.remove('is-moving');
          for (const r of rows.children) r.classList.remove('drop-target');
          if (Math.abs(e.clientY - start) > 8) reorder(option.id, target);
        };
        grip.onpointercancel = () => {
          row.classList.remove('is-moving');
          for (const r of rows.children) r.classList.remove('drop-target');
        };
        const remove = button(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442 ") + (index + 1), 'close', () => {
          model.options.splice(index, 1);
          draw();
          changed();
          rows.children[Math.min(index, model.options.length - 1)].querySelector('input').focus();
        });
        remove.disabled = model.options.length <= 2;
        row.append(grip, input, remove);
        return row;
      }));
    }
    const parameters = C.el('section', 'screen-section'),
      settings = C.el('div', 'screen-group'),
      hint = C.el('p', 'screen-hint');
    const updateHint = () => hint.textContent = model.multiple ? __sferaText("\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0441\u043C\u043E\u0433\u0443\u0442 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432.") : __sferaText("\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0441\u043C\u043E\u0433\u0443\u0442 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u043E\u0434\u0438\u043D \u0432\u0430\u0440\u0438\u0430\u043D\u0442.");
    settings.append(C.toggle(__sferaText("\u0410\u043D\u043E\u043D\u0438\u043C\u043D\u043E\u0435 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u0435"), model.anonymous, v => {
      model.anonymous = v;
      changed();
    }, __sferaText("\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043D\u0435 \u0431\u0443\u0434\u0443\u0442 \u0441\u0432\u044F\u0437\u0430\u043D\u044B \u0441 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C\u0438.")), C.toggle(__sferaText("\u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043E\u0442\u0432\u0435\u0442\u043E\u0432"), model.multiple, v => {
      model.multiple = v;
      updateHint();
      changed();
    }));
    parameters.append(C.el('h3', null, __sferaText("\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B")), settings, hint);
    updateHint();
    draw();
    body.append(question.wrapper, group, parameters, live);
    poll.replaceChildren(head, body);
    send.disabled = !valid();
    send.onclick = guard(async () => {
      if (sending || !valid()) return;
      if (uid !== state.user?.id || cid !== state.active) throw Error('Вернитесь в переписку, для которой создан опрос');
      sending = true;
      send.disabled = true;
      try {
        await queueMessage({
          poll: {
            question: model.question.trim(),
            options: model.options.map(o => o.text.trim()),
            multiple: model.multiple,
            anonymous: model.anonymous
          }
        });
        submitted = true;
        await writes;
        await localStore.remove(key);
        poll.close();
      } finally {
        sending = false;
        send.disabled = !valid();
      }
    });
    if (!poll.open) poll.showModal();
    body.scrollTop = 0;
  };
  const contactsDialog = screen(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), 'contacts-screen');
  let contactEpoch = 0,
    contactUsers = [],
    contactQuery = '',
    contactMenu;
  const contactDirectory = sferaUsernames.directory();
  const closeMenu = () => {
    contactMenu?.remove();
    contactMenu = null;
  };
  contactsDialog.addEventListener('click', e => {
    if (!e.target.closest('.contact-menu')) closeMenu();
  });
  contactsDialog.addEventListener('cancel', e => {
    if (contactMenu) {
      e.preventDefault();
      closeMenu();
    }
  });
  contactsDialog.addEventListener('close', () => {
    if (!contactsDialog.open && document.body.dataset.orbitRoot === 'contacts') void sferaOrbita.rootPage('chats');
  });
  async function openChat(user) {
    const c = await post('/chats', {
      kind: 'direct',
      members: [user.id]
    });
    contactsDialog.close();
    await refreshChats();
    await selectChat(c.id);
  }
  function menuFor(user, row) {
    closeMenu();
    contactMenu = C.el('div', 'contact-menu');
    contactMenu.role = 'menu';
    const block = C.row({
      label: user.blocked ? __sferaText("\u0420\u0430\u0437\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C") : __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C"),
      icon: 'shield',
      action: async () => {
        await post('/block', {
          id: user.id,
          blocked: !user.blocked
        });
        user.blocked = !user.blocked;
        closeMenu();
        drawContacts();
      }
    });
    block.role = 'menuitem';
    contactMenu.append(block);
    row.append(contactMenu);
    block.focus();
  }
  function drawContacts() {
    closeMenu();
    const list = contactsDialog.querySelector('.contacts-rows'),
      query = contactQuery.trim().replace(/^@/, '').toLocaleLowerCase('ru'),
      filtered = contactUsers.filter(u => (u.name + ' ' + u.username).toLocaleLowerCase('ru').includes(query));
    const count = filtered.length;
    contactsDialog.querySelector('.contacts-count').textContent = sferaLocale.contactsCount(count);
    list.replaceChildren(...filtered.map(u => {
      const row = C.el('div', 'contact-entry'),
        person = C.button(__sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C: ") + u.name, () => sferaProfiles.open(u.id), 'contact-person'),
        copy = C.el('span', 'contact-copy');
      const image = C.el('span');
      image.innerHTML = avatar(u.name, null, u.online, u.avatar);
      copy.append(C.el('strong', null, u.name), C.el('span', null, u.username ? '@' + u.username : __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u043D\u0435 \u0437\u0430\u0434\u0430\u043D")));
      person.append(image, copy);
      const chat = button(__sferaText("\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C: ") + u.name, 'chat', () => openChat(u));
      row.append(person, chat);
      row.oncontextmenu = e => {
        e.preventDefault();
        menuFor(u, row);
      };
      row.onkeydown = e => {
        if (e.key === 'ContextMenu' || e.key === 'F10' && e.shiftKey) {
          e.preventDefault();
          menuFor(u, row);
        }
      };
      let timer,
        start,
        suppress = false;
      person.onpointerdown = e => {
        if (e.pointerType === 'mouse') return;
        suppress = false;
        start = {
          x: e.clientX,
          y: e.clientY
        };
        timer = setTimeout(() => {
          suppress = true;
          menuFor(u, row);
        }, 550);
      };
      person.onpointermove = e => {
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) clearTimeout(timer);
      };
      person.onpointerup = person.onpointercancel = () => clearTimeout(timer);
      person.addEventListener('click', e => {
        if (suppress) {
          suppress = false;
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }, true);
      return row;
    }));
    contactDirectory.show(contactQuery, contactsDialog.querySelector('.contacts-directory'), {
      exclude: contactUsers.map(u => u.id)
    });
    if (!count) list.append(C.el('p', 'screen-hint', query ? __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B") : __sferaText("\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0430 \u043F\u043E \u0438\u043C\u0435\u043D\u0438 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F.")));
  }
  async function addContact() {
    const d = screen(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), 'contact-add-screen'),
      head = C.el('header', 'screen-header'),
      body = C.el('div', 'screen-scroll'),
      field = C.field(__sferaText("\u0418\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F"), '', 32),
      results = C.el('div');
    field.input.placeholder = '@username';
    field.input.type = 'search';
    field.input.autocomplete = 'off';
    field.input.setAttribute('aria-label', __sferaText("\u041D\u0430\u0439\u0442\u0438 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F"));
    head.append(button(__sferaText("\u041D\u0430\u0437\u0430\u0434 \u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430\u043C"), 'back', () => d.close()), C.el('h2', null, __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442")));
    body.append(field.wrapper, results);
    d.append(head, body);
    d.onclose = () => d.remove();
    userSearch(field.input, results, guard(async u => {
      await post('/contacts', {
        id: u.id
      });
      const users = await api('/contacts');
      contactUsers = users;
      contactQuery = '';
      contactsDialog.querySelector('input').value = '';
      drawContacts();
      d.close();
    }));
    d.showModal();
    field.input.focus();
  }
  contacts = async function (options = {}) {
    const epoch = ++contactEpoch,
      uid = state.user?.id,
      retained = options.tab && contactsDialog.childElementCount;
    if (!retained) {
      contactQuery = '';
      const head = C.el('header', 'screen-header'),
        search = C.el('label', 'contacts-search'),
        input = C.el('input'),
        scroll = C.el('div', 'screen-scroll');
      head.append(button(__sferaText("\u041D\u0430\u0437\u0430\u0434 \u043A \u0447\u0430\u0442\u0430\u043C"), 'back', () => {
        contactsDialog.close();
        void sferaOrbita.rootPage('chats');
      }, 'screen-icon contacts-back'), C.el('h2', null, __sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B")), button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), 'userPlus', addContact));
      input.type = 'search';
      input.placeholder = __sferaText("\u041F\u043E\u0438\u0441\u043A");
      input.setAttribute('aria-label', __sferaText("\u041F\u043E\u0438\u0441\u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432"));
      input.oninput = () => {
        contactQuery = input.value;
        drawContacts();
      };
      search.append(C.glyph('search'), input);
      scroll.append(search, C.el('p', 'contacts-count', __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026")), C.el('div', 'contacts-rows'), C.el('section', 'contacts-directory directory-results'));
      const content = C.el('div', 'contacts-content');
      content.append(head, scroll);
      contactsDialog.replaceChildren(content);
    }
    contactsDialog.classList.toggle('orb-root-modal', !!options.root);
    if (!contactsDialog.open) {
      if (options.root) contactsDialog.show();else contactsDialog.showModal();
    }
    if (options.tab) void sferaMotion.tab(contactsDialog);
    try {
      const users = await api('/contacts');
      if (uid !== state.user?.id || epoch !== contactEpoch) return;
      contactUsers = users;
      drawContacts();
    } catch (e) {
      if (uid !== state.user?.id || epoch !== contactEpoch) return;
      contactsDialog.querySelector('.contacts-count').textContent = __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B");
      if (!retained) contactsDialog.querySelector('.contacts-rows').replaceChildren(C.row({
        label: __sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"),
        icon: 'refresh',
        action: () => contacts(options)
      }));
    }
  };
  window.sferaContacts = {
    dialog: contactsDialog,
    close: () => contactsDialog.close()
  };
  const baseAuth = showAuth;
  showAuth = function (...args) {
    pollEpoch++;
    poll.close();
    contactsDialog.close();
    contactEpoch++;
    contactDirectory.clear();
    contactUsers = [];
    contactsDialog.replaceChildren();
    return baseAuth(...args);
  };
})();
