// JavaScript, public/support-ui.js, TAMOS uses the normal private conversation and its ordinary unread/read/notification flow.
'use strict';
(()=>{
 const C=UIComponents,certificates=new Map();let owner=null,refreshing=null,followUntil=0,followBaseSeq=0;
 const el=(tag,text,cls)=>C.el(tag,cls,text);
 let commandMenu=null,menuEpoch=0;
 function closeCommands(){menuEpoch++;const d=commandMenu;commandMenu=null;d?.close();d?.remove();}
 async function commands(section='home'){
  if(!state.user)return;if(commandMenu&&!commandMenu.open){commandMenu.remove();commandMenu=null;}const uid=state.user.id,ticket=++menuEpoch;
  if(!commandMenu){const d=C.el('dialog','tamos-command-menu');commandMenu=d;d.setAttribute('aria-label','Меню TAMOS');document.body.append(d);d.onclose=()=>{d.remove();if(commandMenu===d){menuEpoch++;commandMenu=null;}};d.showModal();}
  const d=commandMenu,head=C.el('header','group-toolbar'),body=C.el('div','command-menu-body');
  const back=C.button('Назад',()=>commands(),'icon-button');back.append(C.glyph('back'));back.disabled=section==='home';
  const close=C.button('Закрыть меню TAMOS',closeCommands,'icon-button');close.append(C.glyph('close'));
  head.append(back,C.el('h2',null,__sferaText({home:'TAMOS',support:'Поддержка',requests:'Заявки',updates:'Обновления'}[section]||'TAMOS')),close);d.replaceChildren(head,body);
  const action=(label,ic,fn,hint)=>C.row({label:__sferaText(label),icon:ic,action:fn,hint:hint&&__sferaText(hint)});
  const prefill=value=>{closeCommands();return run(value,true);};
  if(section==='home'){body.append(action('Поддержка','chat',()=>commands('support'),'Вопрос, жалоба или подтверждение сообщества'),action('Безопасность','shield',()=>{closeCommands();return sferaUI.openSettings('security');},'События и входы в аккаунт'),action('Заявки','file',()=>commands('requests'),'Ваши обращения и ответы'),action('Обновления','bell',()=>commands('updates'),'Официальные сообщения TAMOS'));return;}
  if(section==='support'){body.append(C.el('p','ui-group-hint','Обращение видно только вам и администрации. Текст можно проверить перед отправкой.'),action('Задать вопрос','chat',()=>prefill('/вопрос ')),action('Подать жалобу','shield',()=>prefill('/жалоба ')),action('Получить галочку','check',()=>prefill('/галочка @'),'Укажите адрес своей группы или канала'));return;}
  body.setAttribute('aria-busy','true');body.append(C.el('p','ui-group-hint',__sferaText('Загрузка…')));
  try{const rows=await api(section==='requests'?'/support/threads':'/support/announcements');if(commandMenu!==d||state.user?.id!==uid||ticket!==menuEpoch)return;body.replaceChildren();
   if(!rows.length)body.append(C.el('p','ui-group-hint',__sferaText(section==='requests'?'Обращений пока нет.':'Обновлений пока нет.')));
   for(const row of rows){if(section==='requests')body.append(C.row({label:row.subject,icon:'chat',action:()=>{closeCommands();return run('/обращение '+row.id);},hint:__sferaText({open:'Открыто',waiting:'Ждёт ответа',resolved:'Решено',rejected:'Отклонено'}[row.status]||row.status)}));
    else{const card=C.el('article','command-update');card.append(C.el('h3',null,row.title),C.el('p',null,row.text),C.el('time',null,new Date(row.created).toLocaleDateString(__sferaLocaleTag())));body.append(card);}}
  }catch(e){if(commandMenu===d&&state.user?.id===uid&&ticket===menuEpoch){body.replaceChildren(C.el('p','ui-group-hint',__sferaError(e.message)),action('Повторить','download',()=>commands(section)));}}
  finally{if(commandMenu===d)body.removeAttribute('aria-busy');}
 }
 const follow=()=>{if(state.chats.find(c=>c.id===state.active)?.system){followUntil=Date.now()+20000;followBaseSeq=Math.max(0,...state.messages.map(m=>m.seq||0));}};document.querySelector('#composer').addEventListener('submit',follow,true);document.querySelector('#message-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&(sferaUI.device.enterSend||e.ctrlKey||e.metaKey))follow();},true);document.querySelector('#message-list').addEventListener('pointerdown',()=>followUntil=0);
 function decorateMessages(){const c=state.chats?.find(c=>c.id===state.active),system=!!c?.system;document.querySelector('#app')?.classList.toggle('tamos-conversation',system);document.querySelector('#tamos-system-entry')?.remove();document.querySelector('.security-hint')?.remove();
  for(const node of document.querySelectorAll('[data-message]')){const message=state.messages?.find(m=>m.id===node.dataset.message),meta=message?.system;
   if(meta){const body=node.querySelector('.message-text');if(body&&!body.dataset.systemFormatted){body.dataset.systemFormatted='1';for(const child of body.childNodes){if(child.nodeType===Node.TEXT_NODE)child.textContent=child.textContent.replace(/Sfera (Browser|Desktop|Android)/g,'TAMOS $1').replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g,value=>{const date=new Date(value);return Number.isNaN(+date)?value:date.toLocaleString(__sferaLocaleTag());});}}}
   if(!meta?.actions?.length||node.querySelector('.tamos-actions'))continue;const actions=C.el('div','tamos-actions');for(const item of meta.actions){if(item.action==='admin-panel'){if(state.user?.tamosAdministrator){const b=C.button(item.label,()=>window.tamosAdmin.open(),'secondary');b.textContent=item.label;actions.append(b);}continue;}if(typeof item.command!=='string'||item.command.length>12000)continue;const b=C.button(item.label,guard(()=>run(item.command,item.prefill)),'secondary');b.textContent=item.label;actions.append(b);}node.querySelector('.message-bubble')?.append(actions);}
  let bar=document.querySelector('#tamos-command-bar');if(system&&!bar){bar=C.el('div','tamos-command-bar');bar.id='tamos-command-bar';const menu=C.button('Команды',()=>commands(),'secondary');menu.append(C.glyph('menu'),document.createTextNode(__sferaText('Команды')));bar.append(menu);if(state.user?.tamosAdministrator){const admin=C.button('Администрация',()=>window.tamosAdmin.open(),'secondary');admin.textContent=__sferaText('Администрация');bar.append(admin);}document.querySelector('#composer')?.before(bar);}if(bar)bar.hidden=!system;
  if(system&&followUntil>Date.now()){const box=document.querySelector('#message-list'),cid=state.active,last=state.messages.at(-1),done=last?.system?.kind==='command-reply'&&last.seq>followBaseSeq;box.scrollTop=box.scrollHeight;requestAnimationFrame(()=>{if(state.active===cid&&followUntil>Date.now()){box.scrollTop=box.scrollHeight;if(done)followUntil=0;}});}
  if(system){const text=document.querySelector('#chat-subtitle');if(text)text.textContent='Системный чат';if(window.sferaNetwork?.strict()){document.querySelector('#composer').hidden=true;document.querySelector('#composer-status').textContent='Команды TAMOS доступны в серверном режиме';}}
 }
 async function run(command,prefill=false){if(window.sferaNetwork?.strict())throw Error('Команды TAMOS доступны в серверном режиме');const input=document.querySelector('#message-input');if(!state.chats.find(c=>c.id===state.active)?.system)await open();if(input.value.trim()&&input.value!==command){input.focus();throw Error('Сначала отправьте или очистите текущий черновик');}input.value=command;input.dispatchEvent(new Event('input',{bubbles:true}));if(prefill){input.focus();return;}document.querySelector('#composer').requestSubmit();}
 async function open(section,id){if(!state.user)return;if(window.sferaNetwork?.strict())throw Error('Системный чат TAMOS доступен в серверном режиме');const value=await api('/system/inbox');await refreshChats();await selectChat(value.id);if(section==='security')await run('/безопасность');else if(section==='thread'&&id)await run('/обращение '+id);}
 async function refresh(){document.querySelector('.security-hint')?.remove();document.querySelector('#tamos-system-entry')?.remove();if(!state.user)return;if(owner!==state.user.id){owner=state.user.id;certificates.clear();}if(refreshing)return refreshing;const uid=owner;refreshing=(async()=>{if(!window.sferaNetwork?.strict()&&!state.chats.some(c=>c.system)){await api('/system/inbox');if(state.user?.id!==uid)return;await refreshChats();}await checkBadges();decorateMessages();})().finally(()=>refreshing=null);return refreshing;}
 function reset(){closeCommands();owner=null;certificates.clear();validations.clear();names.clear();searchHosts.clear();proofResults=new WeakMap();document.querySelector('.security-hint')?.remove();document.querySelector('#tamos-command-bar')?.remove();document.querySelector('#app')?.classList.remove('tamos-conversation');}
 let keyPromise,keySource,proofResults=new WeakMap();const names=new Map(),searchHosts=new Map(),validations=new Map();
 function badge(){const s=el('span',null,'tamos-official-badge');s.title='Подтверждено администрацией TAMOS';s.setAttribute('role','img');s.setAttribute('aria-label',s.title);s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="verified-seal" d="m12 1.8 2.7 1.9 3.3.1 1.1 3.1 2.6 2-.8 3.1.8 3.1-2.6 2-1.1 3.1-3.3.1-2.7 1.9-2.7-1.9-3.3-.1-1.1-3.1-2.6-2 .8-3.1-.8-3.1 2.6-2 1.1-3.1 3.3-.1Z"/><path class="verified-tick" d="m7.6 12 2.9 2.9 5.9-6"/></svg>';return s;}
 const kindOf=c=>c.kind||c.type;
 async function checkBadges(chats=state.chats||[]){const key=window.TamosSupportKey,uid=state.user?.id,authEpoch=state.authEpoch;if(!key||!uid)return false;if(keySource!==key){keySource=key;keyPromise=crypto.subtle.importKey('spki',Uint8Array.from(atob(key),c=>c.charCodeAt(0)),{name:'Ed25519'},false,['verify']);}let changed=false;
  for(const chat of chats){const proof=chat.verification,prior=certificates.get(chat.id),kind=kindOf(chat),ticket=Symbol();validations.set(chat.id,ticket);let valid=false,until=0;
   try{const bytes=Uint8Array.from(atob(proof.payload),c=>c.charCodeAt(0)),value=JSON.parse(new TextDecoder().decode(bytes));
    if(value.version!==1||value.issuer!=='TAMOS'||value.chat!==chat.id||value.owner!==chat.owner||!['group','channel'].includes(value.kind)||value.kind!==kind||![value.issued,value.checked,value.expires].every(Number.isSafeInteger)||value.expires<=Date.now()||value.checked>Date.now()+60000||value.expires<=value.checked||value.expires-value.checked>86400000)throw Error('Invalid attestation');
    valid=prior?.valid&&prior.payload===proof.payload&&prior.signature===proof.signature&&prior.key===key&&prior.boundOwner===chat.owner&&prior.kind===kind||await crypto.subtle.verify('Ed25519',await keyPromise,Uint8Array.from(atob(proof.signature),c=>c.charCodeAt(0)),bytes);until=valid?value.expires:0;
   }catch{}if(state.user?.id!==uid||state.authEpoch!==authEpoch)return false;proofResults.set(chat,{valid,until,payload:proof?.payload,signature:proof?.signature,key});if(validations.get(chat.id)!==ticket)continue;
   certificates.set(chat.id,{valid,until,payload:proof?.payload,signature:proof?.signature,key,boundOwner:chat.owner,kind});if(prior?.valid!==valid||prior?.payload!==proof?.payload)changed=true;
  }decorate();return changed;
 }
 function verified(id){const v=certificates.get(id);return !!v?.valid&&v.until>Date.now();}
 function paint(host,chat,context='compact'){if(!host)return;const result=proofResults.get(chat),label=chat.title||chat.name||'',valid=verified(chat.id)&&!!result?.valid&&result.until>Date.now()&&result.payload===chat.verification?.payload&&result.signature===chat.verification?.signature&&result.key===window.TamosSupportKey&&certificates.get(chat.id)?.boundOwner===chat.owner&&certificates.get(chat.id)?.kind===kindOf(chat);host.classList.add('tamos-verified-title');
  if(host.dataset.titleLabel!==label||host.dataset.verified!==String(valid)||host.dataset.verifiedContext!==context||!host.querySelector(':scope > .verified-title-text')){
   const text=el('span',null,'verified-title-text');
   if(context==='profile'&&valid){const parts=label.match(/^(.*\s)(\S+)$/us),tail=el('span',null,'verified-title-tail');if(parts)text.append(document.createTextNode(parts[1]));tail.append(el('span',parts?parts[2]:label,'verified-tail-text'),badge());text.append(tail);host.replaceChildren(text);}
   else{text.textContent=label;host.replaceChildren(text);if(valid)host.append(badge());}
   host.dataset.titleLabel=label;host.dataset.verified=String(valid);host.dataset.verifiedContext=context;
  }
 }
 function title(chat,context='compact'){const host=el('span');paint(host,chat,context);names.set(host,{chat,context});void checkBadges([chat]).catch(()=>{});return host;}
 function decorate(){const chats=new Map(state.chats.map(c=>[c.id,c]));for(const row of document.querySelectorAll('.chat-card[data-chat]')){const chat=chats.get(row.dataset.chat);if(chat)paint(row.querySelector('.chat-card-top strong'),chat);}
  const chat=state.chats.find(c=>c.id===state.active);if(chat)paint(document.querySelector('#chat-title'),chat,'header');
  for(const [host,data]of names){if(host.isConnected)paint(host,data.chat,data.context);else names.delete(host);}
  for(const [host,chat]of searchHosts){if(host.isConnected)paint(host,chat);else searchHosts.delete(host);}
 }
 async function decorateSearch(chats,container){for(let i=0;i<chats.length;i++){const chat=chats[i],row=container.children[i],host=row?.querySelector('.directory-main-text strong,.ui-label');if(host&&['group','channel'].includes(kindOf(chat))){searchHosts.set(host,chat);paint(host,chat);}}await checkBadges(chats.filter(c=>['group','channel'].includes(kindOf(c))));}

 const decorateBadges=decorate;decorate=()=>{decorateBadges();decorateMessages();window.tamosAgents?.decorate();};
 // Chat refreshes replace objects; revalidate those exact objects before repainting their badges.
 let badgeCheckQueued=false;
 function afterRender(){decorate();if(badgeCheckQueued)return;badgeCheckQueued=true;queueMicrotask(()=>{badgeCheckQueued=false;void checkBadges().catch(()=>{});});}
 const previousChats=renderChats,previousHeader=renderHeader;
 renderChats=function(...args){const result=previousChats(...args);afterRender();return result;};
 renderHeader=function(...args){const result=previousHeader(...args);afterRender();return result;};
 window.tamosSupport={open,refresh,decorate,decorateMessages,verified,reset,decorateSearch,title,run,commands};setInterval(()=>void refresh().catch(()=>{}),15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh().catch(()=>{});});window.addEventListener('sfera-network-change',()=>decorateMessages());void refresh().catch(()=>{});
})();
