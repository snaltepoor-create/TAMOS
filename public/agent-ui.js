// JavaScript, public/agent-ui.js, AI identity labels and owner keys outside all protected profile screens.
'use strict';
(()=>{
 const C=UIComponents,T=s=>__sferaText(s),el=C.el;let account=null,available=false,checking=false,panel=null;
 function label(){const n=el('span','tamos-ai-label','ИИ');n.title=T('ИИ-аккаунт');n.setAttribute('role','img');n.setAttribute('aria-label',T('ИИ-аккаунт'));return n;}
 function mark(host,ai){if(!host)return;const old=host.querySelector(':scope > .tamos-ai-label');if(!ai){old?.remove();return;}if(old)return;const text=host.querySelector(':scope > .verified-title-text');if(text)text.textContent=text.textContent.replace(/ · ИИ$/u,'');else{for(const n of host.childNodes)if(n.nodeType===Node.TEXT_NODE)n.textContent=n.textContent.replace(/ · ИИ$/u,'');}host.append(label());}
 function decorate(){for(const row of document.querySelectorAll('#chat-list .chat-card[data-chat]')){const c=state.chats.find(c=>c.id===row.dataset.chat);mark(row.querySelector('.chat-card-top strong'),!!c?.peer?.ai);}const isAgentChat=!!state.chats.find(c=>c.id===state.active)?.peer?.ai;mark(document.querySelector('#chat-title'),isAgentChat);const subtitle=document.querySelector('#chat-subtitle');if(isAgentChat&&subtitle)subtitle.textContent=T('ИИ-аккаунт');for(const row of document.querySelectorAll('#message-list [data-message]')){const m=state.messages.find(m=>m.id===row.dataset.message);if(!m?.sender_ai)continue;const author=row.querySelector('.message-author');if(author)mark(author,true);else if(!row.querySelector('.message-meta>.tamos-ai-label'))row.querySelector('.message-meta')?.prepend(label());}}
 const beforeChats=renderChats,beforeHeader=renderHeader,beforeMessages=renderMessages;renderChats=function(...args){const r=beforeChats(...args);decorate();void probe();return r;};renderHeader=function(...args){const r=beforeHeader(...args);decorate();return r;};renderMessages=function(...args){const r=beforeMessages(...args);decorate();return r;};
 const search=window.tamosSupport?.decorateSearch;if(search)window.tamosSupport.decorateSearch=async function(items,container){const uid=state.user?.id,hosts=items.map((_x,i)=>container.children[i]?.querySelector('.directory-main-text strong')),r=await search(items,container);if(state.user?.id!==uid)return r;for(let i=0;i<items.length;i++)if(items[i].ai&&hosts[i]?.isConnected&&container.contains(hosts[i]))mark(hosts[i],true);return r;};
 function action(name,fn,cls='secondary'){const b=C.button(T(name),fn,cls);b.textContent=T(name);return b;}
 function input(name,max,type='text'){const x=C.field(T(name),'',max);x.input.type=type;return x;}
 function settingsRow(){const body=document.querySelector('#settings-body');if(!body||body.dataset.page!=='home'||!available||state.user?.id!==account)return;const prior=body.querySelector('.tamos-agent-settings');if(prior)return;const group=C.group(T('Для разработчиков'),[C.row({label:T('ИИ-аккаунты'),icon:'sliders',hint:T('Создание, ключи API и отзыв доступа'),action:open})]);group.classList.add('tamos-agent-settings');body.append(group);}
 async function probe(){if(!state.user||checking)return;if(account===state.user.id){settingsRow();return;}checking=true;const uid=state.user.id;try{await api('/agents');if(state.user?.id!==uid)return;account=uid;available=true;settingsRow();}catch(e){if(state.user?.id===uid){account=uid;available=false;}}finally{checking=false;}}
 const settingsObserver=new MutationObserver(()=>settingsRow());settingsObserver.observe(document.querySelector('#settings-body'),{childList:true});
 async function open(){if(!state.user)return;if(panel?.open){panel.focus();return;}const d=el('dialog','tamos-agent-panel'),head=el('header','group-toolbar'),body=el('div','agent-panel-body'),uid=state.user.id,opener=document.activeElement;let generation=0,secret=null;panel=d;const close=C.button(T('Закрыть ИИ-аккаунты'),()=>d.close(),'icon-button');close.append(C.glyph('close'));head.append(el('h2',null,T('ИИ-аккаунты')),close);d.append(head,body);d.setAttribute('aria-label',T('ИИ-аккаунты'));document.body.append(d);d.addEventListener('close',()=>{generation++;if(secret)secret.token='';secret=null;d.replaceChildren();d.remove();if(panel===d)panel=null;if(opener?.isConnected)opener.focus();});d.showModal();const live=ticket=>state.user?.id===uid&&d.open&&ticket===generation;

  async function list() {
    const ticket = ++generation;
    body.replaceChildren(C.loading(T('Загрузка…')));
    try {
      const data = await api('/agents');
      if (!live(ticket)) return;
      body.replaceChildren(action('Создать ИИ-аккаунт', create));
      for (const a of data.agents) {
        const card = el('section', 'agent-owner-card');
        const buttons = el('div', 'agent-owner-actions');
        card.append(el('strong', null, a.name), el('small', null, '@' + a.username + ' · ' + T(a.enabled ? 'Включён' : 'Выключен')));
        buttons.append(action('Ключи доступа', () => keys(a)), action('Расход и лимит', () => showUsage(a)));
        buttons.append(action(a.enabled ? 'Выключить' : 'Включить', async () => {
          if (a.enabled && !await C.confirmAction(T('Выключить ИИ?'), T('Все его ключи будут отозваны.'), T('Выключить'))) return;
          await api('/agents/' + a.id, { method: 'PATCH', body: { enabled: !a.enabled } });
          if (live(ticket)) await list();
        }));
        card.append(buttons);
        body.append(card);
      }
      if (!data.agents.length) body.append(el('p', 'ui-group-hint', T('ИИ-аккаунтов пока нет.')));
    } catch (e) {
      if (live(ticket)) body.replaceChildren(el('p', 'agent-owner-error', __sferaError(e.message)), action('Повторить', list));
    }
  }

  function create() {
    const ticket = ++generation;
    const name = input('Имя', 60);
    const username = input('Никнейм', 32);
    const clientId = crypto.randomUUID();
    body.replaceChildren(action('Назад', list), el('h3', null, T('1 из 3 · Аккаунт ИИ')), name.wrapper, username.wrapper, action('Создать', async () => {
      const { agent } = await api('/agents', { method: 'POST', body: { name: name.input.value, username: username.input.value, client_id: clientId } });
      if (live(ticket)) await issue(agent);
    }));
    name.input.focus();
  }

  const rights = [
    ['read', 'Читать сообщения'], ['write', 'Отправлять сообщения'],
    ['files', 'Работать с файлами'], ['manage', 'Управлять чатами в пределах прав аккаунта'],
  ];

  async function keys(a) {
    const ticket = ++generation;
    body.replaceChildren(C.loading(T('Загрузка…')));
    try {
      const data = await api('/agents/' + a.id + '/keys');
      if (!live(ticket)) return;
      body.replaceChildren(action('К аккаунтам', list), el('h3', null, a.name), action('Расход и лимит', () => showUsage(a)));
      if (a.enabled) body.append(action('Новый ключ', () => issue(a)));
      for (const k of data.keys) {
        const card = el('section', 'agent-owner-card');
        const expiry = new Date(k.expires).toLocaleDateString(__sferaLocaleTag());
        const status = k.revoked ? 'Отозван' : k.expires <= Date.now() ? 'Истёк' : 'Действует';
        const scope = k.chat_ids === null ? T('Все чаты ИИ') : T('Чаты') + ' · ' + k.chat_ids.length;
        const lastUsed = k.last_used ? new Date(k.last_used).toLocaleString(__sferaLocaleTag()) : T('Ещё не использовался');
        const grants = rights.filter(([right]) => k.permissions.includes(right)).map(([, title]) => T(title)).join(', ');
        card.append(el('strong', null, k.label), el('small', null, T(status) + ' · ' + expiry),
          el('small', null, scope + ' · ' + grants), el('small', null, T('Последний доступ') + ' · ' + lastUsed));
        if (!k.revoked) card.append(action('Отозвать', async () => {
          if (!await C.confirmAction(T('Отозвать ключ?'), k.label, T('Отозвать'))) return;
          await api('/agents/' + a.id + '/keys/' + k.id, { method: 'DELETE' });
          if (live(ticket)) await keys(a);
        }));
        body.append(card);
      }
    } catch (e) {
      if (live(ticket)) body.replaceChildren(el('p', 'agent-owner-error', __sferaError(e.message)), action('Повторить', () => keys(a)));
    }
  }

  async function issue(a) {
    const ticket = ++generation;
    body.replaceChildren(action('Назад', () => keys(a)), C.loading(T('Открываем чат с ИИ…')));
    let direct;
    try {
      direct = await api('/chats', { method: 'POST', body: { kind: 'direct', members: [a.id] } });
    } catch (e) {
      if (live(ticket)) body.replaceChildren(action('Назад', () => keys(a)), el('p', 'agent-owner-error', __sferaError(e.message)), action('Повторить', () => issue(a)));
      return;
    }
    if (!live(ticket)) return;
    const name = input('Название ключа', 80);
    name.input.value = T('Клиент ИИ');
    const selected = new Set(['read', 'write']);
    const choices = C.group(T('Разрешения'), rights.map(([key, title]) =>
      C.toggle(T(title), selected.has(key), on => on ? selected.add(key) : selected.delete(key))));
    const scope = el('select');
    const scopeLabel = el('label', 'ui-field', T('Доступ к чатам'));
    scope.setAttribute('aria-label', T('Доступ к чатам'));
    scopeLabel.append(scope);
    const add = (value, label) => scope.append(Object.assign(el('option', null, label), { value }));
    add(direct.id, T('Личный чат с ИИ'));
    for (const chat of state.chats) {
      if (chat.id !== direct.id && !chat.system && chat.members?.some(m => (m.id || m.user_id) === a.id)) add(chat.id, chat.title);
    }
    add('all', T('Все чаты ИИ-аккаунта'));
    const clientId = crypto.randomUUID();
    body.replaceChildren(action('Назад', () => keys(a)), el('h3', null, T('2 из 3 · Доступ')), name.wrapper, scopeLabel, choices,
      action('Создать ключ', async () => {
        if (!selected.size) throw Error(T('Выберите хотя бы одно разрешение'));
        const chatIds = scope.value === 'all' ? null : [scope.value];
        const result = await api('/agents/' + a.id + '/keys', {
          method: 'POST', body: { client_id: clientId, label: name.input.value, permissions: [...selected], chat_ids: chatIds },
        });
        if (live(ticket)) showSecret(a, result, direct.id);
      }));
  }

  function downloadJson(file, value) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
    const link = el('a');
    link.href = url;
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function agentOrigin() {
    const target = window.TamosTransport?.target(location.href) || location.href;
    return new URL(target).origin;
  }

  function showSecret(a, value, directId) {
    const ticket = ++generation;
    secret = value;
    const field = el('input');
    field.type = 'password';
    field.readOnly = true;
    field.value = value.token;
    field.autocomplete = 'off';
    field.setAttribute('aria-label', T('Секрет ключа'));
    const status = el('p', 'ui-group-hint');
    status.setAttribute('role', 'status');
    const canRead = value.key.permissions.includes('read');
    const canCheck = canRead && value.key.permissions.includes('write') &&
      (value.key.chat_ids === null || value.key.chat_ids.includes(directId));
    const actions = el('div', 'agent-owner-actions');
    actions.append(action('Показать', () => { field.type = field.type === 'password' ? 'text' : 'password'; }),
      action('Скопировать', () => navigator.clipboard.writeText(field.value)),
      action('Сохранить файл подключения', () => downloadJson('tamos-' + a.username + '.agent-credentials.json', {
        baseUrl: agentOrigin(), token: field.value, agentId: a.id,
      })),
      action('Скачать конфигурацию OpenCode', () => downloadJson('opencode.tamos.json', {
        mcp: { tamos: {
          type: 'local', command: ['node', '{env:TAMOS_MCP_SERVER}'],
          environment: { TAMOS_AGENT_CONFIG: '{env:TAMOS_AGENT_CONFIG}' }, enabled: true,
        } },
      })));
    let diagnostic;
    const diagnosticId = crypto.randomUUID();
    actions.append(action('Проверить подключение', async () => {
      try {
        if (!canRead) {
          status.textContent = T('Проверке требуется право чтения. Для пробного ответа также понадобится право отправки.');
          return;
        }
        status.textContent = T('Проверяем ключ…');
        const base = agentOrigin();
        const response = await fetch(base + '/api/agent/v1/bootstrap', {
          headers: { Authorization: 'Bearer ' + field.value }, redirect: 'error', signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw Error(T('Ключ отклонён') + ' · HTTP ' + response.status);
        const details = await response.json();
        if (details.account?.id !== a.id) throw Error(T('Ключ относится к другому ИИ'));
        if (!live(ticket)) return;
        if (!canCheck) {
          status.textContent = T('Ключ действителен. Для проверки ответа нужен доступ на чтение и отправку в личном чате с ИИ.');
          return;
        }
        if (!diagnostic) diagnostic = await api('/chats/' + directId + '/messages', {
          method: 'POST', body: { client_id: diagnosticId, text: T('Проверка подключения TAMOS. Ответьте на это сообщение.') },
        });
        if (!live(ticket)) return;
        status.textContent = T('Ключ принят. Тестовое сообщение отправлено, ждём ответа ИИ…');
        const deadline = Date.now() + 30000;
        while (live(ticket) && Date.now() < deadline) {
          const result = await api('/chats/' + directId + '/messages?after=' + diagnostic.seq + '&limit=50', {
            signal: AbortSignal.timeout(8000),
          });
          if (!live(ticket)) return;
          if (result.messages.some(m => m.sender === a.id && (m.reply_to === diagnostic.id || m.reply?.id === diagnostic.id))) {
            status.textContent = T('Подключение работает. ИИ ответил на тестовое сообщение.');
            return;
          }
          await new Promise(resolve => setTimeout(resolve, 900));
        }
        if (live(ticket)) status.textContent = T('Ключ принят и сообщение отправлено. Ответа от ИИ пока нет. Проверьте запущенный MCP-клиент или обработчик.');
      } catch (error) {
        if (live(ticket)) status.textContent = T('Проверка остановилась') + ' · ' + __sferaError(error.message);
      }
    }));
    body.replaceChildren(el('h3', null, T('Ключ создан')),
      el('p', 'ui-group-hint', T('Сохраните ключ сейчас: после закрытия он исчезнет. Проверка отправляет одно сообщение в личный чат с ИИ.')),
      field, actions, el('small', 'ui-group-hint', T('Для OpenCode задайте TAMOS_MCP_SERVER и TAMOS_AGENT_CONFIG. В путях Windows используйте прямые косые черты (/).')),
      status, action('Сохранено, закрыть', () => {
        field.value = '';
        secret.token = '';
        secret = null;
        return keys(a);
      }));
  }

  async function showUsage(a) {
    const ticket = ++generation;
    const route = '/agents/' + a.id + '/usage';
    body.replaceChildren(action('Назад', list), C.loading(T('Загрузка…')));
    let data;
    try {
      data = await api(route);
    } catch (e) {
      if (live(ticket)) body.replaceChildren(action('Назад', list), el('p', 'agent-owner-error', __sferaError(e.message)), action('Повторить', () => showUsage(a)));
      return;
    }
    if (!live(ticket)) return;
    const field = input('Дневной лимит токенов', 8, 'number');
    field.input.min = 1;
    field.input.max = 10000000;
    field.input.value = data.daily_tokens ?? '';
    const stats = el('dl', 'agent-usage-stats');
    for (const [label, value] of [
      ['Вызовы модели', data.calls], ['Ошибки', data.errors], ['Входные токены', data.input_tokens],
      ['Выходные токены', data.output_tokens], ['Из них кэшировано на входе', data.cached_tokens],
      ['В резерве', data.reserved_tokens], ['Среднее время, мс', data.average_ms ?? '—'],
    ]) stats.append(el('dt', null, T(label)), el('dd', null, typeof value === 'number' ? value.toLocaleString(__sferaLocaleTag()) : value));
    body.replaceChildren(action('Назад', list), el('h3', null, a.name), el('p', 'ui-group-hint', T('Счётчики подключённых клиентов · сутки UTC') + ' · ' + data.day),
      stats, field.wrapper, el('small', 'ui-group-hint', T('Пустое поле снимает лимит. Учитываются клиенты, которые резервируют токены и передают расход.')),
      action('Сохранить лимит', async () => {
        if (!field.input.reportValidity()) return;
        await api(route, { method: 'PATCH', body: { daily_tokens: field.input.value === '' ? null : field.input.valueAsNumber } });
        if (live(ticket)) await showUsage(a);
      }));
  }

  await list();
 }
 const beforeAuth=showAuth;showAuth=function(...args){account=null;available=false;checking=false;panel?.close();return beforeAuth(...args);};
 window.tamosAgents={open,decorate};decorate();void probe();
})();
