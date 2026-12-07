// JavaScript, community-create.js, owner-first group/channel creation and a shared avatar picker.
'use strict';
window.tamosCreate = (() => {
  const C = UIComponents, text = s => __sferaText(s), el = C.el;
  let current = null, opening = false, photoDialog = null;
  const button = (label, run, cls = 'icon-button', glyph) => {
    const b = C.button(text(label), run, cls);
    if (glyph) b.innerHTML = icon(glyph); else b.textContent = text(label);
    return b;
  };
  const live = c => c.photoOnly ? state.user?.id===c.uid&&c.isPhotoActive() : current === c && state.user?.id === c.uid;
  const draftKey = c => c.uid + ':community-create:' + c.kind;
  function save(c) {
    const value = {model:{...c.model},attempt:c.attempt,created:c.created,step:c.step};
    c.saved = (c.saved || Promise.resolve()).catch(() => {}).then(() => localStore.put(draftKey(c), value));
    return c.saved;
  }
  function changed(c) { if(c.photoOnly){c.onPhotoChanged();return;}c.error.textContent = ''; void save(c).catch(e => {if(live(c)) c.error.textContent = text('Не удалось сохранить черновик: ') + e.message;}); }
  async function request(c, route, body) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
    try { const result = await api(route, {method:body ? 'POST' : 'GET',body,signal:controller.signal}); if(!live(c)) throw Error(text('Аккаунт изменился')); return result; }
    finally { clearTimeout(timer); }
  }
  function close(c, persist = true) {
    if (current !== c) return;
    if (persist) void save(c).catch(() => {});
    c.sequence++; clearTimeout(c.searchTimer); clearTimeout(c.addressTimer); c.searchAbort?.abort();
    photoDialog?.close(); photoDialog = null;
    current = null; c.dialog.close(); c.dialog.remove();
    window.sferaMotion?.restoreFocus(c.opener);
  }
  async function finish(c) {
    if(!live(c) || c.busy) return;
    const id = c.created; close(c, false);
    await c.saved?.catch(() => {}); await localStore.remove(draftKey(c));
    await refreshChats(); if(state.user?.id === c.uid) await selectChat(id);
  }
  function back() {
    const c = current; if(!c) return false;
    if(photoDialog?.open) {photoDialog.close();return true;}
    if(c.busy) return true;
    if(c.created) {void finish(c).catch(e => toast(e.message));return true;}
    if(c.step > 1) {c.step--; render(c,true);changed(c);} else close(c);
    return true;
  }
  const previousBack = sferaComposer.back;
  sferaComposer.back = () => back() || previousBack();
  function field(label, value, max, multiline, update) {
    const wrapper=el('label',multiline?'create-description':'create-title-field'), input=el(multiline?'textarea':'input');
    wrapper.append(el('span',null,text(label)),input);input.value=value;input.maxLength=max;input.setAttribute('aria-label',text(label));
    input.autocomplete='off';input.oninput=()=>update(input.value);return {wrapper,input};
  }
  function header(c, title, label, glyph, run) {
    const h=el('header'),next=button(label,run,'primary create-next');next.id='community-next';
    h.append(button('Назад',back,'icon-button','back'),el('h2',null,text(title)),next);
    return {node:h,next};
  }
  function render(c, reverse = false) {
    if(!live(c)) return;
    c.sequence++; clearTimeout(c.searchTimer); clearTimeout(c.addressTimer);c.searchAbort?.abort();
    window.sferaMotion?.cancel(c.dialog);
    const body=el('div','create-content'),error=el('p','create-error');error.setAttribute('role','alert');c.error=error;
    const group=c.kind==='group', h=header(c,c.step===1?(group?'Новая группа':'Новый канал'):c.step===2?(group?'Тип группы':'Тип канала'):(group?'Добавить участников':'Добавить подписчиков'),c.step===1?'Далее':c.step===2?'Создать':'Готово',c.step===1?'chevron':'check',()=>c.step===1?nextDetails(c):c.step===2?create(c):invite(c));
    c.next=h.next; c.next.hidden=c.step===3; c.body=body; c.screen=el('div','community-create-screen');c.screen.append(h.node,body,error);c.dialog.replaceChildren(c.screen);
    c.dialog.dataset.step=String(c.step);
    if(c.step===1) details(c); else if(c.step===2) privacy(c); else members(c);
    if(c.busy) setBusy(c,true);
    if(c.dialog.open)void window.sferaMotion?.swap(c.dialog,()=>{},reverse);
  }
  function details(c) {
    const model=c.model,group=c.kind==='group', row=el('div','create-identity'),photo=button(model.avatar?'Изменить фото':'Добавить фото',()=>pickAvatar(c,photo),'create-photo');photo.id='community-avatar';
    const draw=()=>{photo.innerHTML=model.avatar?'<img alt="" src="'+esc(model.avatar)+'"><span class="create-photo-edit">'+icon('camera')+'</span>':icon('camera');photo.setAttribute('aria-label',text(model.avatar?'Изменить фото':'Добавить фото'));};draw();photo.redraw=draw;
    const name=field(group?'Название группы':'Название канала',model.title,100,false,value=>{model.title=value;c.next.disabled=!value.trim();changed(c);});name.input.id='community-title';
    const description=field('Описание (необязательно)',model.description,500,true,value=>{model.description=value;changed(c);});description.input.id='community-description';
    row.append(photo,name.wrapper);c.body.append(row,description.wrapper,el('p','create-hint',text(group?'Участников можно добавить после создания группы.':'Публикуйте сообщения, фото и видео для подписчиков. Пригласить их можно после создания канала.')));
    c.next.disabled=!model.title.trim();
    if(c.attempt) pending(c);
  }
  function nextDetails(c) {if(!live(c)||c.busy)return;if(!c.model.title.trim())return document.querySelector('#community-title')?.focus();c.step=2;render(c);changed(c);}
  function privacy(c) {
    const group=c.kind==='group',body=c.body,model=c.model;
    body.append(el('h3','create-section-title',text(group?'Тип группы':'Тип канала')));
    const address=el('section','create-address'),label=el('label'),input=el('input'),status=el('p','create-address-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    input.id='community-address';input.value=model.slug;input.maxLength=32;input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label',text('Публичный адрес'));label.append(el('span',null,'@'),input);address.append(label,status);
    let valid=false;const sequence=c.sequence;
    const check=()=>{
      clearTimeout(c.addressTimer);valid=false;c.next.disabled=model.visibility==='public';
      address.hidden=model.visibility!=='public';status.removeAttribute('data-valid');
      if(model.visibility!=='public')return;
      const slug=model.slug;
      if(!/^[a-z][a-z0-9_]{3,30}[a-z0-9]$/i.test(slug)){status.textContent=text('5–32 символа: латинские буквы, цифры и _. Начните с буквы, закончите буквой или цифрой.');return;}
      status.textContent=text('Проверка адреса…');
      c.addressTimer=setTimeout(async()=>{
        try{const result=await request(c,'/usernames/check?kind=community&q='+encodeURIComponent(slug));if(!live(c)||c.sequence!==sequence||model.slug!==slug||model.visibility!=='public')return;
          valid=result.valid&&result.available;status.dataset.valid=String(valid);status.textContent=text(valid?'Этот адрес свободен':'Этот адрес уже занят');c.next.disabled=!valid;
        }catch(e){if(live(c)&&c.sequence===sequence){status.textContent=text('Не удалось проверить адрес. Повторите проверку.');status.dataset.valid='false';}}
      },250);
    };
    for(const [value,title,hint] of [['public',group?'Публичная группа':'Публичный канал',group?'Группу можно найти через поиск и вступить в неё.':'Канал можно найти через поиск и подписаться.'],['private',group?'Частная группа':'Частный канал','Доступ получают только добавленные участники.']]){
      const choice=el('label','create-choice'),radio=el('input'),copy=el('span');radio.type='radio';radio.name='community-visibility';radio.value=value;radio.checked=model.visibility===value;copy.append(el('strong',null,text(title)),el('small',null,text(hint)));choice.append(radio,copy);radio.onchange=()=>{model.visibility=value;check();changed(c);};body.append(choice);
    }
    input.oninput=()=>{model.slug=input.value.trim().replace(/^@/,'').toLowerCase();check();changed(c);};
    body.append(el('h3','create-section-title',text('Публичный адрес')),address,el('p','create-hint',text('Адрес уникален в TAMOS. Ссылки на внешний сайт не требуются.')));
    const retry=button('Повторить проверку',check,'secondary create-retry');body.append(retry);retry.hidden=model.visibility!=='public';body.addEventListener('change',()=>retry.hidden=model.visibility!=='public');
    check();c.validate=()=>model.visibility==='private'||valid;
    if(c.attempt) pending(c);
  }
  function pending(c) {
    const hint=el('p','create-state',text('Подтверждение создания ещё не получено. Повторите запрос: второй чат не создастся.'));
    c.body.prepend(hint);for(const node of c.body.querySelectorAll('input,textarea,button'))node.disabled=true;
    c.next.disabled=false;c.next.setAttribute('aria-label',text('Повторить создание'));c.next.textContent=text('Повторить');c.next.onclick=()=>void create(c);
  }
  function setBusy(c,value) {
    c.busy=value;c.dialog.setAttribute('aria-busy',String(value));
    for(const node of c.dialog.querySelectorAll('button,input,textarea'))node.disabled=value;
  }
  async function create(c) {
    if(!live(c)||c.busy||(!c.attempt&&!c.validate?.()))return;
    const attempt=c.attempt||{...c.model,title:c.model.title.trim(),members:[],client_id:crypto.randomUUID()};
    c.attempt=attempt;setBusy(c,true);c.error.textContent='';
    const progress=el('p','create-state',text('Создание…'));progress.setAttribute('role','status');c.body.prepend(progress);
    try{
      await save(c);const chat=await request(c,'/chats',attempt);c.created=chat.id;c.attempt=null;c.step=3;await save(c);
      setBusy(c,false);render(c);void refreshChats().catch(()=>{});
    }catch(e){
      if(!live(c))return;
      if(e.status>=400&&e.status<500&&![408,429].includes(e.status))c.attempt=null;
      setBusy(c,false);render(c);c.error.textContent=c.attempt?text('Нет подтверждения от сервера. Нажмите «Повторить», чтобы безопасно повторить запрос.'):__sferaError(e.message);void save(c).catch(()=>{});
    }
  }
  function members(c) {
    const group=c.kind==='group',search=el('input'),wrap=el('label','create-members-search'),chips=el('div','create-selected'),results=el('div'),footer=el('footer');search.type='search';search.placeholder=text('Поиск по имени или @username');search.setAttribute('aria-label',text(group?'Поиск участников':'Поиск подписчиков'));search.id='community-member-search';wrap.append(search);c.selected ||= new Map();
    c.body.append(el('p','create-hint',text(group?'Группа создана. Добавьте участников сейчас или сделайте это позже в профиле группы.':'Канал создан. Добавьте подписчиков сейчас или сделайте это позже в профиле канала.')),wrap,chips,results);
    const add=button('Готово',()=>invite(c),'primary');add.id='community-add-members';footer.append(add);c.screen.append(footer);
    const renderSelected=()=>{chips.replaceChildren(...[...c.selected.values()].map(u=>button(u.name+' ×',()=>{c.selected.delete(u.id);renderSelected();renderRows(c.found||[]);},'secondary')));add.disabled=false;add.textContent=text('Готово')+(c.selected.size?' · '+c.selected.size:'');add.setAttribute('aria-label',text('Готово'));c.next.setAttribute('aria-label',text('Готово'));};
    const renderRows=rows=>{
      c.found=rows;results.replaceChildren();if(!rows.length){results.append(el('p','create-hint',text('Ничего не найдено')));return;}
      for(const u of rows){if(u.id===c.uid||u.blocked)continue;const row=button(u.name,()=>{c.selected.has(u.id)?c.selected.delete(u.id):c.selected.set(u.id,u);renderSelected();renderRows(rows);},'create-member'),copy=el('span','create-member-copy'),mark=el('span','create-member-check');
        row.setAttribute('aria-pressed',String(c.selected.has(u.id)));row.dataset.user=u.id;row.innerHTML=avatar(u.name,null,u.online,u.avatar);copy.append(el('strong',null,u.name),el('small',null,u.username?'@'+u.username:''));if(c.selected.has(u.id))mark.innerHTML=icon('check');row.append(copy,mark);results.append(row);}
    };
    const sequence=c.sequence;let queryId=0;
    const load=()=>{const id=++queryId;clearTimeout(c.searchTimer);results.replaceChildren(el('p','create-hint',text('Загрузка…')));c.searchTimer=setTimeout(async()=>{try{const q=search.value.trim(),rows=await request(c,q?'/users?q='+encodeURIComponent(q):'/contacts');if(live(c)&&c.sequence===sequence&&id===queryId)renderRows(rows);}catch(e){if(live(c)&&c.sequence===sequence&&id===queryId){results.replaceChildren(button('Повторить загрузку',load,'secondary create-retry'));c.error.textContent=__sferaError(e.message);}}},search.value?200:0);};
    search.oninput=load;renderSelected();load();
  }
  async function invite(c) {
    if(!live(c)||c.busy)return;if(!c.selected?.size)return finish(c);
    setBusy(c,true);const failed=[];
    for(const [id,u] of [...c.selected]){try{await request(c,'/chats/'+c.created+'/members',{id});c.selected.delete(id);}catch(e){failed.push(u.name+': '+__sferaError(e.message));if(!live(c))return;}}
    setBusy(c,false);if(failed.length){render(c);c.error.textContent=failed.join('\n');}else await finish(c);
  }
  async function open(kind) {
    if(!['group','channel'].includes(kind)||!state.user)return;
    if(current||opening)return;opening=true;const uid=state.user.id,opener=document.activeElement;
    try{
      const cached=await localStore.get(uid+':community-create:'+kind);if(state.user?.id!==uid)return;
      const c={uid,kind,opener,model:{kind,title:'',description:'',avatar:'',visibility:'private',slug:'',...cached?.model},attempt:cached?.attempt||null,created:cached?.created||null,step:cached?.created?3:cached?.step===2?2:1,sequence:0,busy:false};
      c.dialog=el('dialog','community-create');c.dialog.id='community-create';c.dialog.setAttribute('aria-label',text(kind==='group'?'Создание группы':'Создание канала'));c.dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
      current=c;document.body.append(c.dialog);render(c);c.dialog.showModal();void window.sferaMotion?.enter(c.dialog);
    }catch(e){toast(e.message);}finally{opening=false;}
  }
  async function pickAvatar(c,photo) {
    if(!live(c)||photoDialog)return;
    const sheet=el('dialog','create-photo-sheet');photoDialog=sheet;sheet.setAttribute('aria-label',text('Фото группы или канала'));sheet.append(el('h3',null,text('Выбрать фото')));
    const choose=capture=>{
      const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;file.id='community-photo-file';if(capture)file.setAttribute('capture','environment');c.dialog.append(file);sheet.close();
      file.addEventListener('cancel',()=>file.remove(),{once:true});file.onchange=async()=>{try{const f=file.files?.[0];if(!f||!live(c))return;const value=await crop(f);if(value&&live(c)){c.model.avatar=value;photo.redraw();changed(c);}}catch(e){if(live(c))c.error.textContent=__sferaError(e.message);}finally{file.remove();}};file.click();
    };
    const source=(label,run,glyph,cls='')=>{const b=button(label,run,cls);b.prepend(C.glyph(glyph));return b;};
    sheet.append(source('Сделать фото',()=>choose(true),'camera'),source('Выбрать из галереи',()=>choose(false),'image'));
    if(c.model.avatar)sheet.append(source('Удалить фото',()=>{c.model.avatar='';photo.redraw();changed(c);sheet.close();},'trash','danger'));
    sheet.append(source('Отмена',()=>sheet.close(),'close'));sheet.onclick=e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom)sheet.close();}};
    sheet.addEventListener('close',()=>{if(photoDialog===sheet)photoDialog=null;sheet.remove();photo.focus({preventScroll:true});},{once:true});document.body.append(sheet);sheet.showModal();
  }
  async function crop(file) {
    if(file.size>15*1024*1024)throw Error(text('Изображение: максимум 15 МБ'));
    if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error(text('Выберите фото JPEG, PNG или WebP'));
    const bitmap=await createImageBitmap(file);if(bitmap.width*bitmap.height>40000000){bitmap.close();throw Error(text('Изображение слишком большое'));}
    return new Promise(resolve=>{
      const dialog=el('dialog','community-avatar-crop'),head=el('header'),stage=el('div','crop-stage'),canvas=el('canvas'),controls=el('div','crop-controls'),slider=el('input'),label=el('label'),pointers=new Map();
      let width=0,height=0,side=0,scale=1,minScale=1,x=0,y=0,ready=false,done=false,value=null,pinch=null;
      const clamp=()=>{const hx=(bitmap.width*scale-side)/2,hy=(bitmap.height*scale-side)/2;x=Math.max(-hx,Math.min(hx,x));y=Math.max(-hy,Math.min(hy,y));};
      function paint(){if(!ready)return;clamp();const dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle='#08090c';ctx.fillRect(0,0,width,height);ctx.drawImage(bitmap,width/2+x-bitmap.width*scale/2,height/2+y-bitmap.height*scale/2,bitmap.width*scale,bitmap.height*scale);
        ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);ctx.arc(width/2,height/2,side/2,0,Math.PI*2,true);ctx.fillStyle='#000b';ctx.fill('evenodd');ctx.restore();ctx.beginPath();ctx.arc(width/2,height/2,side/2,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();}
      function resize(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const zoom=scale/minScale;const nx=x/scale,ny=y/scale;width=r.width;height=r.height;side=Math.max(64,Math.min(width-40,height-40,420));minScale=side/Math.min(bitmap.width,bitmap.height);scale=minScale*(ready?zoom:1);x=ready?nx*scale:0;y=ready?ny*scale:0;ready=true;paint();}
      function zoom(v){const old=scale;scale=minScale*Math.max(1,Math.min(4,v));x*=scale/old;y*=scale/old;slider.value=String(scale/minScale);paint();}
      const output=()=>{const out=el('canvas');let result;for(const size of [512,256]){out.width=out.height=size;const ctx=out.getContext('2d');ctx.fillStyle='#15151d';ctx.fillRect(0,0,size,size);ctx.drawImage(bitmap,(bitmap.width*scale/2-side/2-x)/scale,(bitmap.height*scale/2-side/2-y)/scale,side/scale,side/scale,0,0,size,size);for(const quality of [.88,.75,.6]){result=out.toDataURL('image/jpeg',quality);if(result.length<=89000)return result;}}throw Error(text('Не удалось подготовить фото'));};
      head.append(button('Отменить кадрирование',()=>dialog.close(),'icon-button','back'),el('h2',null,text('Выбрать область')));stage.append(canvas);slider.type='range';slider.min='1';slider.max='4';slider.step='.01';slider.value='1';slider.setAttribute('aria-label',text('Масштаб фото'));slider.oninput=()=>zoom(Number(slider.value));label.append(el('span',null,text('Масштаб')),slider);controls.append(el('p',null,text('Переместите фото и измените масштаб двумя пальцами.')),label,button('Готово',()=>{try{value=output();dialog.close();}catch(e){toast(e.message);}},'primary'));
      dialog.append(head,stage,controls);dialog.setAttribute('aria-label',text('Кадрирование фото'));document.body.append(dialog);photoDialog=dialog;
      stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=null;};
      stage.onpointermove=e=>{const before=pointers.get(e.pointerId);if(!before)return;const old=[...pointers.values()];pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=[...pointers.values()];if(next.length===1){x+=e.clientX-before.x;y+=e.clientY-before.y;paint();}else if(next.length===2){const dist=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch!==null&&dist(old)>0)zoom(scale/minScale*dist(next)/dist(old));pinch=dist(next);}};
      stage.onpointerup=stage.onpointercancel=e=>{pointers.delete(e.pointerId);pinch=null;};stage.onwheel=e=>{e.preventDefault();zoom(scale/minScale*(e.deltaY>0?.95:1.05));};canvas.ondblclick=()=>zoom(scale/minScale>1.1?1:2);
      const observer=new ResizeObserver(resize);observer.observe(stage);dialog.addEventListener('close',()=>{if(done)return;done=true;observer.disconnect();bitmap.close();if(photoDialog===dialog)photoDialog=null;dialog.remove();resolve(value);},{once:true});dialog.showModal();resize();
    });
  }
  const auth=document.querySelector('#auth');if(auth)new MutationObserver(()=>{if(current&&(!auth.hidden||state.user?.id!==current.uid))close(current);}).observe(auth,{attributes:true,attributeFilter:['hidden']});
  return {open,back,photo:(model,options,photo)=>pickAvatar({photoOnly:true,uid:state.user.id,model,dialog:options.container,error:options.error,isPhotoActive:options.isActive,onPhotoChanged:options.onChange},photo),reset:()=>{if(current)close(current);},get active(){return !!current;}};
})();
