// JavaScript, public/admin-ui.js, platform moderation on immutable account and community IDs.
'use strict';
(()=>{
 const C=UIComponents,labels={open:'Новое',waiting:'Ждёт ответа',resolved:'Решено',rejected:'Отклонено'};
 let panel,body,heading,tabs,owner,token,generation=0,currentTab='badges',pending=null,opener;
 const el=(tag,text,cls)=>C.el(tag,cls,text),date=n=>n?new Date(n).toLocaleString(__sferaLocaleTag()):'—';
 const live=()=>panel?.open&&state.user?.id===owner&&state.token===token&&!window.sferaNetwork?.strict();
 async function request(url,params){if(!live())throw Error('Сеанс изменился. Откройте панель заново');const value=await api('/support'+url,params);if(!live())throw Error('Сеанс изменился');return value;}
 function close(){generation++;pending=null;panel?.close();body?.replaceChildren();opener?.focus?.({preventScroll:true});}
 function button(label,action,cls='secondary'){const b=C.button(label,action,cls);b.textContent=label;return b;}
 function info(text){return el('p',text,'admin-hint');}
 function ids(rows){const box=el('details',null,'admin-identifiers');box.append(el('summary','Идентификаторы'));for(const [name,value]of rows){box.append(el('small',name),el('code',value));}return box;}
 function status(value){const node=el('p',value,'admin-feedback');node.setAttribute('role','status');return node;}
 async function view(tab){if(!live())return;currentTab=tab;const ticket=++generation;pending=null;
  for(const b of tabs.children)b.setAttribute('aria-selected',String(b.dataset.tab===tab));
  body.replaceChildren(info('Загрузка…'));body.setAttribute('aria-busy','true');
  try{if(tab==='badges')await communities(ticket);else if(tab==='requests')await threads(ticket);else await audit(ticket);}
  catch(e){if(live()&&ticket===generation)body.replaceChildren(info(e.message),button('Повторить',()=>view(tab)));}
  finally{if(ticket===generation)body.removeAttribute('aria-busy');}
 }
 async function communities(ticket){
  const form=el('form',null,'admin-search'),input=el('input'),filter=el('select'),results=el('div',null,'admin-results');
  input.type='search';input.placeholder='Название, @адрес или ID';input.setAttribute('aria-label','Найти группу или канал');input.maxLength=160;
  filter.setAttribute('aria-label','Статус подтверждения');for(const [v,t]of [['all','Все'],['verified','С галочкой'],['unverified','Без галочки']]){const o=el('option',t);o.value=v;filter.append(o);}
  const search=button('Найти',()=>load()),more=button('Показать ещё',()=>load(true));more.hidden=true;form.append(input,filter,search);form.onsubmit=e=>{e.preventDefault();void guard(()=>load())();};
  let cursor=null,loading=false,queryVersion=0;
  async function load(append=false){if(loading)return;loading=true;search.disabled=true;more.disabled=true;const seq=++queryVersion;
   try{const data=await request('/admin/communities?q='+encodeURIComponent(input.value.trim())+'&status='+filter.value+(append&&cursor?'&after='+cursor:''));if(ticket!==generation||seq!==queryVersion)return;
    if(!append)results.replaceChildren();for(const item of data.items){const row=C.row({label:item.title,icon:item.kind==='channel'?'channel':'users',hint:(item.kind==='channel'?'Канал':'Группа')+' · '+(item.slug?'@'+item.slug:'Частная')+' · '+(item.owner_username?'@'+item.owner_username:item.owner_name),value:item.verified?'Подтверждено':'Без галочки',action:()=>detail(item.id)});row.dataset.community=item.id;results.append(row);}
    if(!data.items.length&&!append)results.append(info('Ничего не найдено. Проверьте название, адрес или полный ID.'));cursor=data.next;more.hidden=!cursor;
   }catch(e){if(ticket===generation&&!append)results.replaceChildren(info(e.message));throw e;}finally{loading=false;search.disabled=false;more.disabled=false;}
  }
  if(ticket!==generation)return;body.replaceChildren(info('Официальное подтверждение выдаёт администрация TAMOS. Владелец сообщества не получает права администратора мессенджера.'),form,results,more);await load();
 }
 async function detail(id){const ticket=++generation;pending=null;body.replaceChildren(info('Загрузка карточки…'));let item;
  try{item=await request('/admin/communities/'+id);}catch(e){if(ticket===generation)body.replaceChildren(info(e.message),button('К списку',()=>view('badges')));return;}
  if(ticket!==generation)return;
  const reason=C.field('Основание решения','',2000,true),feedback=status(''),actions=el('div',null,'admin-actions');
  reason.input.id='admin-verification-reason';reason.input.required=true;
  const decision=button(item.verified?'Снять галочку':'Выдать галочку',async()=>{
   const data={chat:item.id,owner:item.owner,revision:item.revision,action:item.verified?'revoke':'verify',reason:reason.input.value.trim()};if(!data.reason)return;
   if(!await C.confirmAction(item.verified?'Снять подтверждение?':'Подтвердить сообщество?',item.title+'\nВладелец: '+(item.owner_username?'@'+item.owner_username:item.owner_name)+'\n'+data.reason,item.verified?'Снять галочку':'Выдать галочку',{danger:item.verified}))return;
   if(!live()||ticket!==generation)return;
   const fingerprint=JSON.stringify(data);if(!pending||pending.fingerprint!==fingerprint)pending={fingerprint,id:crypto.randomUUID()};
   try{const result=await request('/admin/verifications',{method:'POST',body:{...data,client_id:pending.id}});if(ticket!==generation)return;pending=null;await refreshChats();if(!live()||ticket!==generation)return;await tamosSupport.refresh();await detail(result.entity.id);body.prepend(status(result.entity.verified?'Галочка выдана. Решение сохранено в журнале.':'Галочка снята. Решение сохранено в журнале.'));}
   catch(e){if(ticket===generation)feedback.textContent=e.message+' Если результат неизвестен, повторите с тем же основанием или обновите карточку.';}
  },item.verified?'danger':'primary');decision.disabled=true;reason.input.addEventListener('input',()=>{decision.disabled=!reason.input.value.trim();});
  actions.append(decision,button('Обновить карточку',()=>detail(id)));
  body.replaceChildren(button('К списку',()=>view('badges')),el('h3',item.title),info((item.kind==='channel'?'Канал':'Группа')+' · '+(item.slug?'@'+item.slug:'Частное сообщество')),C.group('Официальное подтверждение',[info(item.verified?'Подтверждено администрацией TAMOS':'Галочка не выдана'),info('Владелец: '+item.owner_name+(item.owner_username?' · @'+item.owner_username:'')),ids([['ID сообщества',item.id],['ID владельца',item.owner]]),...(item.reason?[info('Последнее основание: '+item.reason)]:[]),reason.wrapper,actions,feedback], 'Перед выдачей независимо проверьте принадлежность сообщества. Название и username сами по себе не подтверждают владельца.'));
 }
 async function threads(ticket){const rows=await request('/threads?admin=1');if(ticket!==generation)return;const list=el('div',null,'admin-results');for(const t of rows)list.append(C.row({label:t.subject,icon:t.kind==='verification'?'shield':'chat',hint:(t.owner_username?'@'+t.owner_username:t.owner_name)+' · '+date(t.updated),value:labels[t.status]||t.status,action:()=>thread(t.id)}));body.replaceChildren(info('Личные обращения видны автору и администрации.'),list);if(!rows.length)list.append(info('Обращений пока нет.'));}
 async function thread(id){const ticket=++generation;const t=await request('/threads/'+id);if(ticket!==generation)return;const messages=el('div',null,'admin-thread');for(const m of t.messages){const article=el('article');article.append(el('strong',m.administrator?'Администрация':'Автор'),el('small',date(m.created)),el('p',m.text));messages.append(article);}
  const feedback=status(''),response=C.field('Ответ или основание решения','',2000,true),actions=el('div',null,'admin-actions');
  const perform=async action=>{const text=response.input.value.trim();if(!text)throw Error('Введите ответ или основание решения');if(action!=='reply'&&!await C.confirmAction('Сохранить решение?',t.subject+'\n'+text,'Сохранить'))return;if(ticket!==generation)return;
   try{await request('/threads/'+id+(action==='reply'?'/messages':'/decision'),{method:'POST',body:action==='reply'?{text,client_id:crypto.randomUUID()}:{action,reason:text}});if(ticket===generation)await thread(id);}catch(e){if(ticket===generation)feedback.textContent=e.message;}
  };
  if(!['resolved','rejected'].includes(t.status))for(const [action,label]of [['reply','Ответить'],['resolve','Закрыть обращение'],['reject','Отклонить']])actions.append(button(label,()=>perform(action),action==='reply'?'primary':'secondary'));
  body.replaceChildren(button('К обращениям',()=>view('requests')),el('h3',t.subject),info(labels[t.status]||t.status),ids([['ID обращения',t.id],['ID автора',t.owner]]),messages);
  if(t.entity)body.append(button('Открыть карточку сообщества',()=>detail(t.entity)));
  if(!['resolved','rejected'].includes(t.status))body.append(response.wrapper,actions,feedback);
 }
 async function audit(ticket){const rows=await request('/audit');if(ticket!==generation)return;const list=el('div',null,'admin-thread'),names={verify:'Выдана галочка',revoke:'Галочка снята',resolve:'Обращение закрыто',reject:'Обращение отклонено',announce:'Объявление опубликовано','bot-designation':'Назначен бот'};for(const row of rows){const article=el('article');article.append(el('strong',names[row.action]||row.action),el('small',date(row.created)),el('p',row.reason),ids([['ID администратора',row.actor],['ID объекта',row.subject]]));list.append(article);}body.replaceChildren(info('Последние 100 действий администрации. ID сохраняются независимо от смены никнейма.'),list);if(!rows.length)list.append(info('Действий пока нет.'));}
 async function open(){if(!state.user||window.sferaNetwork?.strict())throw Error('Администрация доступна в серверном режиме');
  if(panel?.open)return;opener=document.activeElement;owner=state.user.id;token=state.token;
  if(!panel){panel=el('dialog',null,'tamos-admin');panel.setAttribute('aria-labelledby','tamos-admin-title');const head=el('header',null,'admin-header'),back=button('Закрыть администрацию',close,'icon-button');back.innerHTML=icon('back');heading=el('h2','Администрация');heading.id='tamos-admin-title';head.append(back,heading);tabs=el('nav',null,'admin-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Раздел администрации');for(const[id,label]of [['badges','Галочки'],['requests','Обращения'],['audit','Журнал']]){const b=button(label,()=>view(id));b.dataset.tab=id;b.setAttribute('role','tab');tabs.append(b);}body=el('section',null,'admin-body');panel.append(head,tabs,body);panel.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(panel);}
  body.replaceChildren(info('Проверка доступа…'));panel.showModal();try{const access=await request('');if(!access.administrator){close();throw Error('Доступно только администрации TAMOS');}await view('badges');}catch(e){if(live())body.replaceChildren(info(e.message),button('Повторить',async()=>{close();await open();}));throw e;}
 }
 window.tamosAdmin={open,close};setInterval(()=>{if(panel?.open&&!live())close();},500);
})();
