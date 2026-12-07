// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const C = UIComponents,
    panel = C.el('dialog', 'profile-panel');
  panel.id = 'user-profile-panel';
  const screen = C.el('div', 'profile-screen');
  panel.append(screen);
  document.body.append(panel);
  let generation = 0,
    selected = null,
    opener,
    closing = null,
    pending = false,
    request = null;
  function closePanel() {
    if (closing) return closing;
    if (!panel.open) return Promise.resolve(true);
    generation++;
    pending = false;
    request?.abort();
    request = null;
    const task = sferaMotion.leave(panel).then(done => {
      if (done && closing === task) {
        panel.close();
        $('#app').classList.remove('profile-docked');
        sferaMotion.restoreFocus(opener);
      }
      return done;
    }).finally(() => {
      if (closing === task) closing = null;
    });
    closing = task;
    return task;
  }
  const button = (text, fn) => {
    const b = C.button(text, guard(fn), 'secondary');
    b.textContent = text;
    return b;
  };
  panel.addEventListener('click', e => {
    if (e.target === panel && e.clientX < panel.getBoundingClientRect().left) closePanel();
  });
  panel.addEventListener('cancel', e => {
    e.preventDefault();
    void closePanel();
  });
  async function direct(uid) {
    const c = await post('/chats', {
      kind: 'direct',
      members: [uid]
    });
    await refreshChats();
    return c.id;
  }
  async function jump(m) {
    closePanel();
    $('#modal').close();
    await selectChat(m.chat_id);
    let found = state.messages.some(x => x.id === m.id);
    while (!found && state.hasMore) {
      await loadMessages(false, true);
      found = state.messages.some(x => x.id === m.id);
    }
    const row = document.querySelector('[data-message="' + m.id + '"]');
    if (row) {
      row.scrollIntoView({
        block: 'center'
      });
      row.classList.add('profile-highlight');
      setTimeout(() => row.classList.remove('profile-highlight'), 2000);
    } else toast(__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0438\u043B\u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E"));
  }
  async function open(uid) {
    if (panel.open && selected === uid && pending && !closing) return;
    const wasOpen = panel.open,
      top = wasOpen && selected === uid ? panel.scrollTop : 0,
      ticket = ++generation;
    if (!wasOpen) opener = document.activeElement;
    sferaMotion.cancel(panel);
    closing = null;
    selected = uid;
    pending = true;
    const header = () => {
      const head = C.el('div', 'media-actions profile-header'),
        back = button(__sferaText("\u041D\u0430\u0437\u0430\u0434"), () => closePanel());
      back.innerHTML = icon('back');
      head.append(back, C.el('strong', null, __sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C")));
      return head;
    };
    screen.replaceChildren(header(), C.loading(__sferaText('Загрузка профиля…')));
    panel.setAttribute('aria-busy', 'true');
    if (!wasOpen) {
      if (innerWidth >= 1200) {
        $('#app').append(panel);
        $('#app').classList.add('profile-docked');
        panel.show();
      } else {
        document.body.append(panel);
        $('#app').classList.remove('profile-docked');
        panel.showModal();
      }
      void sferaMotion.enter(panel);
    }
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    let u;
    try {
      u = await api('/users/' + uid, {
        signal: controller.signal
      });
    } catch (e) {
      if (ticket === generation) {
        pending = false;
        panel.removeAttribute('aria-busy');
        screen.replaceChildren(header(), C.el('p', 'profile-loading', __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C")), button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), () => open(uid)));
      }
      return;
    } finally {
      clearTimeout(timeout);
      if (request === controller) request = null;
    }
    if (ticket !== generation) return;
    pending = false;
    panel.removeAttribute('aria-busy');
    screen.replaceChildren(header());
    const pic = C.el('button', 'profile-avatar-button');
    pic.innerHTML = avatar(u.name, null, u.online, u.avatar);
    pic.title = __sferaText("\u0423\u0432\u0435\u043B\u0438\u0447\u0438\u0442\u044C \u0430\u0432\u0430\u0442\u0430\u0440");
    pic.disabled = !u.avatar;
    pic.onclick = guard(() => sferaViewer.open([u.avatarOriginal ? {
      ...u.avatarOriginal,
      thumb: u.avatar
    } : {
      id: 'avatar-' + u.id,
      name: u.name + '.jpg',
      mime: 'image/jpeg',
      src: u.avatar,
      thumb: u.avatar
    }], u.avatarOriginal?.id || 'avatar-' + u.id, {
      profile: true,
      title: u.name,
      local: !u.avatarOriginal,
      opener: pic
    }));
    screen.append(pic, C.el('h2', null, u.name), ...(u.username ? [button('@' + u.username, async () => {
      await navigator.clipboard.writeText('@' + u.username);
      toast(__sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D"));
    })] : [C.el('p', 'ui-group-hint', __sferaText("\u041D\u0438\u043A\u043D\u0435\u0439\u043C \u043D\u0435 \u0437\u0430\u0434\u0430\u043D"))]), C.el('p', 'ui-group-hint', u.presenceVisible === false ? __sferaText("\u0421\u0442\u0430\u0442\u0443\u0441 \u0441\u043A\u0440\u044B\u0442") : u.online ? __sferaText("\u0412 \u0441\u0435\u0442\u0438") : __sferaText("\u041D\u0435 \u0432 \u0441\u0435\u0442\u0438")), C.el('p', null, u.bio || __sferaText("\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u043E")));
    const actions = C.el('div', 'media-actions');
    if (u.self) actions.append(button(__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C"), () => {
      closePanel();
      sferaUI.openSettings('account');
    }));else for (const [label, video] of [[__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435"), null], [__sferaText("\u0417\u0432\u043E\u043D\u043E\u043A"), false], [__sferaText("\u0412\u0438\u0434\u0435\u043E"), true]]) actions.append(button(label, async () => {
      const id = await direct(uid);
      closePanel();
      $('#modal').close();
      window.sferaContacts?.dialog.close();
      await selectChat(id);
      if (video !== null) await beginCall(video);
    }));
    for (const b of actions.children) b.prepend(C.glyph({
      [__sferaText("\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435")]: 'chat',
      [__sferaText("\u0417\u0432\u043E\u043D\u043E\u043A")]: 'phone',
      [__sferaText("\u0412\u0438\u0434\u0435\u043E")]: 'video',
      [__sferaText("\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C")]: 'compose'
    }[b.textContent]));
    screen.append(C.quickActions(actions));
    if (!u.self) {
      const more = C.el('details');
      more.append(C.el('summary', null, __sferaText("\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E")));
      more.append(button(u.contact ? __sferaText("\u0412 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430\u0445") : __sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), async () => {
        await post('/contacts', {
          id: uid
        });
        await open(uid);
      }));
      more.append(button(u.blocked ? __sferaText("\u0420\u0430\u0437\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C") : __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C"), async () => {
        await post('/block', {
          id: uid,
          blocked: !u.blocked
        });
        await open(uid);
      }));
      more.append(button(__sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"), async () => {
        const id = await direct(uid),
          c = state.chats.find(c => c.id === id);
        await api('/chats/' + id, {
          method: 'PATCH',
          body: {
            muted: !c.muted
          }
        });
        await refreshChats();
        toast(c.muted ? __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u044B") : __sferaText("\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u044B"));
      }));
      more.append(button(__sferaText("\u041B\u0438\u0447\u043D\u0430\u044F \u0437\u0430\u043C\u0435\u0442\u043A\u0430"), async () => {
        const saved = await api('/users/' + uid + '/note');
        modal(__sferaText("\u041B\u0438\u0447\u043D\u0430\u044F \u0437\u0430\u043C\u0435\u0442\u043A\u0430"), '');
        const field = C.field(__sferaText("\u0412\u0438\u0434\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u0430\u043C"), saved.note, 1000, true);
        $('#modal-body').append(field.wrapper, button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C"), async () => {
          await api('/users/' + uid + '/note', {
            method: 'PUT',
            body: {
              note: field.input.value
            }
          });
          $('#modal').close();
        }));
      }));
      more.append(button(__sferaText("\u041F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C\u0441\u044F"), () => {
        modal(__sferaText("\u0416\u0430\u043B\u043E\u0431\u0430"), __sferaText("<label>\u041F\u0440\u0438\u0447\u0438\u043D\u0430<textarea id=\"report-reason\" maxlength=\"1000\"></textarea></label><button id=\"report-send\" class=\"primary\">\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0436\u0430\u043B\u043E\u0431\u0443</button>"));
        $('#report-send').onclick = guard(async () => {
          await post('/users/' + uid + '/report', {
            reason: $('#report-reason').value
          });
          $('#modal').close();
          toast(__sferaText("\u0416\u0430\u043B\u043E\u0431\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 \u0434\u043B\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430"));
        });
      }));
      screen.append(more);
    }
    screen.append(C.el('h3', null, __sferaText("\u041E\u0431\u0449\u0438\u0435 \u0433\u0440\u0443\u043F\u043F\u044B")));
    if (!u.groups.length) screen.append(C.el('p', 'ui-group-hint', __sferaText("\u041E\u0431\u0449\u0438\u0445 \u0433\u0440\u0443\u043F\u043F \u043D\u0435\u0442")));
    for (const g of u.groups) screen.append(button(g.title, () => {
      closePanel();
      return selectChat(g.id);
    }));
    const tabs = C.el('div', 'profile-tabs'),
      materials = C.el('div');
    screen.append(C.el('h3', null, __sferaText("\u041E\u0431\u0449\u0438\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B")), tabs, materials);
    let category = 'media',
      cursor = null,
      loading = false,
      revision = 0;
    async function load(append = false) {
      const rev = append ? revision : ++revision;
      if (loading && append) return;
      loading = true;
      if (!append) {
        materials.className = category === 'media' ? 'profile-materials-grid' : '';
        cursor = null;
        materials.replaceChildren(C.el('p', 'ui-group-hint', __sferaText("\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026")));
      }
      try {
        const result = await api('/users/' + uid + '/materials?category=' + category + (append && cursor ? '&before=' + cursor : ''));
        if (ticket !== generation || rev !== revision) return;
        if (!append) materials.replaceChildren();
        materials.querySelector('[data-more]')?.remove();
        cursor = result.next;
        for (const t of tabs.children) {
          const n = result.counts?.[t.dataset.category];
          t.hidden = !['media', 'files', 'links'].includes(t.dataset.category) && !n;
          if (n !== undefined) t.textContent = t.dataset.label + ' ' + n;
        }
        const tab = [...tabs.children].find(b => b.dataset.category === category);
        if (tab) tab.textContent = tab.dataset.label + ' ' + result.count;
        for (const m of result.messages) {
          const row = button(m.text || m.attachment?.name || __sferaText("\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435"), () => category === 'media' && window.sferaViewer ? sferaViewer.open(result.messages.map(x => x.attachment), m.attachment.id) : jump(m));
          row.className = 'profile-material';
          row.append(C.el('small', null, new Date(m.created).toLocaleString(__sferaLocaleTag())));
          if (category === 'media' && m.attachment) {
            const preview = C.el(m.attachment.mime.startsWith('video/') ? 'video' : 'img');
            preview.setAttribute('aria-hidden', 'true');
            if (preview.tagName === 'VIDEO') {
              preview.muted = true;
              preview.preload = 'metadata';
            } else preview.alt = '';
            row.prepend(preview);
            loadBlob(m.attachment.id).then(url => {
              if (row.isConnected) preview.src = url;
            }).catch(() => {
              preview.remove();
            });
          }
          materials.append(row);
        }
        if (!materials.children.length) materials.append(C.el('p', 'ui-group-hint', category === 'media' ? __sferaText("\u0417\u0434\u0435\u0441\u044C \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u043E\u0431\u0449\u0438\u0435 \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438 \u0438 \u0432\u0438\u0434\u0435\u043E") : __sferaText("\u041E\u0431\u0449\u0438\u0445 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432 \u043D\u0435\u0442")));
        if (cursor) {
          const more = button(__sferaText("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0435\u0449\u0451"), () => load(true));
          more.dataset.more = '1';
          materials.append(more);
        }
      } finally {
        if (rev === revision) loading = false;
      }
    }
    for (const [id, label] of [['media', __sferaText("\u041C\u0435\u0434\u0438\u0430")], ['files', __sferaText("\u0424\u0430\u0439\u043B\u044B")], ['links', __sferaText("\u0421\u0441\u044B\u043B\u043A\u0438")], ['music', __sferaText("\u041C\u0443\u0437\u044B\u043A\u0430")], ['voice', __sferaText("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u044B\u0435")]]) {
      const b = button(label, () => {
        category = id;
        for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === b));
        return load();
      });
      b.dataset.category = id;
      b.dataset.label = label;
      b.setAttribute('aria-pressed', String(id === category));
      tabs.append(b);
    }
    panel.scrollTop = top;
    void load().catch(() => {
      if (ticket === generation) materials.replaceChildren(C.el('p', 'ui-group-hint', __sferaText("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B")), button(__sferaText("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"), () => load()));
    });
  }
  const baseProfile = profile;
  profile = function () {
    const c = current();
    if (c?.peer) return guard(() => open(c.peer.id))();
    baseProfile();
    if (c?.members) for (const [i, row] of [...$('#modal-body').querySelectorAll('.user-result')].entries()) {
      const u = c.members[i];
      if (!u) continue;
      const details = row.querySelector('.details');
      if (details) {
        details.tabIndex = 0;
        details.setAttribute('role', 'button');
        details.onclick = guard(() => open(u.id));
        details.onkeydown = e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            details.click();
          }
        };
      }
      const avatar = row.querySelector('.avatar');
      if (avatar) avatar.onclick = guard(() => open(u.id));
    }
  };
  $('#chat-profile').onclick = profile;
  document.addEventListener('click', e => {
    const contact = e.target.closest('[data-open-contact]');
    if (contact) {
      e.preventDefault();
      e.stopImmediatePropagation();
      guard(() => open(contact.dataset.openContact))();
      return;
    }
    const author = e.target.closest('.message-author,.message-row > .avatar');
    if (author && current()?.kind === 'group') {
      const m = state.messages.find(m => m.id === author.closest('[data-message]')?.dataset.message);
      if (m) guard(() => open(m.sender))();
    }
  }, true);
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.message-author')) {
      e.preventDefault();
      e.target.click();
    }
  });
  window.addEventListener('resize', () => {
    if (!panel.open) return;
    const top = panel.scrollTop,
      dock = innerWidth >= 1200;
    if (dock !== $('#app').classList.contains('profile-docked')) {
      panel.close();
      if (dock) {
        $('#app').append(panel);
        $('#app').classList.add('profile-docked');
        panel.show();
      } else {
        document.body.append(panel);
        $('#app').classList.remove('profile-docked');
        panel.showModal();
      }
      panel.scrollTop = top;
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel.open && $('#app').classList.contains('profile-docked')) closePanel();
  });
  window.sferaProfiles = {
    open,
    jump,
    close: closePanel
  };
})();
