// JavaScript, public/forwarding.js, recipient picker, chat composer draft and forwarding preview; account-bound delivery IDs.
'use strict';
(() => {
  const C = UIComponents, S = SferaSharing, drafts = new Map();
  const text = (id, fallback, ...args) => (globalThis.__sferaContext || ((_id, s, ...a) => __sferaText(s, ...a)))('forward.' + id, fallback, ...args);
  const picture = {
    forward: 'M4 19v-3a7 7 0 0 1 7-7h2V4l8 8-8 7v-5h-2a8 8 0 0 0-7 5Z',
    check: 'm5 12 4 4L19 6', names: 'M16 21v-2a6 6 0 0 0-12 0v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 7 M20 21v-2a6 6 0 0 0-3-5',
    caption: 'M3 5h18v14H3Z M7 10h10 M7 14h6', album: 'M7 3h14v14 M3 7h14v14H3Z M6 17l3-4 3 3 2-2',
    edit: 'm4 16 12-12 4 4L8 20H4Z M13 7l4 4', close: 'm6 6 12 12 M18 6 6 18', back: 'm14 5-7 7 7 7 M7 12h14',
    more: 'M12 5h.01 M12 12h.01 M12 19h.01', search: 'M21 21l-6-6 M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0'
  };
  function glyph(name) {
    const node = C.el('span', 'ft-icon');
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = picture[name] ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + picture[name] + '"/></svg>' : icon(name);
    return node;
  }
  function button(label, name, run, cls = 'ft-icon-button') {
    const b = C.button(label, run, cls);
    if (name) b.append(glyph(name));
    return b;
  }
  const route = () => JSON.stringify([window.sferaNetwork?.mode || 'centralized', !!window.sferaNetwork?.peerMode(), window.sferaNetwork?.accountBinding?.user || null]);
  const key = (uid, cid) => JSON.stringify([uid, cid]);
  const active = () => state.user && drafts.get(key(state.user.id, state.active));
  const valid = s => state.user?.id === s.user && route() === s.route && !s.disposed;
  const eligible = c => !c.readonly && !c.left && (c.kind !== 'channel' || c.owner === state.user?.id);
  let picker = null, detail = null, choosing = false;
  const strip = C.el('div', 'ft-composer-strip');
  strip.hidden = true;
  $('#composer').before(strip);
  const status = C.el('p', 'ft-composer-status');
  status.hidden = true;
  strip.after(status);
  function author(row) { return row.file ? '' : row.message.forwarded || row.message.sender_name || ''; }
  function countLabel(n) {
    const form = new Intl.PluralRules(__sferaLocaleTag()).select(n);
    return text('count.' + form, '{p0} пересылаемых сообщений', n);
  }
  function summary(s) {
    if (s.rows.length !== 1) return countLabel(s.rows.length);
    const row = s.rows[0], m = row.message;
    return (m.attachment ? (s.hideCaption ? '' : row.caption ?? S.summary(m.text || '')) || m.attachment.name : m.poll?.question || S.summary(m.text || '')).slice(0, 220);
  }
  function from(s) {
    if (s.hideAuthor) return text('hidden', 'Имя отправителя скрыто');
    const names = [...new Set(s.rows.map(author).filter(Boolean))];
    return names.join(', ') || text('forwarded', 'Пересланное сообщение');
  }
  function setError(s, error) {
    s.error = __sferaError(error.message || String(error));
    if (picker?.s === s) picker.status.textContent = s.error;
    if (detail?.s === s) detail.status.textContent = s.error;
    renderDraft();
  }
  function removeDialog(d) { if (d?.open) d.close(); d?.remove(); }
  function closePicker(force = false) {
    if (!picker || picker.s.busy && !force) return;
    const p = picker; picker = null;
    p.directory.clear();
    removeDialog(p.dialog);
    if (!p.s.chat && !p.s.busy) p.s.disposed = true;
  }
  function closeDetail(force = false) {
    if (!detail || detail.s.busy && !force) return;
    const d = detail; detail = null;
    d.urls.forEach(url => URL.revokeObjectURL(url));
    removeDialog(d.dialog);
  }
  function doneSelection(s) { const done = s.onDone; s.onDone = null; done?.(); }
  function discard(s) {
    if (s.busy) return;
    if (s.chat) drafts.delete(key(s.user, s.chat));
    s.disposed = true;
    if (picker?.s === s) closePicker(true);
    if (detail?.s === s) closeDetail(true);
    renderDraft();
  }
  function renderDraft() {
    const s = active();
    strip.replaceChildren();
    strip.hidden = !s;
    status.textContent = s?.error || '';
    status.hidden = !s?.error;
    if (s) {
      const open = button(text('options', 'Настройки пересылки'), 'forward', () => preview(s), 'ft-composer-open');
      const copy = C.el('span', 'ft-strip-copy');
      copy.append(C.el('strong', null, from(s)), C.el('span', null, summary(s)));
      open.append(copy);
      const cancel = button(text('cancel', 'Отмена'), 'close', () => discard(s));
      open.disabled = cancel.disabled = s.busy;
      strip.append(open, cancel);
      strip.setAttribute('aria-busy', String(s.busy));
    }
    const has = !!$('#message-input').value.trim() || !!state.attachment || !!s;
    $('#send-button').hidden = !has;
    $('#record-button').hidden = has && !$('#record-button').classList.contains('recording');
  }
  function recipientImage(chat) {
    const image = C.el('span', 'ft-avatar');
    image.innerHTML = avatar(chat.title, chat.kind, chat.peer?.online, chat.peer?.avatar || chat.avatar);
    return image;
  }
  function refreshPicker(p, listChanged = false) {
    if (picker !== p) return;
    const s = p.s, frozen = !!s.plan || s.busy;
    p.dialog.classList.toggle('ft-multiple', p.multiple);
    p.multi.setAttribute('aria-pressed', String(p.multiple));
    p.multi.disabled = frozen;
    p.send.disabled = !p.targets.size || s.busy;
    p.comment.disabled = frozen;
    p.footer.hidden = !p.multiple || !p.targets.size;
    p.title.textContent = p.multiple && p.targets.size ? String(p.targets.size) : text('to', 'Переслать...');
    p.chips.replaceChildren();
    for (const cid of p.targets) {
      const c = state.chats.find(chat => chat.id === cid);
      if (!c) continue;
      const b = button(c.title, null, () => { p.targets.delete(cid); refreshPicker(p); }, 'ft-chip');
      b.append(recipientImage(c), C.el('span', null, c.title), glyph('close'));
      b.disabled = frozen;
      p.chips.append(b);
    }
    p.chips.hidden = !p.multiple || !p.targets.size;
    for (const row of p.recipients.querySelectorAll('[data-forward-target]')) {
      const selected = p.targets.has(row.dataset.forwardTarget);
      row.classList.toggle('ft-selected', selected);
      row.setAttribute('aria-checked', String(selected));
      row.disabled = frozen;
    }
    p.forwardTitle.textContent = from(s);
    p.forwardSummary.textContent = summary(s);
    if (listChanged) p.recipients.scrollTop = 0;
  }
  async function choose(p, cid) {
    if (picker !== p || choosing || p.s.busy || p.s.plan) return;
    if (!valid(p.s)) return setError(p.s, Error(text('changed', 'Аккаунт или режим связи изменился. Откройте пересылку заново.')));
    if (p.multiple) {
      p.targets.has(cid) ? p.targets.delete(cid) : p.targets.add(cid);
      refreshPicker(p); return;
    }
    choosing = true;
    const s = p.s, oldChat = s.chat;
    try {
      if (state.active === cid && state.edit) throw Error(text('finishEdit', 'Завершите редактирование сообщения перед пересылкой.'));
      const existing = drafts.get(key(s.user, cid));
      if (existing?.busy) throw Error(__sferaText('Сохраняем пересылку в очередь…'));
      if (existing && existing !== s) {
        if (!(await C.confirmAction(text('replace', 'Заменить пересылку?'), text('replaceHint', 'В этом чате уже подготовлена пересылка.'), text('replaceAction', 'Заменить')))) return;
      }
      if (!valid(s) || picker !== p) return;
      if (oldChat) drafts.delete(key(s.user, oldChat));
      s.chat = cid;
      drafts.set(key(s.user, cid), s);
      if (state.active === cid && state.reply) clearReply();
      // Install before navigation: renderHeader exposes the strip before history finishes loading.
      closePicker(true);
      if (detail?.s === s) closeDetail(true);
      doneSelection(s);
      const loading = selectChat(cid);
      renderDraft();
      Promise.resolve(loading).then(renderDraft, error => { if (valid(s)) setError(s, error); });
    } catch (error) { setError(s, error); }
    finally { choosing = false; }
  }
  function drawRecipients(p) {
    if (picker !== p) return;
    const query = p.search.value.trim().replace(/^@/, '').toLocaleLowerCase();
    const chats = state.chats.filter(eligible).filter(c => (c.title || '').toLocaleLowerCase().includes(query) || (c.peer?.username || '').toLocaleLowerCase().includes(query));
    chats.sort((a, b) => Number(b.kind === 'saved') - Number(a.kind === 'saved'));
    p.recipients.replaceChildren();
    for (const c of chats) {
      const row = button(c.title, null, () => choose(p, c.id), 'ft-recipient');
      row.dataset.forwardTarget = c.id;
      row.setAttribute('role', 'checkbox');
      const copy = C.el('span', 'ft-recipient-copy');
      copy.append(C.el('strong', null, c.title));
      if (c.peer?.username) {
        const nick = C.el('span', null, '@' + c.peer.username); nick.dir = 'ltr'; copy.append(nick);
      } else if (c.kind === 'group' || c.kind === 'channel') copy.append(C.el('span', null, __sferaText(c.kind === 'group' ? 'Группа' : 'Канал')));
      const mark = C.el('span', 'ft-check'); mark.append(glyph('check'));
      row.append(recipientImage(c), copy, mark);
      let held = false, start, timer;
      row.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch' || p.s.plan) return;
        start = { x: e.clientX, y: e.clientY }; held = false;
        timer = setTimeout(() => {
          if (picker !== p || !row.isConnected) return;
          held = true; p.multiple = true; p.targets.add(c.id); refreshPicker(p);
        }, 420);
      }, { passive: true });
      row.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) clearTimeout(timer); }, { passive: true });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) row.addEventListener(event, () => { clearTimeout(timer); start = null; });
      row.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
      row.oncontextmenu = e => { e.preventDefault(); clearTimeout(timer); if (held) return; p.multiple = true; p.targets.add(c.id); refreshPicker(p); };
      p.recipients.append(row);
    }
    if (!chats.length) p.recipients.append(C.el('p', 'ft-empty', __sferaText('Ничего не найдено')));
    p.directory.show(p.search.value, p.remote, {
      exclude: state.chats.map(c => c.peer?.id).filter(Boolean),
      choose: async u => {
        if (picker !== p || !valid(p.s) || p.s.plan) return;
        const chat = await post('/chats', { kind: 'direct', members: [u.id] });
        await refreshChats();
        if (picker !== p || !valid(p.s)) return;
        p.search.value = '';
        drawRecipients(p);
        await choose(p, chat.id);
      }
    });
    refreshPicker(p, true);
  }
  function openPicker(s) {
    if (s.busy || s.plan) return;
    closeDetail(); closePicker();
    s.disposed = false;
    const dialog = C.el('dialog', 'ft-picker');
    const header = C.el('header', 'ft-header'), title = C.el('h2', null, text('to', 'Переслать...'));
    const searchBar = C.el('label', 'ft-search-box'), search = C.el('input');
    search.type = 'search'; search.placeholder = text('search', 'Поиск'); search.setAttribute('aria-label', search.placeholder);
    const chips = C.el('div', 'ft-chips'), recipients = C.el('div', 'ft-recipients'), remote = C.el('div', 'ft-directory');
    const body = C.el('div', 'ft-picker-body'), footer = C.el('footer', 'ft-picker-footer');
    const comment = C.el('textarea', 'ft-comment'); comment.rows = 1; comment.maxLength = 16000;
    comment.placeholder = text('comment', 'Добавить комментарий'); comment.setAttribute('aria-label', comment.placeholder);
    const status = C.el('p', 'ft-status', s.error || ''); status.setAttribute('role', 'status');
    const p = { s, dialog, title, search, chips, recipients, remote, footer, comment, status, directory: sferaUsernames.directory(), multiple: false, targets: new Set() };
    p.multi = button(text('selectChats', 'Выбрать чаты'), 'check', () => { p.multiple = !p.multiple; p.targets.clear(); refreshPicker(p); });
    searchBar.append(glyph('search'), search);
    searchBar.hidden = true;
    function searchMode(on) {
      p.searching = on; searchBar.hidden = !on; title.hidden = p.multi.hidden = on;
      if (on) search.focus(); else { search.value = ''; drawRecipients(p); }
    }
    header.append(button(text('back', 'Назад'), 'back', () => p.searching ? searchMode(false) : closePicker()), title, searchBar, p.multi,
      button(text('search', 'Поиск'), 'search', () => searchMode(true)));
    const forwarded = button(text('options', 'Настройки пересылки'), 'forward', () => preview(s), 'ft-footer-preview');
    const copy = C.el('span', 'ft-strip-copy');
    p.forwardTitle = C.el('strong'); p.forwardSummary = C.el('span'); copy.append(p.forwardTitle, p.forwardSummary); forwarded.append(copy);
    p.send = button(text('send', 'Отправить'), 'send', () => send(s, [...p.targets], comment.value), 'ft-send');
    const composer = C.el('div', 'ft-multi-composer'); composer.append(comment, p.send);
    footer.append(forwarded, composer, status);
    body.append(chips, recipients, remote);
    dialog.append(header, body, footer);
    dialog.setAttribute('aria-label', text('to', 'Переслать...'));
    picker = p;
    search.oninput = () => drawRecipients(p);
    dialog.oncancel = e => { e.preventDefault(); closePicker(); };
    dialog.addEventListener('close', () => { if (picker === p) closePicker(true); }, { once: true });
    document.body.append(dialog); dialog.showModal(); sferaShares.fit(dialog);
    drawRecipients(p);
  }
  function releaseDetail(d) { d.urls.forEach(url => URL.revokeObjectURL(url)); d.urls.clear(); }
  function mediaKind(m) {
    if (m.attachment?.voice) return 'mic';
    if (m.attachment?.sticker) return 'smile';
    if (m.attachment?.presentation === 'document') return 'file';
    if (m.attachment?.mime?.startsWith('video/')) return 'video';
    if (m.attachment?.mime?.startsWith('image/')) return 'image';
    if (m.attachment?.mime?.startsWith('audio/')) return 'volume';
    if (m.attachment) return 'file';
    return m.poll ? 'poll' : S.parse(m.text)?.type === 'location' ? 'location' : S.parse(m.text)?.type === 'contact' ? 'user' : 'chat';
  }
  async function thumbnail(d, row, host) {
    const a = row.message.attachment;
    if (!a) return;
    let url = row.cover || a.poster;
    if (!S.poster(url)) {
      url = [...document.querySelectorAll('img[data-file],img[data-video-poster]')].find(node => (node.dataset.file || node.dataset.videoPoster) === a.id)?.src;
      if (!url || !/^(blob:|data:image\/)/.test(url)) {
        if (!a.mime?.startsWith('image/') || a.p2p) return;
        const blob = row.file || await sferaCache.cached(a.id);
        if (detail !== d || !host.isConnected || !valid(d.s) || !blob?.type.startsWith('image/')) return;
        url = URL.createObjectURL(blob); d.urls.add(url);
      }
    }
    if (detail !== d || !host.isConnected) return;
    const image = C.el('img'); image.src = url; image.alt = ''; host.replaceChildren(image);
    if (/^(image|video)\//.test(a.mime) && a.presentation !== 'document' && !a.sticker) host.closest('.ft-preview-bubble')?.classList.add('ft-preview-visual');
  }
  async function edit(d, row) {
    const s = d.s;
    if (s.busy || s.plan || !valid(s)) return;
    try {
      const a = row.message.attachment;
      let file = row.original;
      if (!file) {
        const blob = a.p2p ? await sferaNetworkFiles.blob(a.id) : await sferaCache.original(a.id, { expected: a.sha256 });
        if (!valid(s) || detail !== d) return;
        file = new File([blob], a.name, { type: a.mime });
      }
      row.original = file;
      const result = await sferaMediaEditor.open({ file, edit: row.edit, assets: row.assets || [], caption: row.caption ?? S.summary(row.message.text || '') });
      if (!result || !valid(s) || detail !== d) return;
      Object.assign(row, { caption: result.caption ?? row.caption, file: result.file, edit: result.edit, assets: result.assets, cover: result.cover });
      paintPreview(d); renderDraft();
    } catch (error) { setError(s, error); }
  }
  function paintPreview(d) {
    if (detail !== d) return;
    const s = d.s; releaseDetail(d); d.messages.replaceChildren(); d.actions.replaceChildren();
    d.title.textContent = countLabel(s.rows.length);
    const frozen = s.busy || !!s.plan;
    for (const row of s.rows) {
      const m = row.message, bubble = C.el('article', 'ft-preview-bubble');
      if (!s.hideAuthor && author(row)) bubble.append(C.el('strong', 'ft-preview-author', text('from', 'Переслано от') + '\n' + author(row)));
      if (m.attachment || m.poll || S.parse(m.text)) {
        const media = C.el('div', 'ft-preview-media'), thumb = C.el('span', 'ft-preview-thumb'); thumb.append(glyph(mediaKind(m)));
        const copy = C.el('span', 'ft-preview-copy'); copy.append(C.el('strong', null, m.attachment?.name || m.poll?.question || S.summary(m.text)));
        if (m.attachment?.duration) copy.append(C.el('small', null, Math.floor(m.attachment.duration / 60) + ':' + String(Math.floor(m.attachment.duration % 60)).padStart(2, '0')));
        media.append(thumb, copy); bubble.append(media);
        // The fast path after editing already has a Blob and must wait for the new row to be attached.
        queueMicrotask(()=>{if(detail===d&&thumb.isConnected)void thumbnail(d,row,thumb).catch(()=>{});});
      }
      const content = m.attachment ? s.hideCaption ? '' : row.caption ?? S.summary(m.text || '') : m.poll || S.parse(m.text) ? '' : S.summary(m.text || '');
      if (content) bubble.append(C.el('p', 'ft-preview-text', content));
      const tools = C.el('div', 'ft-preview-tools');
      if (m.attachment && /^(image|video)\//.test(m.attachment.mime)) tools.append(button(__sferaText('Редактировать'), 'edit', () => edit(d, row)));
      tools.append(button(__sferaText('Убрать сообщение'), 'close', () => {
        if (frozen) return;
        s.rows = s.rows.filter(value => value !== row);
        if (!s.rows.length) return discard(s);
        paintPreview(d); renderDraft(); if (picker?.s === s) refreshPicker(picker);
      }));
      for (const b of tools.children) b.disabled = frozen;
      bubble.append(tools); d.messages.append(bubble);
    }
    const option = (label, ic, run, checked) => {
      const b = button(label, ic, run, 'ft-option'); b.append(C.el('span', null, label));
      if (checked !== undefined) { b.setAttribute('role', 'menuitemcheckbox'); b.setAttribute('aria-checked', String(checked)); if (checked) b.append(glyph('check')); }
      b.disabled = frozen; d.actions.append(b);
    };
    const manyAuthors = new Set(s.rows.map(author).filter(Boolean)).size > 1;
    option(s.hideAuthor ? manyAuthors ? text('showNames', 'Показать имена отправителей') : text('showName', 'Показать имя отправителя')
      : manyAuthors ? text('hideNames', 'Скрыть имена отправителей') : text('hideName', 'Скрыть имя отправителя'), 'names', () => {
      s.hideAuthor = !s.hideAuthor; if (!s.hideAuthor) s.hideCaption = false; paintPreview(d); renderDraft();
    }, !s.hideAuthor);
    if (s.rows.some(row => row.message.attachment && (row.caption ?? S.summary(row.message.text || '')))) option(s.hideCaption ? text('showCaption', 'Показать подпись') : text('hideCaption', 'Скрыть подпись'), 'caption', () => {
      s.hideCaption = !s.hideCaption; if (s.hideCaption) s.hideAuthor = true; paintPreview(d); renderDraft();
    }, !s.hideCaption);
    if (s.rows.some(row => row.message.attachment?.album)) option(text('group', 'Сгруппировать медиа'), 'album', () => { s.group = !s.group; paintPreview(d); }, s.group);
    option(text('changeRecipient', 'Изменить получателя'), 'forward', () => { closeDetail(); openPicker(s); });
    d.explanation.textContent = s.hideAuthor ? text('hiddenHint', 'Сообщение отправится как Ваше') : text('visibleHint', 'Сообщение отправится как пересланное');
    d.send.disabled = s.busy || !s.rows.length || picker?.s === s && !picker.targets.size;
    d.send.textContent = text('sendMessages', 'Отправить сообщения');
    d.status.textContent = s.error || '';
    if (picker?.s === s) refreshPicker(picker);
  }
  function preview(s) {
    if (!valid(s) || s.busy) return;
    closeDetail();
    const dialog = C.el('dialog', 'ft-preview'), header = C.el('header', 'ft-header'), title = C.el('h2');
    const body = C.el('div', 'ft-preview-body'), messages = C.el('div', 'ft-preview-messages');
    const explanation = C.el('p', 'ft-preview-explanation'), actions = C.el('div', 'ft-options'); actions.setAttribute('role', 'menu');
    const footer = C.el('footer', 'ft-preview-footer'), status = C.el('p', 'ft-status'); status.setAttribute('role', 'status');
    const sendButton = C.button(text('sendMessages', 'Отправить сообщения'), () => {
      if (picker?.s === s) return send(s, [...picker.targets], picker.comment.value);
      if (state.active !== s.chat) return;
      return send(s, [s.chat], $('#message-input').value);
    }, 'ft-preview-send');
    const d = { s, dialog, title, messages, actions, explanation, status, send: sendButton, urls: new Set() };
    header.append(button(text('back', 'Назад'), 'back', () => closeDetail()), title);
    body.append(messages, explanation, actions); footer.append(status, sendButton); dialog.append(header, body, footer);
    detail = d; dialog.setAttribute('aria-label', text('options', 'Настройки пересылки'));
    dialog.oncancel = e => { e.preventDefault(); closeDetail(); };
    dialog.addEventListener('close', () => { if (detail === d) closeDetail(true); }, { once: true });
    document.body.append(dialog); dialog.showModal(); sferaShares.fit(dialog); paintPreview(d);
  }
  function makePlan(s, targets, comment) {
    const peer = !!window.sferaNetwork?.peerMode();
    if (peer && s.rows.some(row => row.message.poll)) throw Error(__sferaText('Интерактивный серверный опрос доступен для пересылки в Centralized. Переключите режим.'));
    const deliveries = [];
    for (const cid of [...new Set(targets)]) {
      const chat = state.chats.find(c => c.id === cid);
      if (!chat || !eligible(chat)) throw Error(__sferaText('Чат недоступен'));
      if (comment.trim()) deliveries.push({ id: crypto.randomUUID(), cid, payload: { text: comment.trim() } });
      const albums = new Map();
      for (const row of s.rows) {
        const m = structuredClone(row.message), a = m.attachment;
        let album = null;
        if (s.group && a?.album && /^(image|video)\//.test(a.mime) && !a.voice && !a.sticker && a.presentation !== 'document') {
          const group = JSON.stringify([m.chat_id || '', a.album]);
          if (!albums.has(group)) albums.set(group, crypto.randomUUID());
          album = albums.get(group);
        }
        const id = crypto.randomUUID(), name = s.hideAuthor || row.file ? null : author(row);
        const caption = s.hideCaption ? '' : row.caption ?? S.summary(m.text || '');
        if (a && (row.file || peer || a.p2p)) deliveries.push({ id, cid, file: row.file, attachment: a, caption, author: name, cover: row.cover || a.poster, album });
        else if (peer || m.transport === 'p2p') deliveries.push({ id, cid, payload: { text: name ? S.forward(m.text, name) : m.text } });
        else deliveries.push({ id, cid, payload: { forward: m.id, forward_hide_author: s.hideAuthor, forward_hide_caption: !!a && s.hideCaption,
          ...(row.caption !== undefined && !s.hideCaption ? { forward_text: row.caption } : {}), ...(a ? { album } : {}) } });
      }
    }
    return { deliveries, completed: new Set(), comment, peer };
  }
  async function send(s, targets, comment = '') {
    if (s.busy || !targets.length || !s.rows.length) return;
    if (!valid(s)) return setError(s, Error(text('changed', 'Аккаунт или режим связи изменился. Откройте пересылку заново.')));
    try { s.plan ||= makePlan(s, targets, comment); } catch (error) { setError(s, error); return; }
    s.busy = true; s.error = '';
    if (picker?.s === s) { picker.status.textContent = __sferaText('Добавляем в очередь…'); refreshPicker(picker); }
    if (detail?.s === s) paintPreview(detail);
    renderDraft();
    try {
      for (const item of s.plan.deliveries) {
        if (s.plan.completed.has(item.id)) continue;
        if (!valid(s)) throw Error(text('changed', 'Аккаунт или режим связи изменился. Откройте пересылку заново.'));
        if (item.attachment) {
          const a = item.attachment;
          let file = item.file;
          if (!file) {
            const blob = a.p2p ? await sferaNetworkFiles.blob(a.id) : await sferaCache.original(a.id, { expected: a.sha256 });
            if (!valid(s)) throw Error(__sferaText('Аккаунт изменился'));
            file = new File([blob], a.name, { type: a.mime });
            item.file = file;
          }
          const caption = S.caption(item.caption, { cover: item.cover, author: item.author, limit: s.plan.peer ? 8000 : 16000 });
          await sferaMediaFlow.enqueue(file, { id: item.id, clientId: item.id, chat: item.cid, user: s.user, presentation: a.presentation || 'media', duration: file.sferaDuration || a.duration,
            voice: a.voice === true, sticker: a.sticker === true, caption, album: item.album });
        } else await sferaSendTo(item.cid, { ...item.payload, client_id: item.id });
        s.plan.completed.add(item.id);
      }
      s.busy = false;
      if (s.chat && s.chat === state.active && $('#message-input').value === s.plan.comment) {
        $('#message-input').value = ''; window.sferaUI?.saveDraft(s.chat, '');
        $('#message-input').dispatchEvent(new Event('input', { bubbles: true }));
      }
      doneSelection(s); discard(s);
      toast(__sferaText('Пересылка добавлена в очередь'));
      return true;
    } catch (error) {
      s.busy = false; setError(s, error);
      if (picker?.s === s) refreshPicker(picker);
      if (detail?.s === s) paintPreview(detail);
      renderDraft(); return false;
    }
  }
  function open(messages, { onDone } = {}) {
    if (picker?.s.busy || detail?.s.busy || !state.user) return;
    const seen = new Set();
    const rows = (messages || []).filter(m => m?.id && !m.deleted && !m.scheduled && !seen.has(m.id) && seen.add(m.id)).map(m => ({ message: structuredClone(m) }));
    if (!rows.length) return;
    rows.sort((a, b) => (a.message.created || 0) - (b.message.created || 0) || (a.message.seq || 0) - (b.message.seq || 0));
    openPicker({ rows, user: state.user.id, route: route(), hideAuthor: false, hideCaption: false, group: true, busy: false, chat: null, onDone, error: '', disposed: false, plan: null });
  }
  const previousMenu = messageMenu;
  messageMenu = function (event, id) {
    previousMenu(event, id);
    const m = state.messages.find(value => value.id === id), menu = $('#message-menu');
    const forward = menu.querySelector('[data-action=forward]'), copy = menu.querySelector('[data-action=copy]');
    if (forward) { forward.disabled = !m || !!m.scheduled; forward.onclick = () => { menu.hidden = true; open([m]); }; }
    if (copy) copy.onclick = guard(async () => { menu.hidden = true; await navigator.clipboard.writeText(S.summary(m?.text || '')); toast(__sferaText('Скопировано')); });
  };
  const previousSelect = selectChat;
  selectChat = async function (...args) {
    const loading = previousSelect(...args); renderDraft();
    try { return await loading; } finally { renderDraft(); }
  };
  const previousHeader = renderHeader;
  renderHeader = function (...args) { const result = previousHeader(...args); renderDraft(); return result; };
  const previousSend = sendMessage;
  sendMessage = async function (extra = {}) {
    const s = active();
    if (!s || extra.poll || state.attachment || state.edit) return previousSend(extra);
    if ($('#send-button').disabled || s.busy) return;
    $('#send-button').disabled = true;
    try { return await send(s, [s.chat], $('#message-input').value); }
    finally { $('#send-button').disabled = false; }
  };
  const previousAuth = showAuth;
  showAuth = function (...args) {
    for (const s of drafts.values()) s.disposed = true;
    if (picker) picker.s.disposed = true;
    if (detail) detail.s.disposed = true;
    closeDetail(true); closePicker(true); drafts.clear(); strip.hidden = status.hidden = true;
    return previousAuth(...args);
  };
  window.addEventListener('sfera-network-change', () => {
    const s = active(); if (s && !valid(s)) setError(s, Error(text('changed', 'Аккаунт или режим связи изменился. Откройте пересылку заново.')));
  });
  window.sferaForward = { open, close: () => { closeDetail(); closePicker(); }, pending: active, clear: () => { const s = active(); if (s) discard(s); } };
})();
