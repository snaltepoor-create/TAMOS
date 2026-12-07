// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

(() => {
  const N = window.sferaNetwork,
    C = UIComponents;
  let snapshot = null;
  const rpc = async v => {
      try {
        return await N.rpc('local', v);
      } catch (e) {
        const messages = {
          DISCOVERY_VERSION: __sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u0435 \u0421\u0444\u0435\u0440\u0443 \u043D\u0430 \u043E\u0431\u043E\u0438\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u0445: \u0432\u0435\u0440\u0441\u0438\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F."),
          DISCOVERY_CHANGED: __sferaText("\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0435\u0451 \u0437\u0430\u043D\u043E\u0432\u043E."),
          DISCOVERY_SIZE: __sferaText("\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u0430\u044F. \u041F\u043E\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u043D\u043E\u0432\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435."),
          VERIFICATION_REQUIRED: __sferaText("\u041D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u044C\u0442\u0435 \u0438 \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u0432\u0441\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u043C\u044B\u0435 \u043F\u043E\u043B\u043D\u044B\u0435 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043A\u0438."),
          DEVICE_AUTHORITY_REQUIRED: __sferaText("\u041D\u043E\u0432\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432\u044B\u043F\u0443\u0441\u043A\u0430\u0435\u0442 \u043F\u043E\u043B\u043D\u043E\u043C\u043E\u0447\u043D\u044B\u0439 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446. \u041E\u0431\u044B\u0447\u043D\u044B\u0439 leaf \u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0435\u0433\u043E signing key.")
        };
        if (messages[e.code]) e.message = messages[e.code];
        throw e;
      }
    },
    active = () => !!state.user?.local;
  const button = (text, fn, cls = 'secondary') => {
    const b = C.button(text, fn, cls);
    b.textContent = text;
    return b;
  };
  const hint = text => C.el('p', 'ui-group-hint', text);
  const field = (label, max = 80, multi = false) => C.field(label, '', max, multi);
  const ownCard = () => showCard(__sferaText("\u041C\u043E\u0451 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), () => rpc({
    op: 'card'
  }), __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0443. \u0414\u043B\u044F \u043D\u043E\u0432\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 \u043D\u0443\u0436\u043D\u044B \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D\u043D\u044B\u0435 \u043A\u043B\u0438\u0435\u043D\u0442\u044B. \u041D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043A\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430, \u0442\u0435\u043A\u0443\u0449\u0435\u0439 authority \u0438 \u044D\u0442\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430. \u0421\u0430\u043C\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043D\u0435 \u0434\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u043D\u0430\u043B\u0438\u0447\u0438\u0435 \u0441\u0430\u043C\u043E\u0433\u043E \u0441\u0432\u0435\u0436\u0435\u0433\u043E head \u0443 \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430."));
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E"));
    } catch {
      toast(__sferaText("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0432\u0440\u0443\u0447\u043D\u0443\u044E"));
    }
  }
  async function showCard(title, make, description) {
    const value = await make();
    modal(title, '');
    const text = field(__sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430"), 32768, true);
    text.input.value = JSON.stringify(value);
    text.input.readOnly = true;
    text.input.rows = 7;
    $('#modal-body').append(hint(description), text.wrapper, button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C"), () => copy(text.input.value)), button(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), () => $('#modal').close()));
    return value;
  }
  async function refresh() {
    const uid = state.user?.id,
      epoch = state.authEpoch,
      next = await rpc({
        op: 'state'
      });
    if (!next || !uid || state.user?.id !== uid || state.authEpoch !== epoch || next.user.id !== uid) return;
    snapshot = next;
    state.chats = snapshot.chats.filter(c => !c.community).concat(state.chats.filter(c => c.community));
    await localStore.put(uid + ':chats', state.chats);
    if (state.user?.id !== uid || state.authEpoch !== epoch) return;
    renderChats();
    if (state.active) {
      renderHeader();
      requestAnimationFrame(() => void window.sferaReadVisible?.().catch(() => {}));
    }
  }
  async function restore() {
    if (!window.sfera?.network || !N.available || N.stage < 9) return false;
    snapshot = await rpc({
      op: 'state'
    });
    if (!snapshot) return false;
    await N.refreshStatus();
    await startLocal();
    return true;
  }
  async function startLocal() {
    if (!snapshot) snapshot = await rpc({
      op: 'state'
    });
    if (!snapshot) throw Error('Локальный профиль не найден');
    state.user = snapshot.user;
    state.token = null;
    state.authEpoch++;
    state.chats = snapshot.chats;
    state.outbox = await localStore.list(state.user.id + ':outbox:');
    state.iceServers = [];
    state.syncCursor = 0;
    $('#auth').hidden = true;
    $('#app').hidden = false;
    $('#my-avatar').textContent = initials(state.user.name);
    await window.sferaUI?.loadAccount();
    renderChats();
    connect();
    await N.setup();
    await N.drain();
    $('#local-network-button').hidden = false;
  }
  async function create() {
    modal(__sferaText("\u041D\u0430\u0447\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E"), '');
    const name = field(__sferaText("\u041A\u0430\u043A \u043A \u0432\u0430\u043C \u043E\u0431\u0440\u0430\u0449\u0430\u0442\u044C\u0441\u044F"));
    name.input.id = 'local-profile-name';
    const submit = button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C"), async () => {
      snapshot = await rpc({
        op: 'create',
        name: name.input.value
      });
      await N.refreshStatus();
      $('#modal').close();
      await startLocal();
      await hub();
    }, 'primary');
    submit.id = 'local-create-profile';
    $('#modal-body').append(name.wrapper, hint(__sferaText("\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u0438 \u043A\u043B\u044E\u0447\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435. \u042D\u0442\u043E \u043D\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u043D\u044B\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442. \u0414\u043B\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u043F\u0440\u0435\u0436\u043D\u0435\u0433\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0443\u044E \u043B\u0430\u0431\u043E\u0440\u0430\u0442\u043E\u0440\u043D\u0443\u044E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443.")), submit);
    name.input.focus();
  }
  async function nodes() {
    modal(__sferaText("\u0420\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 \u0443\u0437\u043B\u044B"), '');
    const file = C.el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.setAttribute('aria-label', __sferaText("\u0424\u0430\u0439\u043B \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043A \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0445 \u0443\u0437\u043B\u043E\u0432"));
    const status = hint(__sferaText("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u044B\u0434\u0430\u043D\u043D\u044B\u0439 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C \u0444\u0430\u0439\u043B \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043A. \u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u044B \u0438 \u0430\u0434\u0440\u0435\u0441\u0430 \u0431\u0443\u0434\u0443\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u044B; \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0435 \u043A\u043B\u044E\u0447\u0438 \u0441\u044E\u0434\u0430 \u043D\u0435 \u043D\u0443\u0436\u043D\u044B."));
    file.onchange = guard(async () => {
      const f = file.files[0];
      if (!f || f.size > 32768) throw Error('Нужен файл настроек до 32 КБ');
      const config = JSON.parse(await f.text());
      await rpc({
        op: 'nodes',
        config
      });
      await N.refreshStatus();
      status.textContent = __sferaText("\u0423\u0437\u043B\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B. \u0415\u0441\u043B\u0438 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F \u043D\u0435\u0442, \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0430\u0434\u0440\u0435\u0441\u0430 \u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u044C \u0441\u0435\u0442\u0438.");
      await N.drain();
    });
    const show = C.el('div');
    const info = await N.rpc('status');
    for (const n of info.nodes || []) show.append(hint(n.url + ' · ' + (n.available ? __sferaText("\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D") : n.error || __sferaText("\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435"))));
    $('#modal-body').append(status, file, show, button(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), () => $('#modal').close()));
  }
  async function addContact() {
    modal(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), '');
    const card = field(__sferaText("\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u043E\u0435 \u0438\u043B\u0438 \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), 32768, true),
      fp = field(__sferaText("\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430, \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E"), 100),
      account = field(__sferaText("\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430, \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E"), 100),
      authority = field(__sferaText("\u041E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A \u0442\u0435\u043A\u0443\u0449\u0435\u0439 authority, \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E"), 100);
    const status = hint(__sferaText("\u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043B\u0438\u0447\u043D\u043E \u0438\u043B\u0438 \u043F\u043E \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u043C\u0443 \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u043C\u0443 \u043A\u0430\u043D\u0430\u043B\u0443. \u0418\u043C\u044F, \u043F\u043E\u0434\u043F\u0438\u0441\u044C \u0438 \u0441\u0440\u043E\u043A \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u043D\u0435 \u0434\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u043D\u0430\u043B\u0438\u0447\u0438\u0435 \u0441\u0430\u043C\u043E\u0433\u043E \u0441\u0432\u0435\u0436\u0435\u0433\u043E head \u0443 \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430."));
    card.input.rows = 6;
    card.input.id = 'local-contact-card';
    fp.input.id = 'local-contact-fingerprint';
    account.input.id = 'local-contact-account-fingerprint';
    authority.input.id = 'local-contact-authority-fingerprint';
    account.wrapper.hidden = true;
    authority.wrapper.hidden = true;
    let checked = null,
      inspectedText = null;
    const accept = button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), async () => {
      if (!checked || card.input.value !== inspectedText) throw Error('Карточка изменилась: проверьте её заново');
      const payload = {
        op: 'accept',
        card: card.input.value,
        fingerprint: fp.input.value
      };
      if (checked.certifiedAccount) Object.assign(payload, {
        accountFingerprint: account.input.value,
        authorityFingerprint: authority.input.value,
        digest: checked.digest
      });
      const result = await rpc(payload);
      await rpc({
        op: 'chat',
        peer: checked.card.user
      });
      await refresh();
      await showCard(__sferaText("\u041E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), async () => result.reply, __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u043E\u0442\u0432\u0435\u0442 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0443. \u041D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E \u0441\u0432\u0435\u0440\u044F\u044E\u0442 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043A\u0438 \u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u044E\u0442 \u0430\u0434\u0440\u0435\u0441\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443. \u0415\u0441\u043B\u0438 \u044D\u0442\u043E \u043F\u0435\u0440\u0432\u044B\u0439 \u043E\u0442\u0432\u0435\u0442 \u0441\u043E\u0431\u0435\u0441\u0435\u0434\u043D\u0438\u043A\u0430, \u0432\u0435\u0440\u043D\u0438\u0442\u0435 \u0441\u0432\u043E\u0451 \u0430\u0434\u0440\u0435\u0441\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435."));
    }, 'primary');
    accept.id = 'local-confirm-contact';
    accept.disabled = true;
    const updateButton = () => {
      const valid = input => /^[a-f0-9]{64}$/.test(input.value.replace(/\s/g, '').toLowerCase());
      accept.disabled = !checked || card.input.value !== inspectedText || !valid(fp.input) || checked.certifiedAccount && (!valid(account.input) || !valid(authority.input));
    };
    for (const input of [fp.input, account.input, authority.input]) input.oninput = updateButton;
    const invalidate = () => {
      checked = null;
      inspectedText = null;
      accept.disabled = true;
      fp.input.value = '';
      account.input.value = '';
      authority.input.value = '';
      account.wrapper.hidden = true;
      authority.wrapper.hidden = true;
    };
    card.input.oninput = invalidate;
    const inspect = button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443"), async () => {
      invalidate();
      const text = card.input.value,
        review = await rpc({
          op: 'inspect',
          card: text
        });
      if (card.input.value !== text) return;
      checked = review;
      inspectedText = text;
      account.wrapper.hidden = !review.certifiedAccount;
      authority.wrapper.hidden = !review.certifiedAccount;
      status.textContent = review.certifiedAccount ? review.name + __sferaText("\n\u0410\u043A\u043A\u0430\u0443\u043D\u0442: ") + review.accountFingerprint + __sferaText("\n\u0422\u0435\u043A\u0443\u0449\u0430\u044F authority: ") + review.authorityFingerprint + __sferaText("\n\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E: ") + review.fingerprint + '\n' + (review.sessionInvitation ? __sferaText("\u0410\u0434\u0440\u0435\u0441\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435") : __sferaText("\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430")) + __sferaText("\n\u0421\u0432\u0435\u0440\u044C\u0442\u0435 \u0432\u0441\u0435 \u0442\u0440\u0438 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043D\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E.") : review.name + ' · ' + review.fingerprint + __sferaText(" \xB7 Legacy: \u0442\u043E\u043B\u044C\u043A\u043E \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430");
      updateButton();
    });
    inspect.id = 'local-inspect-contact';
    $('#modal-body').append(card.wrapper, inspect, status, account.wrapper, authority.wrapper, fp.wrapper, accept);
  }
  async function ice() {
    modal(__sferaText("\u0421\u0435\u0442\u044C \u0434\u043B\u044F \u0437\u0432\u043E\u043D\u043A\u043E\u0432"), '');
    const status = hint(__sferaText("\u0412\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 \u0434\u043E\u0441\u0442\u0443\u043F TURN \u0432\u044B\u0434\u0430\u0451\u0442 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0439 \u0443\u0437\u0435\u043B \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u043A\u043B\u044E\u0447\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430. \u0421\u0435\u043A\u0440\u0435\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u0451\u0442\u0441\u044F.")),
      mode = C.el('select');
    mode.setAttribute('aria-label', __sferaText("\u041C\u0430\u0440\u0448\u0440\u0443\u0442 \u0437\u0432\u043E\u043D\u043A\u0430"));
    for (const [value, label] of [['all', __sferaText("\u041F\u0440\u044F\u043C\u043E\u0439 \u043C\u0430\u0440\u0448\u0440\u0443\u0442 \u0438\u043B\u0438 TURN")], ['relay', __sferaText("\u0422\u043E\u043B\u044C\u043A\u043E TURN \u2014 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 relay")]]) {
      const option = C.el('option', null, label);
      option.value = value;
      mode.append(option);
    }
    const save = button(__sferaText("\u041F\u043E\u043B\u0443\u0447\u0430\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u0447\u0435\u0440\u0435\u0437 \u0443\u0437\u043B\u044B"), async () => {
      await N.rpc('ice-set', {
        version: 1,
        testOnly: true,
        source: 'nodes',
        iceTransportPolicy: mode.value
      });
      await N.rpc('ice-get');
      status.textContent = __sferaText("\u0412\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 \u0434\u043E\u0441\u0442\u0443\u043F \u043F\u043E\u043B\u0443\u0447\u0435\u043D. \u041E\u043D \u043E\u0431\u043D\u043E\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u0437\u0432\u043E\u043D\u043A\u0435.");
    }, 'primary');
    save.id = 'local-ice-nodes';
    const file = C.el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.setAttribute('aria-label', __sferaText("\u0424\u0430\u0439\u043B \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043A STUN/TURN"));
    file.onchange = guard(async () => {
      const f = file.files[0];
      if (!f || f.size > 16384) throw Error('Нужен файл настроек до 16 КБ');
      await N.rpc('ice-set', JSON.parse(await f.text()));
      status.textContent = __sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0437\u0432\u043E\u043D\u043A\u043E\u0432 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B.");
    });
    $('#modal-body').append(status, mode, save, hint(__sferaText("\u041B\u0438\u0431\u043E \u0438\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0439\u0442\u0435 \u0444\u0430\u0439\u043B, \u0432\u044B\u0434\u0430\u043D\u043D\u044B\u0439 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C:")), file, button(__sferaText("\u0413\u043E\u0442\u043E\u0432\u043E"), () => $('#modal').close()));
  }
  async function contactsLocal() {
    await refresh();
    modal(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B"), '');
    const search = field(__sferaText("\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u043C\u0443 \u0438\u043C\u0435\u043D\u0438")),
      list = C.el('div');
    const draw = () => {
      list.replaceChildren();
      const rows = snapshot.contacts.filter(c => c.name.toLocaleLowerCase().includes(search.input.value.toLocaleLowerCase()));
      list.append(hint(rows.length + __sferaText(" \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043E\u0432")));
      for (const c of rows) {
        const row = C.el('div', 'user-result'),
          name = button(c.name, () => contactProfile(c), 'details'),
          chat = button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0447\u0430\u0442"), async () => {
            const dto = await rpc({
              op: 'chat',
              peer: c.id
            });
            await refresh();
            $('#modal').close();
            await selectChat(dto.id);
          }, 'icon-button');
        chat.innerHTML = icon('chat');
        chat.setAttribute('aria-label', __sferaText("\u0427\u0430\u0442 \u0441 ") + c.name);
        name.append(C.el('small', null, c.blocked ? __sferaText("\u041A\u043B\u044E\u0447 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F") : c.sessionReady ? __sferaText("\u041B\u0438\u0447\u043D\u0430\u044F \u0441\u0435\u0441\u0441\u0438\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430") : c.invitationReady ? __sferaText("\u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043F\u0435\u0440\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435") : __sferaText("\u041D\u0443\u0436\u043D\u043E \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435")));
        row.innerHTML = avatar(c.name, null, false, null);
        row.append(name, chat);
        list.append(row);
      }
    };
    search.input.oninput = draw;
    $('#modal-body').append(button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), addContact), search.wrapper, list);
    draw();
  }
  async function contactProfile(c) {
    modal(c.name, '');
    $('#modal-body').append(hint(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \xB7 \u0438\u043C\u044F \u043D\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E\u043C \u043B\u0438\u0447\u043D\u043E\u0441\u0442\u0438")), hint(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u043E\u0442\u043F\u0435\u0447\u0430\u0442\u043E\u043A: ") + c.fingerprint), hint(c.sessionReady ? __sferaText("\u041B\u0438\u0447\u043D\u0430\u044F \u0441\u0435\u0441\u0441\u0438\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430") : __sferaText("\u041E\u0431\u043C\u0435\u043D\u044F\u0439\u0442\u0435\u0441\u044C \u0430\u0434\u0440\u0435\u0441\u043D\u044B\u043C\u0438 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F\u043C\u0438 \u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043B\u0438\u0447\u043D\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435. \u0414\u043E \u044D\u0442\u043E\u0433\u043E \u0437\u0432\u043E\u043D\u043A\u0438 \u0438 \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0442\u0435\u043A\u0441\u0442 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B.")), button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0447\u0430\u0442"), async () => {
      const dto = await rpc({
        op: 'chat',
        peer: c.id
      });
      await refresh();
      $('#modal').close();
      await selectChat(dto.id);
    }));
    const actions = C.el('div', 'media-actions');
    for (const [label, video] of [[__sferaText("\u041F\u043E\u0437\u0432\u043E\u043D\u0438\u0442\u044C"), false], [__sferaText("\u0412\u0438\u0434\u0435\u043E\u0437\u0432\u043E\u043D\u043E\u043A"), true]]) {
      const b = button(label, async () => {
        const dto = await rpc({
          op: 'chat',
          peer: c.id
        });
        await refresh();
        $('#modal').close();
        await selectChat(dto.id);
        await beginCall(video);
      });
      b.disabled = !c.sessionReady || c.blocked;
      actions.append(b);
    }
    $('#modal-body').append(actions);
  }
  async function confirmGroup(value, creating = false) {
    const result = await rpc({
      op: 'group-inspect',
      card: value
    });
    modal(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432 \u0433\u0440\u0443\u043F\u043F\u044B"), '');
    const name = field(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u043E\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0433\u0440\u0443\u043F\u043F\u044B")),
      digest = field(__sferaText("\u041F\u043E\u043B\u043D\u044B\u0439 \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u0445\u0435\u0448 \u0441\u043E\u0441\u0442\u0430\u0432\u0430"), 100);
    if (creating) digest.input.value = result.digest;
    const members = result.card.members.map(m => snapshot.contacts.find(c => c.id === m.user)?.name || snapshot.user.name);
    $('#modal-body').append(hint(__sferaText("\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438: ") + members.join(', ')), hint(__sferaText("\u0425\u0435\u0448: ") + result.digest), hint(__sferaText("\u041A\u0430\u0436\u0434\u044B\u0439 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0437\u0430\u0440\u0430\u043D\u0435\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u043A\u043B\u044E\u0447\u0438 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445 \u0438 \u0443\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u0442 \u043B\u0438\u0447\u043D\u044B\u0435 \u0441\u0435\u0441\u0441\u0438\u0438. \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0432\u0430\u0441; \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u0441\u043E\u0441\u0442\u0430\u0432.")), name.wrapper, digest.wrapper, button(__sferaText("\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u044C"), async () => {
      const c = await rpc({
        op: 'group-confirm',
        card: value,
        digest: digest.input.value.trim(),
        name: name.input.value
      });
      await refresh();
      $('#modal').close();
      await selectChat(c.id);
      if (creating) await showCard(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432 \u0433\u0440\u0443\u043F\u043F\u0443"), async () => result.card, __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0438 \u0441\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0439 \u0445\u0435\u0448 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u043A\u0430\u0436\u0434\u043E\u043C\u0443 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0443. \u041E\u043D\u0438 \u0434\u043E\u043B\u0436\u043D\u044B \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0442\u0430\u043A\u043E\u0439 \u0436\u0435 \u0441\u043E\u0441\u0442\u0430\u0432."));
    }, 'primary'));
  }
  async function group() {
    await refresh();
    modal(__sferaText("\u041C\u0430\u043B\u0430\u044F \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0430"), '');
    const ids = new Set();
    $('#modal-body').append(hint(__sferaText("3\u20138 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u0432\u0430\u043C\u0438. \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u0442\u0435 \u043B\u0438\u0447\u043D\u044B\u0435 \u0441\u0435\u0441\u0441\u0438\u0438 \u043C\u0435\u0436\u0434\u0443 \u0432\u0441\u0435\u043C\u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C\u0438.")));
    for (const c of snapshot.contacts.filter(c => !c.blocked)) $('#modal-body').append(C.check(c.name, false, on => on ? ids.add(c.id) : ids.delete(c.id)));
    $('#modal-body').append(button(__sferaText("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432"), async () => {
      const v = await rpc({
        op: 'group-create',
        members: [...ids]
      });
      await confirmGroup(v.card, true);
    }, 'primary'), button(__sferaText("\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0433\u0440\u0443\u043F\u043F\u044B"), () => {
      modal(__sferaText("\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432 \u0433\u0440\u0443\u043F\u043F\u0443"), '');
      const card = field(__sferaText("\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0433\u0440\u0443\u043F\u043F\u044B"), 8192, true);
      $('#modal-body').append(card.wrapper, button(__sferaText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432"), () => confirmGroup(card.input.value)));
    }));
  }
  async function backgroundSettings() {
    const value = await N.rpc('background', {
      op: 'status'
    });
    modal(__sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C"), '');
    $('#modal-body').append(hint(__sferaText("\u0421\u0432\u044F\u0437\u044C \u0441 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u043C\u0438 \u0443\u0437\u043B\u0430\u043C\u0438 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0447\u0435\u0440\u0435\u0437 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0443\u044E \u0441\u043B\u0443\u0436\u0431\u0443 \u0441 \u043F\u043E\u0441\u0442\u043E\u044F\u043D\u043D\u044B\u043C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435\u043C. \u041E\u043D\u0430 \u0440\u0430\u0441\u0445\u043E\u0434\u0443\u0435\u0442 \u0431\u0430\u0442\u0430\u0440\u0435\u044E. \u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0438 \u043A\u0430\u043C\u0435\u0440\u0430 \u0432\u043A\u043B\u044E\u0447\u0430\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0441\u043B\u0435 \u043E\u0442\u0432\u0435\u0442\u0430 \u043D\u0430 \u0437\u0432\u043E\u043D\u043E\u043A.")), hint(__sferaText("\u041D\u0430 Xiaomi \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \xAB\u0410\u0432\u0442\u043E\u0437\u0430\u043F\u0443\u0441\u043A\xBB \u0432 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0445 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u044D\u0442\u043E\u0433\u043E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F. \u041F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u043D\u0430\u0434\u0451\u0436\u043D\u043E \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u044C \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 MIUI. \u041F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043E\u0431\u044B\u0447\u043D\u0430\u044F \u043F\u0435\u0440\u0432\u0430\u044F \u0440\u0430\u0437\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u043A\u0430; Force-stop \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u044F\u0432\u043D\u043E\u0433\u043E \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F.")), button(__sferaText("\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F"), () => window.SferaAndroid.p2pAppSettings()), hint(value.running ? __sferaText("\u0421\u043B\u0443\u0436\u0431\u0430 \u0437\u0430\u043F\u0443\u0449\u0435\u043D\u0430") : value.enabled ? __sferaText("\u0417\u0430\u043F\u0443\u0441\u043A \u0441\u043B\u0443\u0436\u0431\u044B\u2026") : __sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430")), button(value.enabled ? __sferaText("\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0444\u043E\u043D\u043E\u0432\u0443\u044E \u0441\u0432\u044F\u0437\u044C") : __sferaText("\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0444\u043E\u043D\u043E\u0432\u0443\u044E \u0441\u0432\u044F\u0437\u044C"), async () => {
      await N.rpc('background', {
        op: value.enabled ? 'disable' : 'enable'
      });
      await new Promise(r => setTimeout(r, 500));
      return backgroundSettings();
    }), hint(value.batteryExempt ? __sferaText("\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u043E\u0435 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0438\u0437 \u043E\u043F\u0442\u0438\u043C\u0438\u0437\u0430\u0446\u0438\u0438 \u0431\u0430\u0442\u0430\u0440\u0435\u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u043E. \u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u044F MIUI \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u044E\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E.") : __sferaText("\u0412 Doze \u043D\u0435\u043C\u0435\u0434\u043B\u0435\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u0443\u0435\u0442\u0441\u044F. \u0420\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u043E\u0435 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u043E\u0435 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0443\u043B\u0443\u0447\u0448\u0430\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0441\u0435\u0442\u0438 \u0438 \u0443\u0432\u0435\u043B\u0438\u0447\u0438\u0432\u0430\u0435\u0442 \u0440\u0430\u0441\u0445\u043E\u0434 \u0431\u0430\u0442\u0430\u0440\u0435\u0438.")), button(__sferaText("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435"), backgroundSettings));
  }
  async function hub() {
    await refresh();
    modal(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u044C \u0421\u0444\u0435\u0440\u044B"), '');
    const status = await N.rpc('status');
    $('#modal-body').append(hint(state.user.name + __sferaText(" \xB7 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u044D\u0442\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430")), button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C ID \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"), () => copy(status.identity.device)), hint(status.nodes?.length === 1 ? __sferaText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D \u043E\u0434\u0438\u043D \u0443\u0437\u0435\u043B: \u0440\u0435\u0437\u0435\u0440\u0432\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043D\u0435\u0442.") : __sferaText("\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u0443\u0437\u043B\u0430\u043C \u0432\u044B\u0434\u0430\u0451\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E \u043E\u0442 \u0434\u043E\u0432\u0435\u0440\u0438\u044F \u043A \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430\u043C.")), button(__sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 \u0443\u0437\u043B\u044B"), nodes), button(__sferaText("\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0441\u0435\u0442\u044C \u0434\u043B\u044F \u0437\u0432\u043E\u043D\u043A\u043E\u0432"), ice), ...(window.SferaAndroid ? [button(__sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C Android"), backgroundSettings)] : []), button(__sferaText("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430"), () => window.sferaDevices.settings()), button(__sferaText("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0432\u043E\u0451 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), ownCard), ...(state.user.id === 'lp-' + status.identity.fingerprint ? [button(__sferaText("Legacy-\u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430"), () => showCard(__sferaText("Legacy-\u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435"), () => rpc({
      op: 'card',
      legacy: true
    }), __sferaText("\u0422\u043E\u043B\u044C\u043A\u043E \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0435 anchor-\u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E. \u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043D\u044B\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0442\u0440\u0435\u0431\u0443\u0435\u0442 v4 \u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u043E\u0431\u043E\u0438\u0445 \u043A\u043B\u0438\u0435\u043D\u0442\u043E\u0432.")))] : []), button(__sferaText("\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0430\u043A\u0442"), addContact), button(__sferaText("\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u0438 \u043B\u0438\u0447\u043D\u044B\u0435 \u0447\u0430\u0442\u044B"), contactsLocal), button(__sferaText("\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0438\u043B\u0438 \u043F\u0440\u0438\u043D\u044F\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443"), group), hint(__sferaText("\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u0441\u0432\u044F\u0437\u044C Android \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E. Force-stop \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0433\u043E \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F; \u0414\u043B\u044F \u0434\u0440\u0443\u0433\u0438\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432 \u0438 \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043B\u0435\u043D\u043D\u043E\u0433\u043E \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0440\u0430\u0437\u0434\u0435\u043B \xAB\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430\xBB.")));
  }
  const oldApi = api;
  api = async function (route, options = {}) {
    if (!active()) return oldApi(route, options);
    const data = await rpc({
        op: 'state'
      }),
      method = options.method || 'GET',
      body = options.body;
    if (route === '/me' && method === 'GET') return {
      user: data.user,
      iceServers: []
    };
    if (route === '/chats' && method === 'GET') return data.chats;
    if (route === '/contacts' && method === 'GET') return data.contacts;
    if (route === '/chats' && method === 'POST' && body?.kind === 'direct' && body.members?.length === 1) return rpc({
      op: 'chat',
      peer: body.members[0]
    });
    const patch = route.match(/^\/chats\/(lc-[a-f0-9]{64}|lg-[a-f0-9-]{36})$/);
    if (patch && method === 'PATCH') return rpc({
      op: 'chat-patch',
      chat: patch[1],
      patch: body
    });
    throw Object.assign(Error('Эта серверная функция недоступна локально. Контакты и группы добавляются через приглашения.'), {
      code: 'LOCAL_UNSUPPORTED'
    });
  };
  const oldReadVisible = window.sferaReadVisible;
  let readingLocal = false;
  window.sferaReadVisible = async () => {
    if (!active()) return oldReadVisible?.();
    const list = $('#message-list'),
      conversation = $('#active-conversation');
    if (readingLocal || state.selectingChat || document.hidden || document.querySelector('dialog[open]') || !state.active || state.search || state.scheduled || !$('#app').classList.contains('chat-open') || !conversation.getClientRects().length) return;
    const box = list.getBoundingClientRect();
    if (box.height < 1) return;
    const ids = new Set([...list.querySelectorAll('[data-message]')].filter(row => {
      const r = row.getBoundingClientRect();
      return r.top < box.bottom && r.bottom > box.top;
    }).map(row => row.dataset.message));
    const through = Math.max(0, ...state.messages.filter(m => m.sender !== state.user.id && ids.has(m.id)).map(m => m._localArrival || 0));
    if (!through) return;
    const c = current();
    if (!c?.unread) return;
    const uid = state.user.id,
      cid = state.active;
    readingLocal = true;
    try {
      const dto = await rpc({
        op: 'read',
        chat: cid,
        through
      });
      if (state.user?.id === uid) {
        const at = state.chats.findIndex(c => c.id === cid);
        if (at >= 0) state.chats[at] = dto;
        await localStore.put(uid + ':chats', state.chats);
        renderChats();
      }
    } finally {
      readingLocal = false;
    }
  };
  const oldRenderMessages = renderMessages;
  renderMessages = function (...args) {
    const result = oldRenderMessages(...args);
    if (active()) requestAnimationFrame(() => void window.sferaReadVisible().catch(() => {}));
    return result;
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && active()) void window.sferaReadVisible().catch(() => {});
  });
  window.addEventListener('sfera-network-path-change', () => {
    if (active() && state.call) {
      endCall();
      toast(__sferaText("\u0421\u0435\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C. \u0417\u0432\u043E\u043D\u043E\u043A \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D; \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0437\u0432\u043E\u043D\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430."));
    }
  });
  const oldRefresh = refreshChats;
  refreshChats = (...args) => active() ? refresh() : oldRefresh(...args);
  const oldStart = start;
  start = (...args) => active() ? startLocal() : oldStart(...args);
  const oldContacts = contacts;
  contacts = (...args) => active() ? contactsLocal() : oldContacts(...args);
  const oldNew = newChat;
  newChat = (kind, ...args) => active() ? kind === 'group' ? group() : contactsLocal() : oldNew(kind, ...args);
  // The shared three-dot menu owns the button; its actions resolve this adapter at tap time.
  const oldProfile = profile;
  profile = () => {
    if (!active()) return oldProfile();
    const c = current();
    if (c?.peer) return contactProfile(c.peer);
    if (c) modal(c.title, __sferaText("<p class=\"modal-info\">\u0421\u043E\u0441\u0442\u0430\u0432 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u043E\u0439. \u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0433\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0432\u0441\u0435\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432.</p>"));
  };
  // user-profile.js captured its function earlier. Resolve the current adapter on every tap.
  $('#chat-profile').onclick = guard(() => profile());
  let refreshTimer;
  const changed = () => {
    if (!active()) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (active()) refresh().catch(() => {});
    }, 75);
  };
  window.sferaNetworkEvents?.subscribe(changed);
  window.addEventListener('sfera-network-change', changed);
  const oldHeader = renderHeader;
  renderHeader = () => {
    oldHeader();
    const c = current();
    if (active() && c?.peer) $('#chat-subtitle').textContent = c.peer.blocked ? __sferaText("\u041A\u043B\u044E\u0447 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F") : c.peer.sessionReady ? __sferaText("\u041A\u043B\u044E\u0447 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D \xB7 \u043B\u0438\u0447\u043D\u0430\u044F \u0441\u0435\u0441\u0441\u0438\u044F") : __sferaText("\u041D\u0443\u0436\u043D\u044B \u043E\u0442\u0432\u0435\u0442\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438 \u043F\u0435\u0440\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435");
  };
  const oldForget = forgetCredentials;
  forgetCredentials = uid => active() ? Promise.resolve() : oldForget(uid); // Local logout must never delete identity, history or Outbox.
  const begin = button(__sferaText("\u041D\u0430\u0447\u0430\u0442\u044C \u0440\u0430\u0431\u043E\u0442\u0443 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E"), create, 'secondary');
  begin.id = 'local-start';
  begin.hidden = true;
  $('#auth-form').after(begin);
  const hubButton = button(__sferaText("\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u044C"), hub);
  hubButton.id = 'local-network-button';
  hubButton.hidden = true;
  $('#connection-label').after(hubButton);
  N.ready.then(() => {
    begin.hidden = !(window.sfera?.network && N.available && N.stage >= 9);
  }).catch(() => {});
  window.sferaLocal = {
    restore,
    start: startLocal,
    active,
    refresh,
    hub,
    nodes,
    ownCard,
    addContact,
    group,
    backgroundSettings
  };
})();
