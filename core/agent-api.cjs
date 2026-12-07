// JavaScript, core/agent-api.cjs, owned AI accounts and compact API over existing TAMOS authorization.
'use strict';
const crypto=require('node:crypto');
const {attachUsage}=require('./agent-usage.cjs');
const uuid=()=>crypto.randomUUID(),hash=v=>crypto.createHash('sha256').update(v).digest('hex'),validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v),validClient=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,80}$/.test(v);
function attach({db,q,one,run,json,fail,limited,usernames,member,chatInfo,getMessage,presentMessage,visible,publicUser,invoke,pipe,extraFileAccess}){
 const enabled=process.env.TAMOS_AGENT_API_ENABLED==='1',maximum=Number(process.env.TAMOS_AGENT_MAX_OWNED||3),prefix='/api/agent/v1',polls=new Map(),secret=Buffer.from(one("SELECT value FROM agent_meta WHERE key='cursor_secret'").value,'hex');
 if(!Number.isInteger(maximum)||maximum<1||maximum>100)throw Error('TAMOS_AGENT_MAX_OWNED must be 1–100');
 const error=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
 const usage=attachUsage({db,one,run,error,validClient});
 const isAI=uid=>!!one('SELECT 1 FROM agent_accounts WHERE user_id=?',uid);
 const head=()=>Math.max(Number(one('SELECT coalesce(max(seq),0) n FROM agent_events').n),Number(one("SELECT value FROM agent_meta WHERE key='pruned_through'").value));
 const audit=(owner,agent,action,key=null)=>run('INSERT INTO agent_audit(owner_id,agent_id,action,key_id,created) VALUES(?,?,?,?,?)',owner,agent,action,key,Date.now());
 const text=(v,max,label)=>{if(typeof v!=='string'||!v.trim()||v.length>max)error(400,'INVALID_REQUEST',label);return v.trim();};
 const integer=(v,def,min,max)=>{if(v===undefined||v===null)return def;const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)error(400,'INVALID_REQUEST','Неверное числовое значение');return n;};
 function atomic(fn){db.exec('SAVEPOINT agent_write');try{const v=fn();db.exec('RELEASE agent_write');return v;}catch(e){db.exec('ROLLBACK TO agent_write');db.exec('RELEASE agent_write');throw e;}}
 function owner(user,id){if(user.agent_key||user.account_type!=='user'||isAI(user.id))error(403,'OWNER_REQUIRED','Нужен обычный аккаунт владельца');const a=one('SELECT * FROM agent_accounts WHERE user_id=? AND owner_id=?',id,user.id);if(!a)error(404,'NOT_FOUND','ИИ-аккаунт не найден');return a;}
 const account=a=>({id:a.user_id,owner_id:a.owner_id,ai:true,enabled:!!a.enabled,created:a.created,...publicUser(one('SELECT * FROM users WHERE id=?',a.user_id),a.owner_id)});
 const keyInfo=k=>({id:k.id,label:k.label,permissions:JSON.parse(k.permissions),chat_ids:k.chat_ids===null?null:JSON.parse(k.chat_ids),created:k.created,expires:k.expires,revoked:k.revoked,last_used:k.last_used});
 function authenticate(token){if(!enabled||typeof token!=='string'||!/^tamos_ai_v1_[a-f0-9-]{36}\.[A-Za-z0-9_-]{43}$/.test(token))return null;const key=one('SELECT k.* FROM agent_keys k JOIN agent_accounts a ON a.user_id=k.agent_id WHERE k.token_hash=? AND k.revoked IS NULL AND k.expires>? AND a.enabled=1',hash(token),Date.now());if(!key)return null;const u=one('SELECT * FROM users WHERE id=?',key.agent_id);if(!u)return null;return {...u,session_hash:'agent:'+key.id,session_id:key.id,agent_key:key};}
 function active(user){const k=one('SELECT k.* FROM agent_keys k JOIN agent_accounts a ON a.user_id=k.agent_id WHERE k.id=? AND k.revoked IS NULL AND k.expires>? AND a.enabled=1',user.agent_key?.id||'',Date.now());if(!enabled||!k||k.agent_id!==user.id)error(401,'KEY_REVOKED','Ключ истёк, отозван или аккаунт отключён');user.agent_key=k;return k;}
 function grant(user,permission){const k=active(user);if(!JSON.parse(k.permissions).includes(permission))error(403,'SCOPE_DENIED','Ключу не разрешено: '+permission);return k;}
 function allowedChat(user,cid,permission='read'){const k=grant(user,permission),ids=k.chat_ids===null?null:JSON.parse(k.chat_ids);if(ids&&!ids.includes(cid))error(403,'CHAT_SCOPE_DENIED','Чат не входит в область ключа');return member(cid,user.id);}
 function allChats(user,permission){const k=grant(user,permission);if(k.chat_ids!==null)error(403,'CHAT_SCOPE_DENIED','Для этого действия нужен ключ без ограничения по чатам');}
 function rememberUpload(user,id){run('INSERT INTO agent_upload_keys(upload_id,key_id) VALUES(?,?)',id,user.agent_key.id);}
 function fileScope(user,id){
  const key=grant(user,'files');
  if(key.chat_ids===null)return;
  if(one('SELECT 1 FROM agent_upload_keys WHERE upload_id=? AND key_id=?',id,key.id))return;
  const allowed=JSON.parse(key.chat_ids);
  if(allowed.length){
   const slots=allowed.map(()=>'?').join(',');
   const messages=q(`SELECT m.* FROM messages m JOIN members p ON p.chat_id=m.chat_id AND p.user_id=? WHERE m.chat_id IN (${slots}) AND json_extract(m.attachment,'$.id')=? AND m.deleted=0 AND m.scheduled=0`,user.id,...allowed,id);
   if(messages.some(message=>visible(message,user.id))||extraFileAccess(id,user.id,allowed))return;
  }
  error(403,'CHAT_SCOPE_DENIED','Файл не входит в область ключа');
 }
 function scope(user){const k=user.agent_key;return hash(JSON.stringify([user.id,JSON.parse(k.permissions),k.chat_ids===null?null:JSON.parse(k.chat_ids)])).slice(0,24);}
 function cursor(user,seq){const data=Buffer.from(JSON.stringify([1,user.id,scope(user),seq])).toString('base64url');return data+'.'+crypto.createHmac('sha256',secret).update(data).digest('base64url');}
 function readCursor(user,value){if(typeof value!=='string'||value.length>300)error(400,'INVALID_CURSOR','Нужен курсор из bootstrap или events');const parts=value.split('.');if(parts.length!==2)error(400,'INVALID_CURSOR','Неверный курсор');const mac=crypto.createHmac('sha256',secret).update(parts[0]).digest(),supplied=Buffer.from(parts[1],'base64url');if(mac.length!==supplied.length||!crypto.timingSafeEqual(mac,supplied))error(400,'INVALID_CURSOR','Неверная подпись курсора');let v;try{v=JSON.parse(Buffer.from(parts[0],'base64url'));}catch{error(400,'INVALID_CURSOR','Неверный курсор');}if(!Array.isArray(v)||v[0]!==1||v[1]!==user.id||v[2]!==scope(user)||!Number.isSafeInteger(v[3])||v[3]<0||v[3]>head())error(400,'INVALID_CURSOR','Курсор принадлежит другому аккаунту или области доступа');if(v[3]<Number(one("SELECT value FROM agent_meta WHERE key='pruned_through'").value))error(410,'CURSOR_EXPIRED','События истекли. Перечитайте нужную историю и явно получите новый bootstrap');return v[3];}
 function compact(m,limit=1200){const chars=Array.from(m.text||''),a=m.attachment;return {id:m.id,chat_id:m.chat_id,seq:m.seq,sender:{id:m.sender,name:m.sender_name,username:m.sender_username||'',ai:!!m.sender_ai},text:chars.slice(0,limit).join(''),...(chars.length>limit?{truncated:true,text_chars:chars.length}:{}),...(a?{attachment:{id:a.id,name:String(a.name||'').slice(0,180),mime:String(a.mime||'').slice(0,120),size:a.size,sha256:a.sha256,kind:String(a.kind||'').slice(0,30),voice:!!a.voice}}:{}),...(m.reply?.id?{reply_id:m.reply.id}:{}),...(m.group?.topicId?{topic_id:m.group.topicId}:{}),created:m.created,...(m.edited?{edited:m.edited}:{}),...(m.channel?{channel:true}:{}),...(m.system?{system:true}:{}),...(m.duplicate?{duplicate:true}:{})};}
 function eventRows(user,after,limit,textLimit,maxBytes){active(user);const k=user.agent_key,ids=k.chat_ids===null?null:JSON.parse(k.chat_ids);const contentBudget=Math.max(512,maxBytes-Buffer.byteLength(JSON.stringify({events:[],cursor:cursor(user,head()),has_more:true}))-64);let seq=after;const events=[];let bytes=0,more=false;
  const withinScope=ids?' AND e.chat_id IN ('+ids.map(()=>'?').join(',')+')':'';
  const rows=ids?.length===0?[]:q('SELECT e.* FROM agent_events e WHERE e.seq>?'+withinScope+' AND (EXISTS(SELECT 1 FROM members m WHERE m.chat_id=e.chat_id AND m.user_id=?) OR (e.kind=\'member.left\' AND e.target_id=?)) ORDER BY e.seq LIMIT 501',after,...(ids||[]),user.id,user.id);
  for(const e of rows.slice(0,500)){if(ids&&!ids.includes(e.chat_id)){seq=e.seq;continue;}let item={id:String(e.seq),type:e.kind,chat_id:e.chat_id,chat_kind:one('SELECT kind FROM chats WHERE id=?',e.chat_id)?.kind,at:e.created};if(e.message_id){const raw=one('SELECT * FROM messages WHERE id=?',e.message_id);if(!raw||!visible(raw,user.id)||raw.scheduled||!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',e.chat_id,user.id)){seq=e.seq;continue;}if(raw.deleted){if(e.kind!=='message.deleted'){seq=e.seq;continue;}item.message_id=raw.id;}else{if(e.kind==='message.deleted'){seq=e.seq;continue;}const shown=presentMessage(raw,user.id);item.message=compact(shown,textLimit);item.attention={mentioned:!!user.public_username&&new RegExp('@'+user.public_username+'(?![a-zA-Z0-9_])','i').test(shown.text||''),reply_to_self:!!shown.reply&&one('SELECT sender FROM messages WHERE id=?',shown.reply.id)?.sender===user.id};}}
   else if(e.kind==='member.left'&&e.target_id===user.id){item.user_id=user.id;}else{let c;try{c=member(e.chat_id,user.id);}catch{seq=e.seq;continue;}const position=one('SELECT joined_seq FROM agent_membership_positions WHERE chat_id=? AND user_id=?',e.chat_id,user.id)?.joined_seq||0;if(e.seq<position||c.kind==='channel'&&e.target_id!==user.id&&c.owner!==user.id&&!one('SELECT 1 FROM group_admins WHERE chat_id=? AND user_id=?',e.chat_id,user.id)){seq=e.seq;continue;}item.user_id=e.target_id;}
   let size=Buffer.byteLength(JSON.stringify(item));if(!events.length&&size>contentBudget&&item.message){item.message.text='';item.message.truncated=true;size=Buffer.byteLength(JSON.stringify(item));}if(!events.length&&size>contentBudget&&item.message){const m=item.message;item.message={id:m.id,chat_id:m.chat_id,seq:m.seq,sender:{id:m.sender.id,ai:m.sender.ai},text:'',truncated:true,created:m.created,...(m.topic_id?{topic_id:m.topic_id}:{})};size=Buffer.byteLength(JSON.stringify(item));}if(events.length&&(events.length>=limit||bytes+size>contentBudget)){more=true;break;}events.push(item);bytes+=size;seq=e.seq;
  }
  if(!more){if(rows.length>500)more=true;else seq=head();}return {events,cursor:cursor(user,seq),has_more:more};
 }
 async function events(req,res,url,user){grant(user,'read');const a=url.searchParams,after=readCursor(user,a.get('cursor')),limit=integer(a.get('limit'),20,1,50),wait=integer(a.get('wait'),0,0,25),textLimit=integer(a.get('text_limit'),1200,0,16000),budget=integer(a.get('max_bytes'),12000,2048,65536);const key=user.agent_key.id;
  let value=eventRows(user,after,limit,textLimit,budget);if(value.events.length||value.has_more||!wait)return json(res,value);if(polls.has(key)||polls.size>=128)error(429,'POLL_BUSY','У ключа уже есть ожидание событий');
  await new Promise((resolve,reject)=>{
   if(res.destroyed)return resolve();
   let timer,done=false,lastChecked=after;
   const finish=(err,value)=>{
    if(done)return;
    done=true;clearTimeout(timer);polls.delete(key);res.removeListener('close',closed);
    if(err)return reject(err);
    if(value&&!res.destroyed)json(res,value);
    resolve();
   };
   const closed=()=>finish();
   const check=(final,headSeq)=>{
    if(done||(!final&&headSeq<=lastChecked))return;
    try{
     const next=eventRows(user,after,limit,textLimit,budget);
     if(next.events.length||next.has_more||final)return finish(null,next);
     lastChecked=headSeq;
    }catch(e){finish(e);}
   };
   polls.set(key,{check,cancel:()=>finish(Object.assign(Error('Ключ отозван'),{status:401,code:'KEY_REVOKED'}))});
   res.once('close',closed);
   const expiry=user.agent_key.expires-Date.now();
   timer=setTimeout(()=>check(true),Math.max(0,Math.min(wait*1000,expiry)));
  });
 }
 let writeScheduled=false;
 function observeWrite(){
  if(!polls.size||writeScheduled)return;
  writeScheduled=true;
  const wake=()=>{
   if(polls.size&&db.isTransaction){setTimeout(wake,25).unref();return;}
   writeScheduled=false;
   if(!polls.size)return;
   const seq=head();
   for(const poll of polls.values())poll.check(false,seq);
  };
  setImmediate(wake);
 }
 function revokeWait(id){polls.get(id)?.cancel();}
 async function ownerRoute(req,res,url,user,b){const p=url.pathname,method=req.method;if(p==='/api/agents'){
   if(user.agent_key||user.account_type!=='user'||isAI(user.id))error(403,'OWNER_REQUIRED','Управление доступно обычному владельцу');
   if(method==='GET')return json(res,{agents:q('SELECT * FROM agent_accounts WHERE owner_id=? ORDER BY created,user_id',user.id).map(account),limit:maximum});
   if(method!=='POST')error(405,'METHOD_NOT_ALLOWED','Нужен GET или POST');limited('agent-create:'+user.id,10,3600000);if(!validClient(b.client_id))error(400,'INVALID_REQUEST','Нужен client_id: 16–80 букв, цифр, _ или -');const name=text(b.name,60,'Имя: 1–60 символов'),username=text(b.username,32,'Нужен уникальный @username');const prior=one('SELECT * FROM agent_accounts WHERE owner_id=? AND client_id=?',user.id,b.client_id);if(prior){const u=one('SELECT name,public_username FROM users WHERE id=?',prior.user_id);if(u.name!==name||u.public_username!==username.replace(/^@/,''))error(409,'IDEMPOTENCY_CONFLICT','client_id уже использован для другого аккаунта');return json(res,{agent:account(prior),duplicate:true});}
   const agentId=uuid();const handle=usernames.assign(username,agentId);if(!handle)error(400,'INVALID_REQUEST','У ИИ должен быть публичный никнейм');atomic(()=>{if(one('SELECT count(*) n FROM agent_accounts WHERE owner_id=?',user.id).n>=maximum)error(403,'AGENT_QUOTA','Достигнут лимит ИИ-аккаунтов владельца');run('INSERT INTO users(id,username,name,password,created,public_username,account_type) VALUES(?,?,?,?,?,?,\'bot\')',agentId,'__ai_'+agentId.replaceAll('-',''),name,'disabled',Date.now(),handle);run('INSERT INTO agent_accounts VALUES(?,?,1,?,?)',agentId,user.id,Date.now(),b.client_id);const saved=uuid();run('INSERT INTO chats VALUES(?,\'saved\',\'Избранное\',?,?)',saved,agentId,Date.now());run('INSERT INTO members(chat_id,user_id) VALUES(?,?)',saved,agentId);audit(user.id,agentId,'account.created');});return json(res,{agent:account(one('SELECT * FROM agent_accounts WHERE user_id=?',agentId))},201);
  }
  const m=p.match(/^\/api\/agents\/([a-f0-9-]{36})(?:\/(keys|usage)(?:\/([a-f0-9-]{36}))?)?$/);if(!m||m[2]==='usage'&&m[3])return false;const a=owner(user,m[1]);
  if(m[2]==='usage'){
   if(method==='GET')return json(res,usage.stats(a.user_id));
   if(method==='PATCH')return json(res,usage.setLimit(a.user_id,b.daily_tokens));
   error(405,'METHOD_NOT_ALLOWED','Нужен GET или PATCH');
  }
  if(!m[2]){if(method==='GET')return json(res,{agent:account(a)});if(method!=='PATCH'||typeof b.enabled!=='boolean')error(400,'INVALID_REQUEST','Нужен enabled: true/false');run('UPDATE agent_accounts SET enabled=? WHERE user_id=?',Number(b.enabled),a.user_id);audit(user.id,a.user_id,b.enabled?'account.enabled':'account.disabled');if(!b.enabled){run('UPDATE agent_keys SET revoked=coalesce(revoked,?) WHERE agent_id=?',Date.now(),a.user_id);for(const k of q('SELECT id FROM agent_keys WHERE agent_id=?',a.user_id))revokeWait(k.id);}return json(res,{agent:account(one('SELECT * FROM agent_accounts WHERE user_id=?',a.user_id))});}
  if(m[3]){if(method!=='DELETE')error(405,'METHOD_NOT_ALLOWED','Для отзыва нужен DELETE');const k=one('SELECT * FROM agent_keys WHERE id=? AND agent_id=?',m[3],a.user_id);if(!k)error(404,'NOT_FOUND','Ключ не найден');run('UPDATE agent_keys SET revoked=coalesce(revoked,?) WHERE id=?',Date.now(),k.id);audit(user.id,a.user_id,'key.revoked',k.id);revokeWait(k.id);return json(res,{ok:true});}
  if(method==='GET')return json(res,{keys:q('SELECT * FROM agent_keys WHERE agent_id=? ORDER BY created,id',a.user_id).map(keyInfo)});
  if(method!=='POST')error(405,'METHOD_NOT_ALLOWED','Нужен GET или POST');if(!validClient(b.client_id))error(400,'INVALID_REQUEST','Нужен client_id');const prior=one('SELECT id FROM agent_keys WHERE agent_id=? AND client_id=?',a.user_id,b.client_id);if(prior)error(409,'KEY_ALREADY_CREATED','Ключ уже создан ('+prior.id+'). Секрет показывается один раз; отзовите его и создайте новый');const permissions=b.permissions??['read','write','files','manage'];if(!Array.isArray(permissions)||!permissions.length||permissions.length>4||permissions.some(x=>!['read','write','files','manage'].includes(x)))error(400,'INVALID_REQUEST','Неизвестные права ключа');const chats=b.chat_ids??null;if(chats!==null&&(!Array.isArray(chats)||chats.length>100||chats.some(x=>!validId(x))))error(400,'INVALID_REQUEST','Неверный список чатов');if(one('SELECT count(*) n FROM agent_keys WHERE agent_id=? AND revoked IS NULL AND expires>?',a.user_id,Date.now()).n>=10)error(403,'KEY_QUOTA','Сначала отзовите старые ключи');const keyId=uuid(),token='tamos_ai_v1_'+keyId+'.'+crypto.randomBytes(32).toString('base64url'),created=Date.now(),expires=created+integer(b.ttl_days,30,1,90)*86400000;run('INSERT INTO agent_keys(id,agent_id,token_hash,label,permissions,chat_ids,created,expires,client_id) VALUES(?,?,?,?,?,?,?,?,?)',keyId,a.user_id,hash(token),text(b.label||'Agent client',80,'Название ключа'),JSON.stringify([...new Set(permissions)].sort()),chats===null?null:JSON.stringify([...new Set(chats)].sort()),created,expires,b.client_id);audit(user.id,a.user_id,'key.created',keyId);return json(res,{key:keyInfo(one('SELECT * FROM agent_keys WHERE id=?',keyId)),token,show_once:true},201);
 }
 async function request(req,user,method,target,value={}){if(typeof method!=='string'||method.length>8||!value||typeof value!=='object'||Array.isArray(value))error(400,'INVALID_REQUEST','Нужны method, path и объект body');if(typeof target!=='string'||target.length>500||!target.startsWith('/')||target.startsWith('//')||target.includes('\\')||target.includes('#'))error(400,'INVALID_REQUEST','Нужен относительный путь API');const url=new URL('/api'+target,'http://agent.internal'),p=url.pathname.replace(/^\/api/,''),m=method.toUpperCase();if(!['GET','POST','PATCH','DELETE','PUT'].includes(m))error(405,'METHOD_NOT_ALLOWED','Метод не поддерживается');
  if(/\/(?:calls|broadcasts?|signaling)(?:\/|$)/.test(p))error(403,'ACTION_NOT_AVAILABLE','RTC transport is outside Agent API v1');
  const chat=p.match(/^\/(?:chats|groups|channels)\/([a-f0-9-]{36})(?:\/.*)?$/),message=p.match(/^\/messages\/([a-f0-9-]{36})(?:\/(reaction|vote|pin))?$/);
  if(chat){
   const regularSend=p.startsWith('/chats/')&&/\/messages$/.test(p);
   const commentSend=/^\/channels\/[^/]+\/comments\/[^/]+\/messages$/.test(p);
   const channelReply=/^\/channels\/[^/]+\/threads\/[^/]+\/messages$/.test(p);
   const permission=m==='GET'?'read':(regularSend||commentSend||channelReply)&&m==='POST'?'write':'manage';
   allowedChat(user,chat[1],permission);
   if(/^\/channels\/[^/]+\/comments\//.test(p)){
    const discussion=one('SELECT discussion_id FROM channel_settings WHERE chat_id=?',chat[1])?.discussion_id;
    if(discussion)allowedChat(user,discussion,permission);
   }
   if(p.startsWith('/channels/')&&value.discussion_id!=null)allowedChat(user,value.discussion_id,'manage');
  }
  else if(message){const raw=getMessage(message[1],user.id);allowedChat(user,raw.chat_id,m==='GET'?'read':message[2]==='pin'?'manage':'write');}
  else if(p==='/me'&&m==='GET'){grant(user,'read');}
  else if(p==='/me'&&m==='PATCH'||p==='/me/avatar'&&m==='PUT'){allChats(user,'manage');}
  else if(['/users','/directory','/usernames/check'].includes(p)&&m==='GET'){grant(user,'read');}
  else if(p==='/contacts'&&['GET','POST'].includes(m)||p==='/block'&&m==='POST'){grant(user,m==='GET'?'read':'manage');}
  else if(p==='/chats'&&m==='POST'||p==='/communities/join'&&m==='POST'||/^\/(group|channel)-invites\/(join|preview)$/.test(p)){allChats(user,'manage');}
  else if(p==='/library/messages'&&m==='GET'){if(user.agent_key.chat_ids!==null&&!url.searchParams.has('chat'))error(403,'CHAT_SCOPE_DENIED','Для ограниченного ключа укажите chat');if(url.searchParams.has('chat'))allowedChat(user,url.searchParams.get('chat'));else grant(user,'read');}
  else error(403,'ACTION_NOT_AVAILABLE','Действие не входит в первую версию Agent API');
  if(m==='POST'&&/^\/chats\/[a-f0-9-]{36}\/messages$/.test(p)){
   if(!validClient(value.client_id))error(400,'INVALID_REQUEST','Для отправки нужен постоянный client_id');
   if(value.forward){
    grant(user,'read');
    const reference=getMessage(value.forward,user.id);
    allowedChat(user,reference.chat_id);
    if(reference.attachment)grant(user,'files');
   }
  }
  if(m!=='GET'&&value.attachment)fileScope(user,value.attachment);
  if(m!=='GET'&&value.original)fileScope(user,value.original);
  if(m!=='GET'&&value.stickerId)grant(user,'files');
  return invoke(req,user,m,url,value);
 }
 async function route(req,res,url,user,b){const isOwner=url.pathname==='/api/agents'||url.pathname.startsWith('/api/agents/'),isAgent=url.pathname.startsWith(prefix+'/');if(!isOwner&&!isAgent)return false;
  try{if(!enabled)error(404,'DISABLED','Agent API выключен на этом узле');if(isOwner){if(await ownerRoute(req,res,url,user,b)===false)error(404,'NOT_FOUND','ИИ-аккаунт не найден');return true;}if(!user.agent_key)error(403,'AGENT_KEY_REQUIRED','Нужен отдельный ключ ИИ-аккаунта');active(user);limited('agent-key:'+user.agent_key.id,120);run('UPDATE agent_keys SET last_used=? WHERE id=? AND coalesce(last_used,0)<?',Date.now(),user.agent_key.id,Date.now()-60000);const p=url.pathname.slice(prefix.length),method=req.method;
   if(p==='/bootstrap'&&method==='GET'){grant(user,'read');json(res,{version:1,account:{id:user.id,name:publicUser(user).name,username:user.public_username||'',ai:true},scope:scope(user),permissions:JSON.parse(user.agent_key.permissions),chat_ids:user.agent_key.chat_ids===null?null:JSON.parse(user.agent_key.chat_ids),cursor:cursor(user,head()),limits:{events:50,text:16000,wait:25},capabilities:['events','messages','files','contacts','groups','channels','search','usage','idempotent_actions'],rtc:false,p2p:false});return true;}
   if(p==='/events'&&method==='GET'){await events(req,res,url,user);return true;}
   if(['/usage/reserve','/usage/finish'].includes(p)&&method==='POST'){
    grant(user,'write');
    json(res,p==='/usage/reserve'?usage.reserve(user,b):usage.finish(user,b));return true;
   }
   if(p==='/events/ack'&&method==='POST'){grant(user,'read');const seq=readCursor(user,b.cursor);run('UPDATE agent_keys SET ack_seq=max(ack_seq,?) WHERE id=?',seq,user.agent_key.id);json(res,{ok:true});return true;}
   if(p==='/chats'&&method==='GET'){grant(user,'read');const limit=integer(url.searchParams.get('limit'),30,1,100),after=url.searchParams.get('after')||'',ids=user.agent_key.chat_ids===null?null:JSON.parse(user.agent_key.chat_ids);if(after&&!validId(after))error(400,'INVALID_REQUEST','Неверная граница списка чатов');const rows=q('SELECT c.*,m.read_seq,m.delivered_seq FROM chats c JOIN members m ON m.chat_id=c.id WHERE m.user_id=? AND c.id>? ORDER BY c.id',user.id,after).filter(c=>!ids||ids.includes(c.id));const items=[];for(const c of rows){try{const full=chatInfo(member(c.id,user.id),user.id);items.push({id:full.id,kind:full.kind,title:full.title,unread:full.unread,peer:full.peer&&{id:full.peer.id,username:full.peer.username,ai:!!full.peer.ai}});}catch{continue;}if(items.length===limit+1)break;}json(res,{chats:items.slice(0,limit),next:items.length>limit?items[limit-1].id:null});return true;}
   if(p==='/request'&&method==='POST'){const result=await request(req,user,b.method||'GET',b.path,b.body);const strip=v=>Array.isArray(v)?v.map(strip):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['avatar','avatarOriginal','avatar_original','iceServers'].includes(k)).map(([k,x])=>[k,strip(x)])):v;let data=b.full===true?result.data:strip(result.data);const maximum=integer(b.response_limit,32768,2048,262144);if(Buffer.byteLength(JSON.stringify(data))>maximum){if((b.method||'GET').toUpperCase()==='GET')error(413,'RESPONSE_TOO_LARGE','Use compact history, a smaller limit or a single message');data={ok:result.status<400,...(result.data.id?{id:result.data.id}:{}),result_omitted:true};}json(res,data,result.status);return true;}
   if(p==='/files'&&method==='POST'){grant(user,'files');grant(user,'write');await pipe(req,res,user,new URL('/api/upload',url));return true;}
   const file=p.match(/^\/files\/([a-f0-9-]{36})$/);if(file&&method==='GET'){fileScope(user,file[1]);await pipe(req,res,user,new URL('/api/files/'+file[1],url));return true;}
   const msg=p.match(/^\/messages\/([a-f0-9-]{36})$/);if(msg&&method==='GET'){const m=getMessage(msg[1],user.id);allowedChat(user,m.chat_id);json(res,{message:compact(presentMessage(m,user.id),integer(url.searchParams.get('text_limit'),16000,0,16000))});return true;}
   if(p==='/outbox'&&method==='GET'){grant(user,'read');if(!validClient(url.searchParams.get('client_id')))error(400,'INVALID_REQUEST','Неверный client_id');const m=one('SELECT * FROM messages WHERE sender=? AND client_id=? AND deleted=0',user.id,url.searchParams.get('client_id'));if(m)allowedChat(user,m.chat_id);json(res,{message:m?compact(presentMessage(m,user.id)):null});return true;}
   const history=p.match(/^\/chats\/([a-f0-9-]{36})\/messages$/);if(history){allowedChat(user,history[1],method==='GET'?'read':'write');if(!['GET','POST'].includes(method))error(405,'METHOD_NOT_ALLOWED','Нужен GET или POST');const params=new URLSearchParams(url.searchParams);params.set('limit',String(integer(params.get('limit'),20,1,50)));const result=await request(req,user,method,'/chats/'+history[1]+'/messages?'+params,b);if(result.status>=400){json(res,result.data,result.status);return true;}if(method==='POST')json(res,{message:compact(result.data)},result.status);else json(res,{messages:result.data.messages.map(m=>compact(m,integer(params.get('text_limit'),1200,0,16000))),has_more:!!(result.data.hasMore||result.data.hasNewer),next:result.data.nextCursor||null});return true;}
   error(404,'NOT_FOUND','Действие Agent API не найдено');
  }catch(e){if(res.headersSent||res.destroyed)return true;if(isOwner){json(res,{error:e.status?e.message:'Внутренняя ошибка',code:e.code||'REQUEST_FAILED'},e.status||500);return true;}json(res,{error:{code:e.code||({400:'INVALID_REQUEST',401:'UNAUTHORIZED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT',429:'RATE_LIMITED'}[e.status])||'INTERNAL',message:e.status?e.message:'Внутренняя ошибка',...(e.status===429?{retry_after:5}:{})}},e.status||500);return true;}
 }
 function close(){for(const p of polls.values())p.cancel();}
 function prune(){usage.prune();const cutoff=Date.now()-30*86400000,first=one('SELECT min(seq) n FROM agent_events WHERE created>=?',cutoff).n,through=first===null?head():first-1;if(through>Number(one("SELECT value FROM agent_meta WHERE key='pruned_through'").value))atomic(()=>{run('DELETE FROM agent_events WHERE seq<=?',through);run("UPDATE agent_meta SET value=? WHERE key='pruned_through'",String(through));});}
 return {route,authenticate,isAI,compact,close,prune,active,rememberUpload,writeAction:usage.action,observeWrite};
}
module.exports={attach};
