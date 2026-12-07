// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const ui = sferaUI,
    C = UIComponents;
  let owner = null,
    rows = {},
    sending = {},
    timer,
    working = false,
    loading;
  const banner = C.el('div', 'draft-sync-banner');
  banner.hidden = true;
  $('.composer-wrap').prepend(banner);
  async function persist() {
    if (owner) await localStore.put(owner + ':synced-drafts', rows);
  }
  function text(cid, value) {
    if (value) ui.drafts[cid] = value;else delete ui.drafts[cid];
    if (cid === state.active && !state.edit) {
      const input = $('#message-input');
      if (input.value !== value) {
        const start = input.selectionStart;
        input.value = value;
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 140) + 'px';
        input.setSelectionRange(Math.min(start, value.length), Math.min(start, value.length));
        const has = !!value.trim() || !!state.attachment;
        $('#send-button').hidden = !has;
        $('#record-button').hidden = has;
      }
    }
  }
  function status() {
    const row = rows[state.active];
    banner.hidden = !row?.conflict;
    banner.replaceChildren();
    if (!row?.conflict) return;
    banner.append(C.el('span', null, __sferaText("\u041D\u0430 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0435\u0441\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0439 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A. \u0412\u0430\u0448 \u0442\u0435\u043A\u0441\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D.")));
    for (const [label, keep] of [[__sferaText("\u041E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043C\u043E\u0439"), true], [__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0439"), false]]) {
      const b = C.button(label, async () => {
        const current = rows[state.active];
        if (!current?.conflict) return;
        const remote = current.conflict;
        delete current.conflict;
        current.revision = remote.revision;
        if (!keep) {
          current.text = remote.text;
          current.pending = false;
          text(state.active, remote.text);
        }
        await persist();
        status();
        await sync();
      }, 'draft-choice');
      b.textContent = label;
      banner.append(b);
    }
  }
  function merge(remote) {
    const local = rows[remote.chat_id];
    if (local?.pending && sending[remote.chat_id]?.text === remote.text && sending[remote.chat_id]?.revision + 1 === remote.revision) {
      local.revision = remote.revision;
      if (local.text === remote.text) local.pending = false;
      return;
    }
    if (local?.pending) {
      if (local.text === remote.text) {
        rows[remote.chat_id] = {
          ...remote,
          pending: false
        };
      } else if (remote.revision !== local.revision) local.conflict = remote;
    } else if (!local || remote.revision >= local.revision) {
      rows[remote.chat_id] = {
        ...remote,
        pending: false
      };
      text(remote.chat_id, remote.text);
    }
  }
  async function load() {
    const uid = state.user?.id;
    if (!uid) return;
    if (owner === uid) return;
    owner = uid;
    rows = {};
    loading = (async () => {
      const saved = await localStore.get(uid + ':synced-drafts');
      if (owner !== uid) return;
      rows = saved || {};
      if (!saved) for (const [cid, value] of Object.entries(ui.drafts)) rows[cid] = {
        chat_id: cid,
        text: value,
        revision: 0,
        pending: true
      };
      for (const row of Object.values(rows)) text(row.chat_id, row.text);
    })();
    await loading;
    loading = null;
    await sync();
  }
  async function sync() {
    if (loading) await loading;
    if (working || !owner || state.user?.id !== owner) return;
    working = true;
    const uid = owner;
    try {
      const list = await api('/drafts');
      if (owner !== uid || state.user?.id !== uid) return;
      for (const remote of list) merge(remote);
      for (const [cid, row] of Object.entries(rows)) {
        if (!row.pending || row.conflict) continue;
        const sent = {
          ...row
        };
        sending[cid] = sent;
        try {
          const remote = await api('/drafts/' + cid, {
            method: 'PUT',
            body: {
              text: sent.text,
              revision: sent.revision
            }
          });
          if (owner !== uid || state.user?.id !== uid) return;
          const current = rows[cid];
          if (current.text === sent.text) {
            rows[cid] = {
              ...remote,
              pending: false
            };
          } else {
            current.revision = remote.revision;
          }
        } catch (e) {
          if (owner !== uid || state.user?.id !== uid) return;
          if (e.status === 409) {
            const latest = await api('/drafts');
            if (owner !== uid) return;
            for (const remote of latest) merge(remote);
          } else if (e.status === 403) {
            delete rows[cid];
            delete ui.drafts[cid];
          } else throw e;
        } finally {
          delete sending[cid];
        }
      }
      await persist();
      await localStore.put(uid + ':drafts', ui.drafts);
      renderChats();
      status();
    } catch (e) {
      if (e.status !== 401) banner.dataset.offline = 'true';
    } finally {
      working = false;
    }
  }
  function changed(cid, value) {
    if (owner !== state.user?.id) return;
    if (rows[cid]?.text === value) return;
    const old = rows[cid] || {
      chat_id: cid,
      revision: 0
    };
    rows[cid] = {
      ...old,
      text: value,
      pending: true
    };
    void persist();
    clearTimeout(timer);
    timer = setTimeout(sync, 650);
    status();
  }
  window.sferaDrafts = {
    load,
    sync,
    changed,
    show: status,
    receive: async row => {
      const uid = owner;
      if (!uid || uid !== state.user?.id) return;
      merge(row);
      await persist();
      if (owner !== uid || state.user?.id !== uid) return;
      await localStore.put(uid + ':drafts', ui.drafts);
      if (owner !== uid) return;
      renderChats();
      status();
    },
    reset() {
      clearTimeout(timer);
      owner = null;
      rows = {};
      sending = {};
      banner.hidden = true;
    }
  };
  const select = selectChat;
  selectChat = async function (...args) {
    await select(...args);
    status();
  };
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void sync();else void persist();
  });
})();
