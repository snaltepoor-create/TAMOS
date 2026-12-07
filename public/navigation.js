// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaUI = (() => {
  const C = UIComponents;
  const defaults = {
    theme: localStorage.getItem('sfera.theme') || 'light',
    sidebar: 320,
    fontSize: 15,
    zoom: 1,
    sounds: true,
    volume: 50,
    enterSend: true,
    animations: true,
    time24: true
  };
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('sfera.device') || '{}');
  } catch {}
  const ui = {
    device: {
      ...defaults,
      ...saved
    },
    account: {
      notifications: true,
      preview: true,
      typing: true,
      calls: 'all'
    },
    folders: [],
    drafts: {},
    callHistory: [],
    accountId: null
  };
  let drawer,
    lastRefresh = 0,
    refreshing = false,
    dragged,
    resizeStart,
    draftTimer,
    settingsRequest = Promise.resolve(),
    railSignature = '',
    chatSignature = '',
    refreshDone = Promise.resolve(),
    preferenceVersion = 0,
    accountSwitching = false;
  const sferaPlaybackTime = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  const key = name => state.user.id + ':' + name;
  function applyDevice() {
    const d = ui.device;
    if (!['light', 'dark', 'system'].includes(d.theme)) d.theme = 'light';
    const light = d.theme === 'light' || d.theme === 'system' && !matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.classList.toggle('light', light);
    // Both palettes are authored here; automatic WebView darkening must not recolor them.
    document.documentElement.style.colorScheme = document.body.style.colorScheme = light ? 'only light' : 'only dark';
    document.documentElement.style.backgroundColor = getComputedStyle(document.body).getPropertyValue('--bg').trim();
    window.SferaAndroid?.theme?.(light && !state.call);
    document.body.classList.toggle('reduce-motion', !d.animations);
    document.body.classList.toggle('tamos-high-contrast',!!d.highContrast);
    document.documentElement.style.setProperty('--sidebar-width', Math.max(280, Math.min(400, Number(d.sidebar) || 320)) + 'px');
    document.documentElement.style.setProperty('--message-font', Math.max(12, Math.min(24, Number(d.fontSize) || 15)) + 'px');
    document.documentElement.style.setProperty('--message-font-rem', Math.max(12, Math.min(24, Number(d.fontSize) || 15)) / 16 + 'rem');
    window.sfera?.zoom?.(d.zoom).catch(() => {});
    $('#theme-button')?.setAttribute('aria-label', document.body.classList.contains('light') ? __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043D\u043E\u0447\u043D\u043E\u0439 \u0440\u0435\u0436\u0438\u043C") : __sferaText("\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043D\u043E\u0447\u043D\u043E\u0439 \u0440\u0435\u0436\u0438\u043C"));
  }
  function setLocal(name, value) {
    ui.device[name] = value;
    localStorage.setItem('sfera.device', JSON.stringify(ui.device));
    if (name === 'theme') localStorage.setItem('sfera.theme', value);
    applyDevice();
    if (name === 'time24') renderChats();
  }
  async function setPref(name, value) {
    const uid = state.user?.id;
    const run = async () => {
      preferenceVersion++;
      ui.preferencePending = true;
      try {
        const prefs = await api('/preferences', {
          method: 'PATCH',
          body: {
            [name]: value
          }
        });
        if (state.user?.id !== uid) return;
        ui.account = prefs;
        await localStore.put(uid + ':preferences', prefs);
      } finally {
        ui.preferencePending = false;
      }
    };
    settingsRequest = settingsRequest.catch(() => {}).then(run);
    return settingsRequest;
  }
  async function loadAccount({localOnly = false} = {}) {
    const uid = state.user.id, epoch = state.authEpoch;
    ui.accountId = uid;
    const [folders, prefs, drafts, calls] = await localStore.getMany(
      ['folders', 'preferences', 'drafts', 'calls'].map(name => uid + ':' + name)
    );
    if (state.user?.id !== uid || state.authEpoch !== epoch) return;
    ui.folders = folders || [];
    ui.account = prefs || {
      notifications: true,
      preview: true,
      typing: true,
      calls: 'all'
    };
    ui.drafts = drafts || {};
    ui.callHistory = calls || [];
    lastRefresh = 0;
    await window.sferaDrafts?.load();
    if (!localOnly && state.authEpoch === epoch) await refreshAccount(true);
    renderFolders();
  }
  async function refreshAccount(force = false) {
    if (!state.user) return;
    if (refreshing) {
      if (!force) return;
      await refreshDone;
      return refreshAccount(true);
    }
    if (!force && Date.now() - lastRefresh < 4000) return;
    const uid = state.user.id, epoch = state.authEpoch,
      version = preferenceVersion;
    let complete;
    refreshDone = new Promise(resolve => complete = resolve);
    refreshing = true;
    lastRefresh = Date.now();
    try {
      const [folders, prefs, me] = await Promise.all([api('/folders'), api('/preferences'), api('/me')]);
      if (state.user?.id !== uid || state.authEpoch !== epoch) return;
      ui.folders = folders;
      if (version === preferenceVersion && !ui.preferencePending) ui.account = prefs;
      state.user = me.user;
      await Promise.all([localStore.put(uid + ':folders', folders), localStore.put(uid + ':preferences', ui.account), localStore.put(uid + ':profile', me.user)]);
      if (state.authEpoch !== epoch) return;
      renderFolders();
      renderChats();
      ui.syncSettings?.();
      void window.sferaDrafts?.sync();
    } catch (e) {
      if (e.status && e.status !== 401) toast(__sferaError(e.message));
    } finally {
      refreshing = false;
      complete();
    }
  }
  function saveDraft(cid, text) {
    if (!state.user || !cid || state.edit) return;
    window.sferaDrafts?.changed(cid, text);
    if (text) ui.drafts[cid] = text;else delete ui.drafts[cid];
    clearTimeout(draftTimer);
    const uid = state.user.id;
    const snapshot = {
      ...ui.drafts
    };
    draftTimer = setTimeout(() => localStore.put(uid + ':drafts', snapshot).catch(e => toast(e.message)), 120);
    renderChats();
  }
  async function flushDraft() {
    clearTimeout(draftTimer);
    if (state.user) await localStore.put(key('drafts'), ui.drafts);
    await window.sferaDrafts?.sync();
  }
  function resetAccount() {
    window.tamosSupport?.reset();window.tamosDiscovery?.reset();
    window.sferaDrafts?.reset();
    clearTimeout(draftTimer);
    ui.drafts = {};
    ui.folders = [];
    ui.callHistory = [];
    ui.accountId = null;
    chatSignature = '';
    chatRows.clear();
    railSignature = '';
    renderFolders();
  }
  function matches(c, f) {
    return !c.archived && (f.include.includes(c.id) || f.types.includes(c.kind)) && !f.exclude.includes(c.id) && (!f.excludeMuted || !c.muted) && (!f.unreadOnly || c.unread > 0);
  }
  function folderButton(label, id, ic, count) {
    const b = C.button(label, () => selectFolder(id), 'folder-button' + (state.nav === id ? ' active' : ''));
    b.title = label;
    b.dataset.folder = id;
    b.setAttribute('aria-pressed', String(state.nav === id));
    b.append(C.glyph(ic), C.el('span', 'folder-label', label));
    if (count && ui.account.badge !== false) b.append(C.el('span', 'folder-badge', count > 99 ? '99+' : String(count)));
    return b;
  }
  function selectFolder(id) {
    state.nav = id;
    state.filter = 'all';
    $('#app').classList.remove('chat-open');
    renderFolders();
    renderChats();
  }
  function renderFolders() {
    const rail = $('#folder-list');
    if (!rail || dragged) return;
    const signature = JSON.stringify([state.nav, ui.account.badge, ui.folders, state.chats.map(c => [c.id, c.kind, c.unread, c.muted, c.archived])]);
    if (signature === railSignature) return;
    railSignature = signature;
    const focused = document.activeElement?.dataset.folder;
    rail.replaceChildren();
    rail.append(folderButton(__sferaText("\u0412\u0441\u0435"), 'all', 'chat', state.chats.filter(c => !c.archived).reduce((n, c) => n + c.unread, 0)));
    rail.append(folderButton(__sferaText("\u041B\u0438\u0447\u043D\u044B\u0435"), 'direct', 'user', 0), folderButton(__sferaText("\u0413\u0440\u0443\u043F\u043F\u044B"), 'group', 'users', 0));
    if (state.nav.startsWith('folder:') && !ui.folders.some(f => 'folder:' + f.id === state.nav)) state.nav = 'all';
    for (const f of ui.folders) {
      const b = folderButton(f.name, 'folder:' + f.id, f.icon || 'folder', state.chats.filter(c => matches(c, f)).reduce((n, c) => n + c.unread, 0));
      b.draggable = true;
      b.ondragstart = e => {
        dragged = f.id;
        e.dataTransfer.setData('text/plain', f.id);
        e.dataTransfer.effectAllowed = 'move';
      };
      b.ondragover = e => {
        if (dragged) {
          e.preventDefault();
          b.classList.add('drop-target');
        }
      };
      b.ondragleave = () => b.classList.remove('drop-target');
      b.ondragend = () => {
        dragged = null;
        $$('.drop-target').forEach(x => x.classList.remove('drop-target'));
      };
      b.ondrop = guard(async e => {
        e.preventDefault();
        b.classList.remove('drop-target');
        const from = ui.folders.findIndex(x => x.id === dragged),
          to = ui.folders.findIndex(x => x.id === f.id);
        dragged = null;
        if (from < 0 || from === to) return;
        await moveFolder(from, to);
      });
      b.oncontextmenu = e => {
        e.preventDefault();
        folderMenu(f, e.clientX, e.clientY);
      };
      b.onkeydown = e => {
        if (e.key === 'ContextMenu' || e.shiftKey && e.key === 'F10') {
          e.preventDefault();
          const r = b.getBoundingClientRect();
          folderMenu(f, r.right, r.top);
        }
      };
      rail.append(b);
    }
    const add = folderButton(__sferaText("\u041F\u0430\u043F\u043A\u0438"), 'new-folder', 'plus', 0);
    add.classList.remove('active');
    add.onclick = () => ui.openSettings('folder-edit');
    rail.append(add);
    if (focused) [...rail.children].find(b => b.dataset.folder === focused)?.focus();
  }
  async function moveFolder(from, to) {
    const copy = [...ui.folders];
    copy.splice(to, 0, copy.splice(from, 1)[0]);
    ui.folders = await api('/folders/order', {
      method: 'PUT',
      body: {
        ids: copy.map(f => f.id)
      }
    });
    await localStore.put(key('folders'), ui.folders);
    renderFolders();
  }
  async function deleteFolder(f) {
    if (!(await C.confirmAction(__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0430\u043F\u043A\u0443 \xAB") + f.name + '»?', __sferaText("\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438 \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u0412\u0441\u0435 \u0447\u0430\u0442\u044B\xBB.")))) return;
    await api('/folders/' + f.id, {
      method: 'DELETE'
    });
    await refreshAccount(true);
    ui.refreshSettings?.();
  }
  function folderMenu(f, x, y) {
    const menu = $('#folder-menu');
    menu.replaceChildren();
    const index = ui.folders.findIndex(x => x.id === f.id);
    for (const [name, action, disabled] of [[__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C"), () => ui.openSettings('folder-edit', f)], [__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u044B\u0448\u0435"), () => moveFolder(index, index - 1), index === 0], [__sferaText("\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u043D\u0438\u0436\u0435"), () => moveFolder(index, index + 1), index === ui.folders.length - 1], [__sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0430\u043F\u043A\u0443"), () => deleteFolder(f)]]) {
      const b = C.button(name, async () => {
        menu.hidden = true;
        await action();
      });
      b.textContent = name;
      b.disabled = !!disabled;
      menu.append(b);
    }
    menu.hidden = false;
    menu.style.left = Math.min(x, innerWidth - 218) + 'px';
    menu.style.top = Math.min(y, innerHeight - menu.offsetHeight - 8) + 'px';
    menu.querySelector('button').focus();
  }
  let peopleDirectory;
  const chatRows = new Map();
  function renderChats() {
    queueMicrotask(()=>window.tamosSupport?.decorate());
    if (!state.user) return;
    renderFolders();
    const list = $('#chat-list'),
      search = ''; 
    let chats = state.chats.filter(c => c.system || (state.nav === 'archive' ? c.archived : !c.archived));
    if (state.nav.startsWith('folder:')) {
      const f = ui.folders.find(f => 'folder:' + f.id === state.nav);
      if (f) chats = chats.filter(c => c.system || matches(c, f));
    }
    if (['direct', 'group'].includes(state.nav)) chats = chats.filter(c => c.system || c.kind === state.nav);
    chats = chats.filter(c => (c.title + ' ' + (c.peer?.username || '')).toLowerCase().includes(search));
    const queuedChats = new Set(state.outbox.map(r => r.chat));
    const readThrough = state.receipts.reduce((max,r)=>r.user_id===state.user.id?max:Math.max(max,r.read_seq),0);
    const signatures = new Map(chats.map(c => [c.id,JSON.stringify([
      state.user.id, c.title, c.kind, c.system, c.archived, c.muted, c.pinned, c.unread,
      c.peer?.online, c.peer?.avatar || c.avatar, ui.device.time24, c.id===state.active,
      ui.drafts[c.id], queuedChats.has(c.id), c.latest?.id, c.latest?.created, c.latest?.sender,
      c.latest?.text, c.latest?.attachment?.voice, c.latest?.attachment?.sticker,
      c.latest?.attachment?.duration, c.latest?.attachment?.name,
      c.id===state.active&&readThrough>=c.latest?.seq
    ])]));
    const signature = JSON.stringify([state.user.id,state.nav,[...signatures],state.chats.filter(c=>c.archived).map(c=>c.unread)]);
    if (signature === chatSignature && list.childElementCount) return;
    chatSignature = signature;
    const focused = document.activeElement?.dataset.chat;
    const scroll = list.scrollTop;
    const desired=[];
    if (!search && (state.nav==='archive'||state.chats.some(c=>c.archived))) {
      const count = state.chats.filter(c => c.archived).reduce((n, c) => n + c.unread, 0);
      const archive=C.row({
        label: state.nav === 'archive' ? __sferaText("\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043A \u0447\u0430\u0442\u0430\u043C") : __sferaText("\u0410\u0440\u0445\u0438\u0432"),
        icon: state.nav === 'archive' ? 'back' : 'archive',
        value: count ? String(count) : undefined,
        action: () => selectFolder(state.nav === 'archive' ? 'all' : 'archive')
      });
      archive.classList.add('archive-row');
      desired.push(archive);
    }
    chats.sort((a,b)=>Number(!!b.system)-Number(!!a.system));
    const clock=new Intl.DateTimeFormat(__sferaLocaleTag(),{hour:'2-digit',minute:'2-digit',hour12:!ui.device.time24});
    for (const c of chats) {
      const key=signatures.get(c.id), cached=chatRows.get(c.id);
      if(cached?.key===key){desired.push(cached.node);continue;}
      const b = C.button(c.title, () => selectChat(c.id), 'chat-card' + (c.id === state.active ? ' selected' : ''));
      b.dataset.chat = c.id;if(c.system)b.dataset.system='true';
      if(!c.system){b.oncontextmenu=e=>{e.preventDefault();chatMenu(c,b);};b.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();chatMenu(c,b);}});}
      b.setAttribute('aria-current', c.id === state.active ? 'true' : 'false');
      const av = C.el('span');
      av.innerHTML = avatar(c.title, c.kind, c.peer?.online, c.peer?.avatar || c.avatar);
      b.append(av.firstElementChild);
      const content = C.el('span', 'chat-card-body'),
        top = C.el('span', 'chat-card-top');
      top.append(C.el('strong', null, c.title));
      if (c.muted) {
        const muted = C.glyph('muted');
        muted.title = __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u044B");
        muted.classList.add('chat-marker');
        top.append(muted);
      }
      const when = c.latest ? new Date(c.latest.created) : null;
      const date = C.el('time', null, when ? (Number.isNaN(when.getTime()) ? when.toLocaleTimeString() : clock.format(when)) : '');
      top.append(date);
      const preview = C.el('span', 'chat-preview'),
        p = C.el('span', 'chat-preview-text');
      const draft = ui.drafts[c.id];
      if (draft) {
        p.append(C.el('span', 'draft-label', __sferaText("\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A: ")), document.createTextNode(draft));
      } else {
        if (queuedChats.has(c.id)) p.append(C.el('span', 'outgoing-state', '◷ '));else if (c.latest?.sender === state.user.id) p.append(C.el('span', 'outgoing-state', c.id === state.active && readThrough >= c.latest.seq ? '✓✓ ' : '✓ '));
        p.append(document.createTextNode(c.latest?.text || (c.latest?.attachment?.voice ? __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435") + (c.latest.attachment.duration ? ' · ' + sferaPlaybackTime(c.latest.attachment.duration) : '') : c.latest?.attachment?.sticker ? __sferaText("\u0421\u0442\u0438\u043A\u0435\u0440") : c.latest?.attachment?.name) || (c.kind === 'saved' ? __sferaText("\u0412\u0430\u0448\u0438 \u0437\u0430\u043C\u0435\u0442\u043A\u0438 \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F") : __sferaText("\u041D\u0435\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439"))));
      }
      preview.append(p);
      if (c.unread) preview.append(C.el('span', 'unread' + (c.muted ? ' muted-badge' : ''), c.unread > 99 ? '99+' : String(c.unread)));else if (c.pinned) {
        const pin = C.glyph('pin');
        pin.classList.add('chat-marker');
        pin.title = __sferaText("\u0417\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u043E");
        preview.append(pin);
      }
      content.append(top, preview);
      b.append(content);
      chatRows.set(c.id,{key,node:b});
      desired.push(b);
    }
    if (!chats.length) desired.push(C.el('p', 'list-empty', __sferaText("\u0412 \u044D\u0442\u043E\u0439 \u043F\u0430\u043F\u043A\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043E\u043A")));
    for (const id of chatRows.keys()) if (!signatures.has(id)) chatRows.delete(id);
    for (const [index,node] of desired.entries()) if(list.children[index]!==node)list.insertBefore(node,list.children[index]||null);
    while(list.children.length>desired.length)list.lastElementChild.remove();
    list.scrollTop = scroll;
    if (focused && document.activeElement?.dataset.chat !== focused) chatRows.get(focused)?.node.focus({preventScroll:true});
  }
  function chatMenu(c,anchor){
    const choices=[[c.pinned?'Открепить чат':'Закрепить чат','pin',()=>C.chatPreference(c,'pinned',!c.pinned)],[c.muted?'Включить уведомления':'Отключить уведомления','bell',()=>C.chatPreference(c,'muted',!c.muted)],[c.archived?'Вернуть из архива':'В архив','archive',()=>C.chatPreference(c,'archived',!c.archived)]];
    if(ui.drafts[c.id])choices.push(['Удалить черновик','trash',async()=>{const original=ui.drafts[c.id];saveDraft(c.id,'');if(state.active===c.id&&!state.edit)$('#message-input').value='';await flushDraft();C.undo('Черновик удалён',async()=>{if(ui.drafts[c.id])throw Error(__sferaText('Уже создан новый черновик. Он сохранён.'));saveDraft(c.id,original);if(state.active===c.id&&!state.edit){$('#message-input').value=original;$('#message-input').dispatchEvent(new Event('input',{bubbles:true}));}await flushDraft();});}]);
    sferaUX.menu(anchor,choices.map(([label,glyph,run])=>[__sferaText(label),glyph,run]));
  }
  async function switchAccount(id) {
    if (accountSwitching || (id !== null && id === state.user?.id)) return;
    if (window.sferaNetwork?.enabled && window.sferaNetwork.mode !== 'centralized') {
      throw Error(__sferaText('Для смены аккаунта сначала выберите режим Centralized.'));
    }
    accountSwitching = true;
    try {
      if (state.user) {
        clearTimeout(draftTimer);
        await localStore.put(key('drafts'), ui.drafts);
      }
      await window.sfera.credentials('select', id);
      state.authEpoch++;
      clearTimeout(reconnectTimer);
      clearInterval(backgroundTimer);
      endCall();
      state.ws?.close();
      state.ws = null;
      state.user = null;
      state.token = null;
      if (drawer.open) drawer.close();
      if ($('#modal').open) $('#modal').close();
      window.sferaStartup.restoring();
      location.reload();
    } catch (error) {
      accountSwitching = false;
      throw error;
    }
  }
  async function openMenu() {
    drawer.replaceChildren();
    const user = state.user;
    const head = C.el('header', 'drawer-profile');
    head.innerHTML = avatar(user.name, null, false, user.avatar);
    const copy = C.el('div');
    copy.append(C.el('strong', null, user.name), C.el('small', null, '@' + user.username));
    head.append(copy);
    drawer.append(head);
    const accounts = window.sfera?.credentials ? await window.sfera.credentials('list') : [];
    const accountGroup = C.group(null, accounts.map(a => C.row({
      label: a.name,
      icon: 'user',
      value: a.selected ? '✓' : undefined,
      hint: a.username ? '@' + a.username : undefined,
      action: () => {
        drawer.close();
        return switchAccount(a.userId);
      }
    })));
    if (window.sfera?.credentials) accountGroup.append(C.row({
      label: __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442"),
      icon: 'plus',
      action: () => {
        drawer.close();
        return switchAccount(null);
      }
    }));
    drawer.append(accountGroup);
    const actions = [[__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443"), 'users', () => newChat('group')], [__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043A\u0430\u043D\u0430\u043B"), 'channel', () => newChat('channel')], [__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), 'user', contacts], [__sferaText("\u0417\u0432\u043E\u043D\u043A\u0438"), 'phone', () => ui.openSettings('calls')], [__sferaText("\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435"), 'bookmark', () => {
      const c = state.chats.find(c => c.kind === 'saved');
      if (c) return selectChat(c.id);
    }], [__sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438"), 'settings', () => ui.openSettings()]];
    drawer.append(C.group(null, actions.map(([label, ic, action]) => C.row({
      label,
      icon: ic,
      action: () => {
        drawer.close();
        return action();
      }
    }))));
    drawer.append(C.group(null, [C.toggle(__sferaText("\u041D\u043E\u0447\u043D\u043E\u0439 \u0440\u0435\u0436\u0438\u043C"), !document.body.classList.contains('light'), value => setLocal('theme', value ? 'dark' : 'light'))]));
    drawer.append(C.el('p', 'drawer-footer', __sferaText("\u0421\u0444\u0435\u0440\u0430 ") + (window.sfera?.platform === 'android' ? 'Android' : 'Desktop') + ' · ' + window.SferaBuild.version));
    drawer.showModal();
  }
  async function showAccounts() {
    if (!window.sfera?.credentials) return;
    const rows = await window.sfera.credentials('list');
    modal(__sferaText('Аккаунты'), '');
    const options = rows.map(a => C.row({
      label: a.name,
      hint: a.username ? '@' + a.username : undefined,
      icon: 'user',
      value: a.selected ? __sferaText('Активен') : undefined,
      disabled: a.selected,
      action: a.selected ? undefined : () => switchAccount(a.userId)
    }));
    if (state.user) options.push(C.row({
      label: __sferaText('Добавить аккаунт'),
      icon: 'plus',
      action: () => switchAccount(null)
    }));
    $('#modal-body').append(options.length ? C.group(null, options) :
      C.el('p', 'modal-info', __sferaText('На этом устройстве пока нет сохранённых аккаунтов.')));
  }
  function playSound() {
    if (!ui.device.sounds || !ui.device.volume) return;
    const context = new AudioContext(),
      osc = context.createOscillator(),
      gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(ui.device.volume / 700, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .18);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + .2);
    osc.onended = () => context.close();
  }
  function notify(c, m) {
    if (c?.muted || !ui.account.notifications || ui.account[{
      direct: 'notifyDirect',
      group: 'notifyGroup',
      channel: 'notifyChannel'
    }[c?.kind]] === false) return;
    playSound();
    if (ui.device.vibration && window.sfera?.platform === 'android') navigator.vibrate?.(100);
    if (Notification.permission === 'granted') {
      const n = new Notification(c?.title || __sferaText("\u0421\u0444\u0435\u0440\u0430"), {
        body: ui.account.preview ? m.text || __sferaText("\u041D\u043E\u0432\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435") : __sferaText("\u041D\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"),
        icon: '/logo.svg'
      });
      n.onclick = () => {
        window.focus();
        selectChat(c.id);
      };
    }
  }
  function recordCall(name, incoming) {
    if (!state.user || !state.call) return;
    const row = {
      id: crypto.randomUUID(),
      chat: state.call.chat,
      name,
      incoming,
      video: !!state.call.video,
      created: Date.now(),
      status: incoming ? __sferaText("\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0439") : __sferaText("\u0418\u0441\u0445\u043E\u0434\u044F\u0449\u0438\u0439")
    };
    state.call.logId = row.id;
    ui.callHistory = [row, ...ui.callHistory].slice(0, 100);
    localStore.put(key('calls'), ui.callHistory).catch(() => {});
  }
  function finishCall(call) {
    if (!state.user || !call?.logId) return;
    const row = ui.callHistory.find(r => r.id === call.logId);
    if (row) {
      row.status = call.pc?.connectionState === 'connected' ? __sferaText("\u0417\u0430\u0432\u0435\u0440\u0448\u0451\u043D") : __sferaText("\u0411\u0435\u0437 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F");
      row.ended = Date.now();
      localStore.put(key('calls'), ui.callHistory).catch(() => {});
    }
  }
  function init() {
    applyDevice();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyDevice);
    drawer = $('#main-menu');
    drawer.onclick = e => {
      const r = drawer.getBoundingClientRect();
      if (e.target === drawer && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) drawer.close();
    };
    $('#main-menu-button').onclick = guard(openMenu);
    $('#settings-button').onclick = () => ui.openSettings();
    $('#my-avatar').onclick = () => ui.openSettings('account');
    $('#theme-button').onclick = () => setLocal('theme', document.body.classList.contains('light') ? 'dark' : 'light');
    const resize = $('#sidebar-resizer');
    resize.onpointerdown = e => {
      if (e.button !== 0) return;
      resizeStart = {
        x: e.clientX,
        width: $('#chat-sidebar').getBoundingClientRect().width
      };
      resize.setPointerCapture(e.pointerId);
    };
    resize.onpointermove = e => {
      if (resizeStart) setLocal('sidebar', Math.max(280, Math.min(400, resizeStart.width + e.clientX - resizeStart.x)));
    };
    resize.onpointerup = resize.onpointercancel = () => resizeStart = null;
    resize.onkeydown = e => {
      if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
        e.preventDefault();
        setLocal('sidebar', e.key === 'Home' ? 320 : Math.max(280, Math.min(400, ui.device.sidebar + (e.key === 'ArrowRight' ? 10 : -10))));
      }
    };
    for (const container of [$('#folder-list'), $('#folder-menu'), $('#chat-list')]) container.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const buttons = [...container.querySelectorAll('button:not(:disabled)')],
        index = buttons.indexOf(document.activeElement);
      if (index < 0) return;
      e.preventDefault();
      buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (index + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    });
    document.addEventListener('pointerdown', e => {
      if (!$('#folder-menu').contains(e.target)) $('#folder-menu').hidden = true;
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') $('#folder-menu').hidden = true;
    });
    $('#account-return').hidden = !window.sfera?.credentials;
    $('#account-return').onclick = guard(showAccounts);
    renderFolders();
  }
  return Object.assign(ui, {
    init,
    loadAccount,
    refreshAccount,
    setLocal,
    setPref,
    selectFolder,
    renderChats,
    renderFolders,
    saveDraft,
    flushDraft,
    chatMenu,
    resetAccount,
    switchAccount,
    showAccounts,
    deleteFolder,
    moveFolder,
    playSound,
    notify,
    recordCall,
    finishCall
  });
})();
