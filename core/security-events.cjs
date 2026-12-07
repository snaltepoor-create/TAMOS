'use strict';
const crypto=require('node:crypto');
function attachSecurityEvents({q,one,run,json,fail,notifyUser,revoke,limited}){
 function describe(req){
  const ua=String(req.headers['user-agent']||''),named=String(req.headers['x-device-name']||'').replace(/[\x00-\x1f]/g,'').slice(0,80);
  const os=/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/iPhone|iPad/i.test(ua)?'iOS':/Mac OS/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'Неизвестная ОС';
  const platform=/Mobile|iPhone|Android/i.test(ua)?'Мобильное устройство':'Компьютер';
  return {device:named||os,platform,os,location:'Не определено'};
 }
 function record(userId,kind,requestId,meta={}){
  const eventId=crypto.randomUUID(),key=String(requestId||eventId),m=meta.device?meta:describe(meta.req||{headers:{}});
  const inserted=run('INSERT OR IGNORE INTO security_events(id,user_id,kind,created,device,platform,os,location,request_id,session_id) VALUES(?,?,?,?,?,?,?,?,?,?)',eventId,userId,kind,Date.now(),m.device||'',m.platform||'',m.os||'',m.location||'Не определено',key,meta.session_id||null);
  if(inserted.changes){run('INSERT INTO security_push_outbox(event_id,user_id,next_attempt) VALUES(?,?,?)',eventId,userId,Date.now());run('DELETE FROM security_push_outbox WHERE event_id IN (SELECT id FROM security_events WHERE created<?)',Date.now()-86400000);}
  return one('SELECT id FROM security_events WHERE user_id=? AND kind=? AND request_id=?',userId,kind,key).id;
 }
 function emit(userId,eventId){
  const row=one('SELECT id,kind,device,created FROM security_events WHERE id=? AND user_id=?',eventId,userId);if(!row)return;
  if(run('UPDATE security_events SET notified_at=? WHERE id=? AND user_id=? AND notified_at IS NULL',Date.now(),eventId,userId).changes)notifyUser(userId,{type:'security',eventId:row.id,kind:row.kind,device:row.device,created:row.created});
 }
 function event(userId,kind,key,meta){const id=record(userId,kind,key,meta);queueMicrotask(()=>emit(userId,id));return id;}
 const failedAttempts=new Map();
 function failed(user,req,ip){
  if(!user)return;const now=Date.now(),key=user.id+':'+crypto.createHash('sha256').update(String(ip)).digest('hex');
  if(failedAttempts.size>5000)for(const [k,v]of failedAttempts)if(v.until<now)failedAttempts.delete(k);
  if(failedAttempts.size>5000)failedAttempts.delete(failedAttempts.keys().next().value);
  let b=failedAttempts.get(key);if(!b||b.until<now){b={count:0,until:now+600000};failedAttempts.set(key,b);}b.count++;
  if(b.count>=5&&!one("SELECT 1 FROM security_events WHERE user_id=? AND kind='login_failures' AND created>?",user.id,now-3600000))event(user.id,'login_failures','failed:'+Math.floor(now/3600000),describe(req));
 }
 function trusted(user,req){if(!one('SELECT 1 FROM trusted_devices WHERE user_id=? AND device_hash=?',user.id,req.sferaDevice))fail(403,'Подтверждение доступно только с доверенного устройства');}
 function route(req,res,url,user,b,respond=json){
  const p=url.pathname;
  if(p==='/api/security/summary'&&req.method==='GET'){respond(res,{unread:one('SELECT count(*) n FROM security_events WHERE user_id=? AND read_at IS NULL',user.id).n,pending:one("SELECT count(*) n FROM login_challenges WHERE user_id=? AND status='pending' AND expires>? AND attempts<5",user.id,Date.now()).n});return true;}
  if(p==='/api/security/events'&&req.method==='GET'){
   const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(before)||before<0)fail(400,'Неверная дата');
   const beforeId=(url.searchParams.get('beforeId')||'~').slice(0,64);
   const rows=q('SELECT id,kind,created,device,platform,os,location,session_id,read_at,response FROM security_events WHERE user_id=? AND (created<? OR (created=? AND id<?)) ORDER BY created DESC,id DESC LIMIT 100',user.id,before,before,beforeId);
   respond(res,rows.map(e=>({...e,delivery:q('SELECT status,client_status FROM push_events WHERE security_id=? AND user_id=?',e.id,user.id)})));return true;
  }
  const detail=p.match(/^\/api\/security\/events\/([a-f0-9-]{36})$/);
  if(detail&&req.method==='GET'){const e=one('SELECT id,kind,created,device,platform,os,location,session_id,read_at,response FROM security_events WHERE id=? AND user_id=?',detail[1],user.id);if(!e)fail(404,'Событие не найдено');respond(res,{...e,delivery:q('SELECT status,client_status FROM push_events WHERE security_id=? AND user_id=?',e.id,user.id)});return true;}
  if(p==='/api/security/events/read'&&req.method==='POST'){
   if(!Array.isArray(b.ids)||b.ids.length>100||b.ids.some(x=>typeof x!=='string'))fail(400,'Укажите события');
   for(const id of b.ids)run('UPDATE security_events SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?',Date.now(),id,user.id);
   respond(res,{ok:true});return true;
  }
  const response=p.match(/^\/api\/security\/events\/([\w-]+)\/(confirm|reject)$/);
  if(response&&req.method==='POST'){
   const e=one('SELECT * FROM security_events WHERE id=? AND user_id=?',response[1],user.id);if(!e)fail(404,'Событие не найдено');
   if(!['login_new','login_unusual'].includes(e.kind))fail(400,'У этого события нет подтверждения');
   if(e.response)fail(409,'Событие уже обработано');
   if(response[2]==='reject'&&e.session_id){const s=one('SELECT * FROM sessions WHERE session_id=? AND user_id=?',e.session_id,user.id);if(s?.hash===user.session_hash)fail(409,'Это текущий сеанс. Проверьте остальные устройства и смените пароль.');if(s){revoke(s.hash);event(user.id,'session_revoked',e.id,{device:s.device,platform:s.platform,os:s.os,location:s.location});}}
   run('UPDATE security_events SET response=?,responded_at=?,read_at=COALESCE(read_at,?) WHERE id=? AND user_id=? AND response IS NULL',response[2],Date.now(),Date.now(),e.id,user.id);notifyUser(user.id,{type:'security-updated'});respond(res,{ok:true});return true;
  }
  if(p==='/api/security/requests'&&req.method==='GET'){
   if(!one('SELECT 1 FROM trusted_devices WHERE user_id=? AND device_hash=?',user.id,req.sferaDevice)){respond(res,[]);return true;}
   // Keep the existing code API for older installed clients; codes never enter events or push.
   respond(res,q("SELECT id,code,expires,device_name,status FROM login_challenges WHERE user_id=? AND expires>? AND attempts<5 AND status IN ('pending','approved') ORDER BY expires",user.id,Date.now()));return true;
  }
  const decision=p.match(/^\/api\/security\/requests\/([\w-]+)\/(approve|deny)$/);
  if(decision&&req.method==='POST'){
   limited('security-decision:'+user.id,30,600000);trusted(user,req);
   const c=one('SELECT * FROM login_challenges WHERE id=? AND user_id=?',decision[1],user.id);if(!c)fail(404,'Запрос не найден');
   const status=decision[2]==='approve'?'approved':'denied';
   const updated=run("UPDATE login_challenges SET status=?,decided_by_device=?,decided_at=? WHERE id=? AND user_id=? AND status='pending' AND expires>? AND attempts<5",status,req.sferaDevice,Date.now(),c.id,user.id,Date.now());
   if(!updated.changes)fail(409,'Запрос уже обработан или истёк');
   event(user.id,status==='approved'?'login_request_approved':'login_request_denied',c.id,{device:c.device_name});respond(res,{ok:true,status});return true;
  }
  return false;
 }
 return {record,emit,event,describe,failed,route};
}
module.exports={attachSecurityEvents};
