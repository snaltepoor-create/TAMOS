// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

Object.assign(paths, {
  download: 'M12 3v12 m-5-5 5 5 5-5 M4 17v4h16v-4',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  folder: 'M3 7V4h6l3 3h9v13H3Z',
  chevron: 'm9 5 7 7-7 7',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  shield: 'm12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z',
  user: 'M20 21v-2a7 7 0 0 0-14 0v2 M17 7A5 5 0 1 1 7 7a5 5 0 0 1 10 0',
  sliders: 'M4 5h16 M4 12h16 M4 19h16 M8 2v6 M16 9v6 M10 16v6',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c-5 4-5 14 0 18 5-4 5-14 0-18',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17h.01',
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10',
  logout: 'M9 3H3v18h6 M9 12h12 m-5-5 5 5-5 5',
  volume: 'M3 9h4l5-5v16l-5-5H3Z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  pin: 'm15 3 6 6-5 1-3 6-2-2-7 7 7-7-2-2 6-3Z',
  muted: 'M4 9h3l5-5v16l-5-5H4Z M17 9l5 6 M22 9l-5 6',
  check: 'm4 12 5 5L20 6'
});
const UIComponents = (() => {
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    if (typeof text === 'string' && /^@[a-zA-Z0-9_]{1,32}$/.test(text)) { node.dir = 'ltr'; node.classList.add('sfera-username'); }
    return node;
  };
  const glyph = name => {
    const node = el('span', 'ui-icon');
    node.innerHTML = icon(name);
    return node;
  };
  function button(label, action, cls = 'ui-row') {
    const b = el('button', cls);
    let feedback;
    b.type = 'button';
    b.setAttribute('aria-label', label);
    if (action) b.onclick = guard(async (...args) => {
      if (b.dataset.busy) return;
      feedback?.remove();b.removeAttribute('aria-describedby');
      const was = b.disabled;
      try {
       const result = action(...args);
       if (result && typeof result.then === 'function') {
        b.dataset.busy = '1';
        b.setAttribute('aria-busy', 'true');
        b.disabled = true;
          return await result;
       }
       return result;
      } catch(error) {
        if(!b.isConnected){toast(__sferaError(error.message));return;}
        feedback=el('div','ui-inline-feedback');feedback.id='control-error-'+crypto.randomUUID();feedback.setAttribute('role','alert');
        const retry=el('button','secondary',__sferaText('Повторить'));retry.type='button';retry.onclick=()=>b.click();
        feedback.append(el('span',null,__sferaError(error.message||'Не удалось выполнить действие')),retry);b.after(feedback);b.setAttribute('aria-describedby',feedback.id);
      } finally {
          delete b.dataset.busy;
          b.removeAttribute('aria-busy');
          b.disabled = was;
      }
    });
    return b;
  }
  function row({
    label,
    icon: ic,
    value,
    hint,
    action,
    danger = false,
    disabled = false
  }) {
    const b = button(label, action, 'ui-row' + (danger ? ' danger' : '') +
      (value !== undefined && String(value).length > 8 ? ' ui-row-valued' : '') + (ic ? ' ui-row-icon' : '') + (action ? ' ui-row-action' : ''));
    b.disabled = disabled;
    if (ic) b.append(glyph(ic));
    const copy = el('span', 'ui-row-copy');
    copy.append(el('span', 'ui-label', label));
    if (hint) copy.append(el('small', 'ui-hint', hint));
    b.append(copy);
    if (value !== undefined) {
      const detail = el('span', 'ui-value', value);
      detail.title = String(value);
      b.append(detail);
    }
    if (action) b.append(glyph('chevron'));
    return b;
  }
  function group(title, children = [], hint) {
    const g = el('section', 'ui-group');
    if (title) g.append(el('h3', 'ui-group-title', title));
    g.append(...children);
    if (hint) g.append(el('p', 'ui-group-hint', hint));
    return g;
  }
  function quickActions(container) {
    const viewport=el('div','quick-actions-viewport');
    container.classList.add('quick-actions-grid');container.dataset.count=String(container.children.length);
    for(const control of container.children){
      const glyph=control.querySelector(':scope > .ui-icon'),label=control.textContent.trim();
      control.classList.add('quick-action');
      control.replaceChildren(...(glyph?[glyph]:[]),el('span','quick-action-label',label));
    }
    viewport.append(container);return viewport;
  }
  function mediaControl(label, ic, action, cls = '') {
    const control = button(label, action, 'media-control ' + cls);
    control.append(glyph(ic), el('span', 'media-control-label', label));
    return control;
  }
  function toggle(label, checked, change, hint) {
    const row = el('label', 'ui-row control-row');
    const copy = el('span', 'ui-row-copy');
    copy.append(el('span', 'ui-label', label));
    if (hint) copy.append(el('small', 'ui-hint', hint));
    const input = el('input', 'ui-switch');
    input.type = 'checkbox';
    input.role = 'switch';
    input.checked = checked;
    input.setAttribute('aria-label', label);
    input.onchange = async () => {
      const value = input.checked;
      input.disabled = true;
      try {
        await change(value);
      } catch (e) {
        input.checked = !value;
        toast(__sferaError(e.message));
      } finally {
        input.disabled = false;
      }
    };
    row.append(copy, input);
    return row;
  }
  function radio(label, name, value, checked, change) {
    const row = el('label', 'ui-row radio-row'),
      input = el('input');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    input.checked = checked;
    input.onchange = guard(() => change(value));
    row.append(input, el('span', 'ui-label', label));
    return row;
  }
  function check(label, checked, change) {
    const row = el('label', 'ui-row checkbox-row'),
      input = el('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.onchange = () => change(input.checked);
    row.append(input, el('span', 'ui-label', label));
    return row;
  }
  function slider(label, value, min, max, step, change, format = v => String(v)) {
    const box = el('div', 'ui-slider'),
      head = el('div', 'ui-slider-heading'),
      output = el('output', null, format(value)),
      input = el('input');
    head.append(el('span', null, label), output);
    input.type = 'range';
    Object.assign(input, {
      min,
      max,
      step,
      value
    });
    input.setAttribute('aria-label', label);
    input.oninput = () => {
      output.textContent = format(Number(input.value));
      change(Number(input.value));
    };
    box.append(head, input);
    return box;
  }
  function field(label, value, max, multiline = false) {
    const wrapper = el('label', 'ui-field', label),
      input = el(multiline ? 'textarea' : 'input');
    input.value = value || '';
    input.maxLength = max;
    if (multiline) input.rows = 3;
    wrapper.append(input);
    return {
      wrapper,
      input
    };
  }
  let undoPanel,undoTimer;
  function loading(label){const box=el('div','ui-loading');box.setAttribute('role','status');box.setAttribute('aria-label',label);box.append(el('span','ui-loading-label',label));for(let i=0;i<3;i++){const row=el('span','ui-skeleton-row');row.setAttribute('aria-hidden','true');box.append(row);}return box;}
  function count(value,kind='members'){
    const n=Math.max(0,Number(value)||0),locale=__sferaLocaleTag(),forms={members:['участник','участника','участников'],subscribers:['подписчик','подписчика','подписчиков']},words=forms[kind]||forms.members;
    let word;if(locale.startsWith('ru')){const category=new Intl.PluralRules('ru').select(n);word=words[{one:0,few:1,many:2,other:2}[category]];}else if(locale.startsWith('en'))word=(kind==='subscribers'?'subscriber':'member')+(n===1?'':'s');else word=__sferaText(words[2]);
    return new Intl.NumberFormat(locale).format(n)+' '+word;
  }
  function clearUndo(){clearTimeout(undoTimer);undoPanel?.remove();undoPanel=null;}
  function undo(message,restore){
    clearUndo();const uid=state.user?.id,panel=el('div','ui-undo');undoPanel=panel;panel.setAttribute('role','status');
    const dismiss=button(__sferaText('Закрыть'),clearUndo,'icon-button');dismiss.append(glyph('close'));
    const back=button(__sferaText('Отменить'),async()=>{if(state.user?.id!==uid){clearUndo();return;}clearTimeout(undoTimer);await restore();if(undoPanel===panel)clearUndo();},'ui-undo-action');back.textContent=__sferaText('Отменить');
    panel.append(el('span',null,__sferaText(message)),back,dismiss);const host=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;host.append(panel);if(host!==document.body)host.addEventListener('close',()=>{if(undoPanel===panel)document.body.append(panel);},{once:true});
    const arm=()=>{clearTimeout(undoTimer);undoTimer=setTimeout(()=>{if(undoPanel===panel)clearUndo();},8000);};
    panel.onpointerenter=panel.onfocusin=()=>clearTimeout(undoTimer);panel.onpointerleave=arm;panel.onfocusout=()=>{if(!panel.contains(document.activeElement))arm();};arm();
  }
  async function chatPreference(chat,key,value){
    if(!['archived','pinned','muted'].includes(key)||chat.system)throw Error(__sferaText('Настройка недоступна для этого чата'));
    const uid=state.user?.id,id=chat.id,previous=!!chat[key];await api('/chats/'+id,{method:'PATCH',body:{[key]:value}});if(state.user?.id!==uid)return;await refreshChats();
    if(key==='archived'||key==='pinned')undo(key==='archived'?(value?'Чат перемещён в архив':'Чат возвращён из архива'):(value?'Чат закреплён':'Чат откреплён'),async()=>{
      const latest=await api('/chats/'+id);if(!!latest[key]!==value)throw Error(__sferaText('Настройка уже изменена. Откройте чат и проверьте её.'));
      await api('/chats/'+id,{method:'PATCH',body:{[key]:previous}});if(state.user?.id===uid)await refreshChats();
    });
  }
  async function confirmAction(title, description, actionLabel = __sferaText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C"), options = {}) {
    return new Promise(resolve => {
      const opener = document.activeElement,
        d = el('dialog', 'confirm-dialog');
      d.append(el('h2', null, title), el('p', 'ui-group-hint', description));
      const actions = el('div', 'ui-actions'),
        cancel = button(__sferaText("\u041E\u0442\u043C\u0435\u043D\u0430"), () => d.close('cancel'), 'secondary'),
        ok = button(actionLabel, () => d.close('yes'), options.danger === false ? 'primary' : 'danger-button');
      cancel.textContent = __sferaText("\u041E\u0442\u043C\u0435\u043D\u0430");
      ok.textContent = actionLabel;
      actions.append(cancel, ok);
      d.append(actions);
      document.body.append(d);
      d.onclose = () => {
        resolve(d.returnValue === 'yes');
        d.remove();
        opener?.focus();
      };
      d.showModal();
      cancel.focus();
    });
  }
  return {
    el,
    glyph,
    button,
    row,
    group,
    quickActions,
    mediaControl,
    toggle,
    radio,
    check,
    slider,
    field,
    undo,
    clearUndo,
    chatPreference,
    loading,
    count,
    confirmAction
  };
})();
$$('[data-icon]').forEach(e => e.innerHTML = icon(e.dataset.icon));
