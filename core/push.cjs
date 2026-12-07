'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
function createSender(file,fetcher=fetch){
  let account,cached,pending;
  if(file){account=JSON.parse(fs.readFileSync(file,'utf8'));if(!/^[a-z][a-z0-9-]{4,62}$/.test(account.project_id)||!account.private_key||!account.client_email)throw Error('Invalid Firebase service account');}
  async function access(){
    if(cached?.until>Date.now())return cached.token;
    if(pending)return pending;
    pending=(async()=>{const now=Math.floor(Date.now()/1000),encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const unsigned=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});const assertion=unsigned+'.'+crypto.sign('RSA-SHA256',Buffer.from(unsigned),account.private_key).toString('base64url');const r=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('FCM authorization failed');const result=await r.json();if(!result.access_token)throw Error('FCM token missing');cached={token:result.access_token,until:Date.now()+(Math.min(result.expires_in||3600,3600)-60)*1000};return cached.token;})();
    try{return await pending;}finally{pending=null;}
  }
  return {enabled:!!account,async send(token,data){if(!account)return 'disabled';const bearer=await access();const r=await fetcher('https://fcm.googleapis.com/v1/projects/'+account.project_id+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify({message:{token,data,android:{priority:data.type==='receipt'?'NORMAL':'HIGH',ttl:data.type==='call'?'60s':'120s'}}}),signal:AbortSignal.timeout(10000)});if(r.ok)return 'sent';const result=await r.json().catch(()=>({}));if(result.error?.details?.some(d=>d.errorCode==='UNREGISTERED'))return 'unregistered';if(r.status===401)cached=null;throw Error('FCM delivery failed: '+r.status);}};
}
function attachPush({q,one,run,json,fail,preferences,messageVisible=()=>true,inquiryNotice=()=>null,pendingInquiries=()=>[],sender=createSender(process.env.SFERA_FIREBASE_CREDENTIALS)}){
  const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
  const kindPreference={direct:'notifyDirect',group:'notifyGroup',channel:'notifyChannel'};
  const securityTitles={login_new:'Вход с нового устройства',login_unusual:'Необычный вход',login_request:'Подтвердите новый вход',login_request_approved:'Вход разрешён',login_request_denied:'Вход отклонён',password_changed:'Пароль изменён',recovery_enabled:'Защита входа обновлена',recovery_completed:'Доступ восстановлен',session_revoked:'Сеанс завершён',session_logout:'Выход из аккаунта',login_failures:'Несколько неудачных попыток входа'};
  function securityMessage(user,id){
    const row=one('SELECT id,kind,device,created,location FROM security_events WHERE id=? AND user_id=? AND read_at IS NULL',id,user);
    if(!row||preferences.get(user).securityPush===false||one("SELECT 1 FROM system_deliveries WHERE user_id=? AND source='security' AND source_id=?",user,id))return null;
    const time=new Date(row.created).toLocaleString('ru-RU',{timeZone:'UTC'})+' UTC';
    return {type:'security',account:user,securityId:row.id,kind:row.kind,title:securityTitles[row.kind]||'Безопасность Сферы',title_key:securityTitles[row.kind]||'Безопасность Сферы',security_device:String(row.device||''),security_location:row.location&&row.location!=='Не определено'?String(row.location):'',body:[row.device,time,row.location&&row.location!=='Не определено'?'Примерно: '+row.location:'Место входа не определено'].join(' · '),created:String(row.created),expires:String(Date.now()+120000)};
  }
  function message(user,id){
    const row=one('SELECT m.*,n.muted,n.read_seq,c.kind,c.title,u.name sender_name FROM messages m JOIN members n ON n.chat_id=m.chat_id AND n.user_id=? JOIN chats c ON c.id=m.chat_id JOIN users u ON u.id=m.sender WHERE m.id=? AND m.sender!=? AND m.deleted=0 AND m.scheduled=0',user,id,user),prefs=preferences.get(user);if(row&&!messageVisible(row,user))return null;
    const system=one('SELECT payload FROM system_message_meta WHERE message_id=?',id);const notice=system?JSON.parse(system.payload):null;if(notice?.silent||notice?.kind==='security'&&prefs.securityPush===false)return null;
    if(!row||row.muted||row.read_seq>=row.seq||!prefs.notifications||prefs[kindPreference[row.kind]]===false)return null;
    let attachment;try{attachment=JSON.parse(row.attachment);}catch{}
    const mime=attachment?.mime||'',body=row.text||(attachment?.sticker?'Стикер':attachment?.presentation==='document'?'Файл':mime.startsWith('image/')?'Фото':mime.startsWith('video/')?'Видео':mime.startsWith('audio/')?'Голосовое сообщение':row.poll?'Опрос':'Вложение');
    return {type:'message',account:user,chat:row.chat_id,message:row.id,kind:row.kind==='system'?'direct':row.kind,seq:String(row.seq),title:(['direct','system'].includes(row.kind)?row.sender_name:row.title).slice(0,120),body:prefs.preview?((['direct','system','channel'].includes(row.kind)?'':row.sender_name+': ')+body).slice(0,400):'Новое сообщение',body_key:!prefs.preview?'Новое сообщение':row.text?'':body,body_sender:prefs.preview&&row.kind==='group'?row.sender_name.slice(0,120):'',preview:String(!!prefs.preview),created:String(row.created),expires:String(Date.now()+120000)};
  }
  function device(user){return one('SELECT token FROM push_devices WHERE session_hash=?',user.session_hash);}
  function record(user,token,data){const id=crypto.randomUUID(),at=Date.now();run('DELETE FROM push_events WHERE created<?',at-7*86400000);run('INSERT INTO push_events(id,user_id,device_key,kind,created,security_id) VALUES(?,?,?,?,?,?)',id,user,hash(token),data.type,at,data.securityId||null);return {...data,eventId:id,sentAt:String(at)};}
  async function send(user,token,payload){
    if(payload.securityId){const sent=one("SELECT id FROM push_events WHERE user_id=? AND device_key=? AND security_id=? AND status='provider-accepted'",user,hash(token),payload.securityId);if(sent)return sent.id;}
    const data=record(user,token,payload);
    try{const result=await sender.send(token,data);run('UPDATE push_events SET status=?,provider_at=? WHERE id=?',result==='sent'?'provider-accepted':result,result==='sent'?Date.now():null,data.eventId);if(result==='unregistered')run('DELETE FROM push_devices WHERE token=?',token);}
    catch{run("UPDATE push_events SET status='failed',error='provider-unavailable' WHERE id=?",data.eventId);}
    return data.eventId;
  }
  async function route(req,res,url,user,b){
    const securityLookup=url.pathname.match(/^\/api\/push\/security\/([\w-]+)$/);
    if(securityLookup&&req.method==='GET'){const data=securityMessage(user.id,securityLookup[1]);json(res,{visible:!!data,...(data||{})});return true;}
    const lookup=url.pathname.match(/^\/api\/push\/message\/([\w-]+)$/);
    if(lookup&&req.method==='GET'){const data=message(user.id,lookup[1]);json(res,{visible:!!data,...(data||{})});return true;}
    if(url.pathname==='/api/push/pending'&&req.method==='GET'){
      const ids=q('SELECT m.id FROM messages m JOIN members n ON n.chat_id=m.chat_id WHERE n.user_id=? AND m.seq>n.read_seq AND m.sender!=? AND m.deleted=0 AND m.scheduled=0 AND m.created>? ORDER BY m.created DESC LIMIT 30',user.id,user.id,Date.now()-86400000);
      const security=q('SELECT id FROM security_events WHERE user_id=? AND read_at IS NULL AND created>? ORDER BY created DESC LIMIT 20',user.id,Date.now()-86400000).map(r=>securityMessage(user.id,r.id)).filter(Boolean).reverse();
      const pendingCalls=q("SELECT id,chat_id,video,expires FROM call_sessions WHERE callee=? AND state='ringing' AND expires>?",user.id,Date.now()).map(c=>({type:'call',account:user.id,callId:c.id,chat:c.chat_id,video:String(!!c.video),expires:String(c.expires)}));json(res,{inquiries:pendingInquiries(user.id).filter(d=>preferences.get(user.id).notifications&&preferences.get(user.id).notifyChannel!==false&&!one('SELECT muted FROM members WHERE chat_id=? AND user_id=?',d.chat,user.id)?.muted),messages:ids.map(r=>message(user.id,r.id)).filter(Boolean).reverse(),security,calls:pendingCalls});return true;
    }
    if(url.pathname==='/api/push/test'&&req.method==='POST'){
      const d=device(user);if(!d)fail(409,'Push-токен этого устройства ещё не зарегистрирован');if(!sender.enabled)fail(503,'Firebase на сервере не настроен');
      if(one("SELECT 1 FROM push_events WHERE user_id=? AND kind='test' AND created>?",user.id,Date.now()-15000))fail(429,'Повторить тест можно через 15 секунд');
      const id=await send(user.id,d.token,{type:'test',account:user.id,title:'Проверка уведомлений Сферы',title_key:'Проверка уведомлений Сферы',body:'Это событие пришло с сервера через Firebase.',body_key:'Это событие пришло с сервера через Firebase.',expires:String(Date.now()+120000)});json(res,{id});return true;
    }
    const trace=url.pathname.match(/^\/api\/push\/events\/([a-f0-9-]{36})$/);
    if(trace){
      const d=device(user),row=one('SELECT * FROM push_events WHERE id=? AND user_id=?',trace[1],user.id);
      if(!d||!row||row.device_key!==hash(d.token))fail(404,'Событие не найдено');
      if(req.method==='POST'){
        const columns={received:'received_at',posted:'posted_at',acted:'acted_at'};
        if(!['received','posted','acted','blocked','suppressed','duplicate','expired','failed'].includes(b.stage))fail(400,'Неизвестный этап');
        if(columns[b.stage])run(`UPDATE push_events SET ${columns[b.stage]}=COALESCE(${columns[b.stage]},?) WHERE id=?`,Date.now(),row.id);
        run('UPDATE push_events SET client_status=? WHERE id=?',b.stage,row.id);json(res,{ok:true});return true;
      }
      if(req.method!=='GET')fail(405,'Метод не поддерживается');const {device_key,user_id,...safe}=row;json(res,safe);return true;
    }
    if(url.pathname!=='/api/push/device')return false;
    if(req.method==='GET'){json(res,{configured:sender.enabled,registered:!!device(user)});return true;}
    if(req.method==='DELETE'){run('DELETE FROM push_devices WHERE session_hash=?',user.session_hash);json(res,{ok:true});return true;}
    if(req.method!=='PUT')fail(405,'Метод не поддерживается');
    if(typeof b.token!=='string'||!/^[A-Za-z0-9_:\-]{20,4096}$/.test(b.token))fail(400,'Некорректный push-токен');
    run('INSERT INTO push_devices(session_hash,token,updated) VALUES(?,?,?) ON CONFLICT(session_hash) DO UPDATE SET token=excluded.token,updated=excluded.updated',user.session_hash,b.token,Date.now());json(res,{ok:true,configured:sender.enabled});return true;
  }
  const waiting=[];let active=0;
  function drain(){while(active<4&&waiting.length){const task=waiting.shift();active++;deliver(...task).catch(()=>console.warn('Push queue failed')).finally(()=>{active--;drain();});}}
  async function deliver(user,event){
    let data;
    if(event.type==='channel-inbox-read'){data={type:'receipt',account:user,chat:event.chat+':inquiry:'+event.thread,seq:String(event.seq)};}else if(event.type==='channel-inbox'){data=inquiryNotice(user,event.thread);if(!data||!preferences.get(user).notifications||preferences.get(user).notifyChannel===false||one('SELECT muted FROM members WHERE chat_id=? AND user_id=?',data.chat,user)?.muted)return;}else if(event.type==='security'){
      data=securityMessage(user,event.eventId);if(!data)return;
    }else if(event.type==='signal'){
      const c=one("SELECT * FROM call_sessions WHERE id=? AND callee=? AND state='ringing' AND expires>?",event.callId,user,Date.now());if(!c)return;
      data={type:'call',account:user,callId:c.id,chat:c.chat_id,title:one('SELECT name FROM users WHERE id=?',c.caller).name.slice(0,120),video:String(!!c.video),expires:String(c.expires)};
    }else if(event.type==='call-status'){
      const c=one('SELECT * FROM call_sessions WHERE id=?',event.callId);if(!c)return;
      data={type:'call-status',account:user,callId:c.id,chat:c.chat_id,state:event.state,missed:String(user===c.callee&&event.state==='missed'),title:one('SELECT name FROM users WHERE id=?',c.caller).name.slice(0,120)};
    }else if(event.type==='receipt'){if(event.receipt.user_id!==user)return;data={type:'receipt',account:user,chat:event.chat,seq:String(event.receipt.read_seq)};}
    else {data=message(user,event.message.id);if(!data)return;}
    // A phone remains eligible even while another session (e.g. desktop) is online.
    const devices=q('SELECT DISTINCT p.token FROM push_devices p JOIN sessions s ON s.hash=p.session_hash WHERE s.user_id=? AND s.expires>?',user,Date.now());
    let failed=false;
    for(const d of devices){const eventId=await send(user,d.token,data);if(event.type==='security'&&one('SELECT status FROM push_events WHERE id=?',eventId)?.status==='failed')failed=true;}
    if(failed)throw Error('Security push delivery pending');
  }
  let securityTimer,securityRunning=false,closed=false;
  function scheduleSecurity(delay=0){if(closed||!sender.enabled||securityTimer)return;securityTimer=setTimeout(()=>{securityTimer=null;flushSecurity().catch(()=>scheduleSecurity(5000));},delay);securityTimer.unref();}
  async function flushSecurity(){
    if(securityRunning||closed)return;securityRunning=true;
    try{for(const row of q('SELECT * FROM security_push_outbox WHERE next_attempt<=? ORDER BY next_attempt LIMIT 10',Date.now())){
      try{await deliver(row.user_id,{type:'security',eventId:row.event_id});run('DELETE FROM security_push_outbox WHERE event_id=?',row.event_id);}
      catch{if(row.attempts>=5)run('DELETE FROM security_push_outbox WHERE event_id=?',row.event_id);else run('UPDATE security_push_outbox SET attempts=attempts+1,next_attempt=? WHERE event_id=?',Date.now()+Math.min(60000,2000*2**row.attempts),row.event_id);}
    }}finally{securityRunning=false;if(!closed&&one('SELECT 1 FROM security_push_outbox LIMIT 1'))scheduleSecurity(2000);}
  }
  function notify(user,event){
    if(!sender.enabled)return;
    if(event.type==='security'){run('INSERT OR IGNORE INTO security_push_outbox(event_id,user_id,next_attempt) VALUES(?,?,?)',event.eventId,user,Date.now());scheduleSecurity();return;}
    if((event.type==='channel-inbox-read'||event.type==='channel-inbox'||event.type==='message'||event.type==='call-status'||event.type==='receipt'||event.type==='signal'&&event.action==='offer'&&event.callId)&&waiting.length<1000){waiting.push([user,event]);drain();}
  }
  // Recover events committed just before a process exit, before the in-memory WS dispatch.
  if(sender.enabled){run('INSERT OR IGNORE INTO security_push_outbox(event_id,user_id,next_attempt) SELECT id,user_id,? FROM security_events WHERE notified_at IS NULL AND created>?',Date.now(),Date.now()-86400000);scheduleSecurity();}
  return {route,notify,close(){closed=true;clearTimeout(securityTimer);}};
}
module.exports={createSender,attachPush};
