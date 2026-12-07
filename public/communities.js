// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const N = sferaNetwork,
    C = UIComponents,
    baseApi = api,
    baseNew = newChat,
    baseProfile = profile,
    baseHeader = renderHeader,
    baseQueue = queueMessage;
  const rpc = value => N.rpc('community', value),
    enabled = () => N.enabled && (!!N.accountBinding || state.user?.local);
  let refreshing = null,
    refreshAgain = false,
    starting = false;
  const previousStart = start;
  start = async function (...args) {
    starting = true;
    try {
      return await previousStart(...args);
    } finally {
      starting = false;
      void refresh().catch(() => {});
    }
  };
  async function list() {
    if (!enabled() || !state.user) return [];
    return rpc({
      op: 'list'
    });
  }
  api = async function (route, options = {}) {
    await N.ready;
    const cid = route.match(/^\/chats\/([A-Za-z0-9_-]+)(?:\/|\?|$)/)?.[1],
      community = state.chats.find(c => c.id === cid && c.community);
    if (community) {
      if (options.method && options.method !== 'GET') throw Error('Это действие пока доступно только в серверных чатах');
      if (/\/messages(?:\?|$)/.test(route)) {
        if (/q=[^&]+|scheduled=1/.test(route)) throw Error('Поиск и отложенные публикации сообщества пока не поддерживаются');
        return {
          messages: await N.rpc('history', cid),
          receipts: [],
          hasMore: false
        };
      }
    }
    const result = await baseApi(route, options);
    if (route === '/chats' && enabled()) {
      const communities = await list();
      return result.filter(c => !c.community).concat(communities);
    }
    return result;
  };
  renderHeader = function () {
    baseHeader();
    const c = current();
    if (!c?.community) return;
    $('#chat-subtitle').textContent = (c.kind === 'channel' ? __sferaText("P2P-\u043A\u0430\u043D\u0430\u043B") : __sferaText("P2P-\u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E")) + ' · ' + c.members.filter(m => m.status === 'active').length + __sferaText(" \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \xB7 ") + ({
      invited: __sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"),
      left: __sferaText("\u0412\u044B \u0432\u044B\u0448\u043B\u0438"),
      removed: __sferaText("\u0412\u044B \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B"),
      blocked: __sferaText("\u0423\u0447\u0430\u0441\u0442\u0438\u0435 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043E")
    }[c.membership] || __sferaText("\u0421\u043E\u0441\u0442\u0430\u0432 v") + c.version);
    $('#composer').hidden = !c.canPost || N.mode === 'centralized';
    $('#composer-status').textContent = N.mode === 'centralized' ? __sferaText("\u0414\u043B\u044F \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 Automatic \u0438\u043B\u0438 Decentralized") : c.canPost ? __sferaText("Olm \xB7 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u043A\u0430\u0436\u0434\u044B\u0439 \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044C") : __sferaText("\u041F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044F \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043F\u043E \u0432\u0430\u0448\u0435\u0439 \u0440\u043E\u043B\u0438");
    $('#composer-more').disabled = true;
  };
  const normalHeader = renderHeader;
  renderHeader = function () {
    const c = current();
    if (!c?.community) $('#composer-more').disabled = false;
    normalHeader();
  };
  queueMessage = async function (extra = {}) {
    const c = current();
    if (c?.community) {
      if (!c.canPost || N.mode === 'centralized') throw Error('Публикация недоступна по вашей роли или режиму');
      if (state.edit || state.reply || extra.poll || extra.scheduled) throw Error('В первом варианте сообщества доступны текст и файлы без ответа, опроса и расписания');
      if ($('#message-input').value.length > 12000) throw Error('Сообщение сообщества: максимум 12 000 символов');
    }
    return baseQueue(extra);
  };
  newChat = function (kind = 'direct') {
    if (!N.peerMode() || kind === 'direct') {
      baseNew(kind);
      return;
    }
    modal(__sferaText("\u041D\u043E\u0432\u043E\u0435 P2P-\u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E"), '');
    const body = $('#modal-body'),
      types = C.el('div', 'segmented');
    for (const [value, label] of [['direct', __sferaText("\u041B\u0438\u0447\u043D\u044B\u0439")], ['group', __sferaText("\u0413\u0440\u0443\u043F\u043F\u0430")], ['channel', __sferaText("\u041A\u0430\u043D\u0430\u043B")]]) {
      const b = C.button(label, () => newChat(value), value === kind ? 'selected' : '');
      b.textContent = label;
      types.append(b);
    }
    const title = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435"), '', 100),
      description = C.field(__sferaText("\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435"), '', 500, true),
      create = C.button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E"), async () => {
        const g = await rpc({
          op: 'create',
          kind,
          title: title.input.value,
          description: description.input.value
        });
        $('#modal').close();
        await refreshChats();
        if (g.pending) {
          toast(__sferaText("\u0421\u043E\u0437\u0434\u0430\u043D\u0438\u0435 \u043E\u0436\u0438\u0434\u0430\u0435\u0442 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u043D\u0430 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"));
          return;
        }
        await selectChat(g.id);
        profile();
      }, 'primary');
    create.id = 'community-create';
    create.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C");
    create.disabled = true;
    title.input.id = 'community-title';
    description.input.id = 'community-description';
    title.input.oninput = () => create.disabled = !title.input.value.trim();
    body.append(types, title.wrapper, description.wrapper, C.el('p', 'ui-group-hint', __sferaText("\u041F\u0435\u0440\u0432\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442 \u0434\u043E 16 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0438\u043B\u0438 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0451\u043D\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432. \u041F\u043E\u0441\u043B\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432. \u041B\u0438\u0447\u043D\u043E\u0435 \u0434\u043E\u0432\u0435\u0440\u0438\u0435 \u043C\u0435\u0436\u0434\u0443 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C\u0438 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F.")), create);
    if (N.mode === 'automatic') {
      const server = C.button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u044B\u0439 \u0447\u0430\u0442"), () => baseNew(kind), 'secondary');
      server.textContent = __sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u044B\u0439 \u0447\u0430\u0442");
      body.append(server);
    }
    title.input.focus();
  };
  const displayName = (id, fallback) => id === state.user?.id ? state.user.name : state.chats.find(c => !c.community && c.peer?.id === id)?.peer?.name || fallback;
  const labels = {
    owner: __sferaText("\u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446"),
    admin: __sferaText("\u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440"),
    member: __sferaText("\u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A"),
    active: __sferaText("\u0432 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0435"),
    invited: __sferaText("\u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0451\u043D"),
    left: __sferaText("\u0432\u044B\u0448\u0435\u043B"),
    removed: __sferaText("\u0438\u0441\u043A\u043B\u044E\u0447\u0451\u043D"),
    blocked: __sferaText("\u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D")
  };
  async function act(v) {
    const result = await rpc(v);
    if (result.pending) toast(__sferaText("\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u0434\u0440\u0443\u0433\u043E\u043C\u0443 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0443 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"));
    await refresh();
    profile();
  }
  profile = function () {
    const c = current();
    if (!c?.community) {
      baseProfile();
      return;
    }
    modal(__sferaText("\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430"), '');
    const body = $('#modal-body');
    body.append(C.el('h3', null, c.title), C.el('p', 'ui-group-hint', c.description), C.el('p', 'ui-group-hint', __sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u044B\u0439 \u0441\u043E\u0441\u0442\u0430\u0432 v") + c.version + ' · ' + (c.kind === 'channel' ? __sferaText("\u041F\u0443\u0431\u043B\u0438\u043A\u0443\u044E\u0442 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446 \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u044B") : __sferaText("\u041F\u0438\u0448\u0443\u0442 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438"))));
    if (c.membership === 'invited') {
      const accept = C.button(__sferaText("\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), () => act({
        op: 'accept',
        id: c.id
      }), 'primary');
      accept.id = 'community-accept';
      accept.textContent = __sferaText("\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435");
      body.append(accept);
    }
    for (const m of c.roster) {
      const row = C.el('div', 'user-result community-member'),
        copy = C.el('span', 'details');
      copy.append(C.el('strong', null, displayName(m.id, m.name)), C.el('small', null, (labels[m.role] || m.role) + ' · ' + labels[m.status]));
      row.append(copy);
      if (c.owner === state.user.id && m.id !== c.owner) {
        const actions = C.el('div', 'ui-actions');
        if (m.status === 'active') {
          const role = C.button(m.role === 'admin' ? __sferaText("\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430") : __sferaText("\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C"), () => act({
            op: 'role',
            id: c.id,
            user: m.id,
            role: m.role === 'admin' ? 'member' : 'admin'
          }), 'secondary');
          role.textContent = m.role === 'admin' ? __sferaText("\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u0430\u0434\u043C\u0438\u043D\u0430") : __sferaText("\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0430\u0434\u043C\u0438\u043D\u043E\u043C");
          role.dataset.communityRole = m.id;
          actions.append(role);
          for (const [op, text] of [['remove', __sferaText("\u0418\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u044C")], ['block', __sferaText("\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C")]]) {
            const b = C.button(text, async () => {
              if (await C.confirmAction(text + __sferaText(" \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430?"), m.name + __sferaText(" \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u043D\u0435\u0442 \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u044C \u043D\u043E\u0432\u044B\u0435 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u043F\u043E\u0441\u043B\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0441\u043E\u0441\u0442\u0430\u0432\u0430. \u0423\u0436\u0435 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u0443 \u043D\u0435\u0433\u043E."), text)) await act({
                op,
                id: c.id,
                user: m.id
              });
            }, 'secondary');
            b.textContent = text;
            b.dataset.communityAction = op;
            b.dataset.user = m.id;
            actions.append(b);
          }
        }
        if (['left', 'removed', 'blocked'].includes(m.status)) {
          const b = C.button(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430"), () => act({
            op: 'invite',
            id: c.id,
            user: m.id
          }), 'secondary');
          b.textContent = __sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430");
          b.dataset.communityInvite = m.id;
          actions.append(b);
        }
        row.append(actions);
      }
      body.append(row);
    }
    if (c.owner === state.user.id) {
      const invite = C.button(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430"), async () => {
        const s = await N.rpc('status'),
          available = s.peers.filter(p => p.verified && !p.blocked && !c.roster.some(m => m.id === p.user && ['active', 'invited'].includes(m.status)));
        modal(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430"), '');
        const b = $('#modal-body');
        if (!available.length) b.append(C.el('p', 'ui-group-hint', __sferaText("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u0438 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0435 \u043B\u0438\u0447\u043D\u0443\u044E Olm-\u0441\u0435\u0441\u0441\u0438\u044E \u043E\u0431\u043C\u0435\u043D\u043E\u043C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F\u043C\u0438.")));
        for (const p of available) {
          const row = C.button(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C ") + p.name, () => act({
            op: 'invite',
            id: c.id,
            user: p.user
          }), 'user-result');
          row.textContent = p.name || p.user;
          row.dataset.communityInvite = p.user;
          b.append(row);
        }
      }, 'secondary');
      invite.id = 'community-invite';
      invite.textContent = __sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430");
      body.append(invite);
      const edit = C.button(__sferaText("\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435"), () => {
        modal(__sferaText("\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430"), '');
        const title = C.field(__sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435"), c.title, 100),
          description = C.field(__sferaText("\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435"), c.description, 500, true),
          save = C.button(__sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C"), () => act({
            op: 'edit',
            id: c.id,
            title: title.input.value,
            description: description.input.value
          }), 'primary');
        save.textContent = __sferaText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C");
        $('#modal-body').append(title.wrapper, description.wrapper, save);
      }, 'secondary');
      edit.textContent = __sferaText("\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435");
      body.append(edit);
    } else {
      if (c.membership === 'active') {
        const leave = C.button(__sferaText("\u041F\u043E\u043A\u0438\u043D\u0443\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E"), async () => {
          if (await C.confirmAction(__sferaText("\u041F\u043E\u043A\u0438\u043D\u0443\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E?"), __sferaText("\u0417\u0430\u043F\u0440\u043E\u0441 \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0443; \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0441\u0440\u0430\u0437\u0443 \u043F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u044F\u0442\u0441\u044F."), __sferaText("\u041F\u043E\u043A\u0438\u043D\u0443\u0442\u044C"))) await act({
            op: 'leave',
            id: c.id
          });
        }, 'danger-button');
        leave.id = 'community-leave';
        leave.textContent = __sferaText("\u041F\u043E\u043A\u0438\u043D\u0443\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E");
        body.append(leave);
      }
      const sync = C.button(__sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u044B\u0439 \u0441\u043E\u0441\u0442\u0430\u0432"), () => act({
        op: 'sync',
        id: c.id
      }), 'secondary');
      sync.textContent = __sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432");
      body.append(sync);
    }
    if (c.membership === 'active') {
      const call = C.button(__sferaText("\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0437\u0432\u043E\u043D\u043E\u043A"), () => sferaCommunityCalls.choose(), 'secondary');
      call.id = 'community-call';
      call.textContent = __sferaText("\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0437\u0432\u043E\u043D\u043E\u043A \xB7 \u0434\u043E 4 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432");
      body.append(call);
    }
    body.append(C.el('p', 'ui-group-hint', __sferaText("\u041F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0438 \u0441\u0432\u044F\u0437\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C, \u0434\u0430\u0436\u0435 \u043A\u043E\u0433\u0434\u0430 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446 \u043D\u0435 \u0432 \u0441\u0435\u0442\u0438. \u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F \u0438 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446. \u041D\u0430\u0447\u0430\u0442\u044B\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0445 \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u0435\u0439.")));
  };
  $('#chat-profile').onclick = $('#chat-more').onclick = profile;
  const oldMenu = messageMenu;
  messageMenu = function (event, mid) {
    if (!current()?.community) return oldMenu(event, mid);
    const m = state.messages.find(x => x.id === mid);
    if (!m) return;
    const menu = $('#message-menu');
    menu.replaceChildren();
    const copy = C.button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442"), async () => {
      await navigator.clipboard.writeText(m.text);
      menu.hidden = true;
    }, '');
    copy.textContent = __sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442");
    menu.append(copy);
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(event.clientX, innerWidth - 230)) + 'px';
    menu.style.top = Math.max(8, Math.min(event.clientY, innerHeight - 100)) + 'px';
  };
  function refresh() {
    if (starting) return Promise.resolve();
    if (refreshing) {
      refreshAgain = true;
      return refreshing;
    }
    if (!state.user || !enabled()) return Promise.resolve();
    refreshing = (async () => {
      do {
        refreshAgain = false;
        const uid = state.user.id,
          communities = await list();
        if (state.user?.id !== uid) return;
        const old = JSON.stringify(state.chats.filter(c => c.community));
        state.chats = state.chats.filter(c => !c.community).concat(communities);
        if (old !== JSON.stringify(communities)) {
          renderChats();
          if (current()?.community) renderHeader();
          void localStore.put(uid + ':chats', state.chats).catch(e => console.warn('Sfera community cache:', e.code || e.name));
        }
      } while (refreshAgain && state.user && enabled());
    })().finally(() => refreshing = null);
    return refreshing;
  }
  window.addEventListener('sfera-network-change', () => refresh().catch(() => {}));
  window.sferaNetworkEvents?.subscribe(() => refresh().catch(() => {}));
  setInterval(() => refresh().catch(() => {}), 3000);
  window.sferaCommunities = {
    refresh,
    list
  };
})();
