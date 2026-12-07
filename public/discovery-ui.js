// JavaScript, public/discovery-ui.js, global search scoped to the active account.
'use strict';

(() => {
  const C = UIComponents, T = __sferaText;
  const toolbar = document.querySelector('.sidebar-toolbar');
  const input = document.querySelector('#chat-search');
  const dialog = C.el('dialog', 'tamos-discovery');
  dialog.id = 'tamos-discovery';
  dialog.setAttribute('aria-labelledby', 'tamos-discovery-title');

  const head = C.el('header', 'tamos-discovery-head');
  const close = C.button(T('Закрыть поиск'), closeSearch, 'icon-button');
  close.append(C.glyph('back'));
  const title = C.el('h2', null, T('Поиск'));
  title.id = 'tamos-discovery-title';
  head.append(close, title);

  const field = C.el('div', 'tamos-discovery-query');
  input.placeholder = T('Люди, группы, каналы, боты');
  input.setAttribute('aria-label', T('Поиск'));
  input.autocomplete = 'off';
  input.type = 'search';
  field.append(input);
  const tabs = C.el('nav', 'tamos-discovery-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', T('Категория поиска'));
  const results = C.el('div', 'tamos-discovery-results');
  results.id = 'tamos-search-results';
  results.setAttribute('role', 'tabpanel');
  results.setAttribute('aria-live', 'polite');
  dialog.append(head, field, tabs, results);
  document.body.append(dialog);

  const trigger = C.button(T('Поиск'), () => { void open(); }, 'icon-button');
  trigger.id = 'global-search-button';
  trigger.title = T('Поиск');
  trigger.append(C.glyph('search'));
  toolbar.prepend(trigger);

  const categories = {
    all: 'Все', messages: 'Сообщения', contacts: 'Контакты', people: 'Люди',
    groups: 'Группы', channels: 'Каналы', bots: 'Боты'
  };
  let category = 'all', generation = 0, timer, controller, owner = null;

  function action(label, run, cls = 'secondary') {
    const button = C.button(T(label), run, cls);
    button.textContent = T(label);
    return button;
  }

  for (const [id, label] of Object.entries(categories)) {
    const button = action(label, () => selectCategory(id));
    button.id = 'tamos-search-tab-' + id;
    button.dataset.category = id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', results.id);
    tabs.append(button);
  }

  function renderTabs() {
    for (const button of tabs.children) {
      const selected = button.dataset.category === category;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected) results.setAttribute('aria-labelledby', button.id);
    }
  }

  function selectCategory(id) {
    category = id;
    renderTabs();
    void search();
  }

  tabs.addEventListener('keydown', event => {
    const buttons = [...tabs.children], index = buttons.indexOf(event.target);
    const rtl = getComputedStyle(tabs).direction === 'rtl';
    const offset = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : (rtl ? 1 : -1);
    let next;
    if (event.key === 'Home') next = buttons[0];
    else if (event.key === 'End') next = buttons.at(-1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = buttons[(index + offset + buttons.length) % buttons.length];
    if (!next || index < 0) return;
    event.preventDefault();
    selectCategory(next.dataset.category);
    next.focus();
  });

  function cancel() {
    generation++;
    clearTimeout(timer);
    controller?.abort();
    controller = null;
  }

  function closeSearch() {
    cancel();
    if (!dialog.open) return;
    dialog.close();
    input.value = '';
    results.replaceChildren();
    window.SferaAndroid?.keyboard?.(false);
    trigger.focus();
  }

  function reset() {
    owner = null;
    closeSearch();
  }

  async function open() {
    if (!state.user) return;
    owner = state.user.id;
    category = 'all';
    input.value = '';
    renderTabs();
    if (!dialog.open) dialog.showModal();
    input.focus();
    await search();
  }

  function local(term) {
    const kinds = {people: 'user', bots: 'bot', groups: 'group', channels: 'channel'};
    return state.chats.filter(c => !c.system && (c.title + ' ' + (c.peer?.username || '')).toLowerCase().includes(term))
      .map(c => c.kind === 'direct'
        ? {...c.peer, type: c.peer?.bot ? 'bot' : 'user', contact: true, localChat: c.id}
        : {...c, type: c.kind, localChat: c.id, joined: true})
      .filter(item => category === 'all' || (category === 'contacts' ? item.contact : item.type === kinds[category]));
  }

  async function openDirect(item) {
    const uid = owner;
    const chat = item.localChat ? {id: item.localChat} : await post('/chats', {kind: 'direct', members: [item.id]});
    if (state.user?.id !== uid) return;
    closeSearch();
    if (!item.localChat) await refreshChats();
    if (state.user?.id === uid) await selectChat(chat.id);
  }

  function community(item) {
    cancel();
    const panel = C.el('section', 'tamos-discovery-preview');
    const title = C.el('h3', 'discovery-preview-title');
    title.append(tamosSupport.title(item, 'profile'));
    const group = item.type === 'group';
    const visibility = T(group ? 'Открытая группа' : 'Открытый канал');
    const tag = item.slug ? ' · @' + item.slug : '';
    panel.append(action('К результатам', search), title, C.el('p', null, visibility + tag));
    if (item.description) panel.append(C.el('p', null, item.description));
    panel.append(action(item.joined ? 'Открыть' : group ? 'Вступить в группу' : 'Подписаться', async () => {
      const uid = owner;
      const chat = item.joined ? {id: item.localChat || item.id} : await post('/communities/join', {id: item.id});
      if (state.user?.id !== uid) return;
      closeSearch();
      await refreshChats();
      if (state.user?.id === uid) await selectChat(chat.id);
    }, 'primary'));
    results.replaceChildren(panel);
  }

  function draw(items, strict, term) {
    results.replaceChildren();
    if (strict) results.append(C.el('p', null, T('Поиск по сохранённым чатам')));
    if (!items.length) {
      const hint = term.length < 2 ? 'Введите имя или @username' : 'Ничего не найдено';
      results.append(C.el('p', 'tamos-search-empty', T(hint)));
      return;
    }
    const directory = C.el('div', 'tamos-discovery-list');
    const types = {bot: 'Бот', group: 'Группа', channel: 'Канал', user: 'Пользователь'};
    for (const item of items) {
      const name = item.title || item.name;
      const isCommunity = item.type === 'group' || item.type === 'channel';
      const row = C.el('div', 'tamos-discovery-result');
      const main = C.button(name, () => {
        if (isCommunity) return community(item);
        closeSearch();
        return sferaProfiles.open(item.id);
      }, 'directory-main');
      const picture = C.el('span');
      picture.innerHTML = avatar(name, isCommunity ? item.type : null, false, item.avatar);
      const copy = C.el('span', 'directory-main-text');
      const handle = item.username || item.slug;
      const type = T(item.contact && item.type !== 'bot' ? 'Контакт' : types[item.type] || 'Пользователь');
      const details = C.el('small');
      if (handle) details.append(C.el('bdi', null, '@' + handle), ' · ');
      details.append(type);
      copy.append(C.el('strong', null, name), details);
      main.append(picture.firstElementChild, copy);
      row.append(main);
      if (!isCommunity) {
        const chat = C.button(T('Открыть чат') + ' · ' + name, () => openDirect(item), 'icon-button');
        chat.append(C.glyph('chat'));
        row.append(chat);
      }
      directory.append(row);
    }
    results.append(directory);
    return directory;
  }

  async function search() {
    cancel();
    const ticket = generation, uid = owner, term = input.value.trim();
    const valid = () => ticket === generation && dialog.open && state.user?.id === uid;
    if (!uid || !valid()) return;
    controller = new AbortController();
    const signal = controller.signal;
    if (category === 'messages') {
      await TamosWorkspace.search(results, term, {signal, valid, refresh: search});
      return;
    }
    results.replaceChildren(C.loading(T('Поиск…')));
    try {
      const strict = !!window.sferaNetwork?.strict();
      const route = '/directory?q=' + encodeURIComponent(term) + '&type=' + category;
      let value;
      if (strict) value = {items: local(term.toLowerCase())};
      else {
        if (/^@[a-z][a-z0-9_]{3,30}[a-z0-9]$/i.test(term)) value = await api(route + '&exact=1', {signal});
        if (!value?.items.length) value = await api(route, {signal});
      }
      if (!valid()) return;
      const directory = draw(value.items, strict, term);
      if (directory) await tamosSupport.decorateSearch(value.items, directory);
    } catch (error) {
      if (error.name === 'AbortError' || !valid()) return;
      const notice = C.el('div', 'tamos-search-error');
      notice.setAttribute('role', 'alert');
      notice.append(C.el('strong', null, T('Поиск недоступен')), C.el('p', null, __sferaError(error.message)));
      results.replaceChildren(notice, action('Повторить', search));
    }
  }

  input.oninput = () => {
    cancel();
    if (category !== 'messages') results.replaceChildren(C.loading(T('Поиск…')));
    timer = setTimeout(search, 180);
  };
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeSearch(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancel();
    results.replaceChildren();
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeSearch();
  });
  window.tamosDiscovery = {open, close: closeSearch, reset};
})();
