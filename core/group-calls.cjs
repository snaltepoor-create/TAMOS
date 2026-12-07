// JavaScript, group-calls.cjs, authenticated signaling for a four-device WebRTC group videochat.
'use strict';
const crypto=require('node:crypto');
function attach({q,one,run,json,fail,groups,notifyUser,changed,publicUser}){
 const clock=()=>Date.now(),ttl=180000;
 function get(rid){const r=one('SELECT * FROM group_call_rooms WHERE id=?',rid);if(!r||r.ended||r.expires<=clock())fail(410,'Видеочат завершён');groups.active(r.chat_id);return r;}
 function card(r){return JSON.parse(r.card);}
 function broadcast(r,type='group-call-roster'){const value=card(r);for(const uid of value.members)if(one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',r.chat_id,uid))notifyUser(uid,{type,room:value,chat:r.chat_id});}
 function check(r,uid){groups.group(r.chat_id,uid);if(!card(r).members.includes(uid))fail(403,'Сначала присоединитесь к видеочату');}
 function fromCard(v){if(!v||typeof v.id!=='string')fail(400,'Не указан видеочат');return get(v.id);}
 function update(r,next){run('UPDATE group_call_rooms SET card=? WHERE id=?',JSON.stringify(next),r.id);r.card=JSON.stringify(next);return r;}
 function end(r){run('UPDATE group_call_rooms SET ended=1 WHERE id=?',r.id);broadcast(r,'group-call-ended');changed(r.chat_id);}
 function removeMember(cid,uid){for(const r of q('SELECT * FROM group_call_rooms WHERE chat_id=? AND ended=0 AND expires>?',cid,clock())){if(r.creator===uid){end(r);continue;}const v=card(r);if(!v.members.includes(uid))continue;v.members=v.members.filter(u=>u!==uid);update(r,v);run('DELETE FROM group_call_members WHERE room_id=? AND user_id=?',r.id,uid);broadcast(r);}}
 function route(req,res,url,user,b){const m=url.pathname.match(/^\/api\/group-calls\/(participants|create|inspect|ready|join|leave|end|signal|active)$/);if(!m)return false;if(req.method!=='POST')fail(405,'Нужен POST');const op=m[1],uid=user.id;
  if(op==='participants'){groups.group(b.community,uid);json(res,q('SELECT u.* FROM users u JOIN members m ON m.user_id=u.id WHERE m.chat_id=?',b.community).map(u=>({user:u.id,name:u.name,...publicUser(u,uid)})));return true;}
  if(op==='active'){groups.group(b.community,uid);const r=one('SELECT * FROM group_call_rooms WHERE chat_id=? AND ended=0 AND expires>? ORDER BY created DESC LIMIT 1',b.community,clock());json(res,r?{room:card(r)}:{room:null});return true;}
  if(op==='create'){
   const c=groups.group(b.community,uid);groups.requireRight(c.id,uid,'manage_calls');if(one('SELECT 1 FROM group_call_rooms WHERE chat_id=? AND ended=0 AND expires>?',c.id,clock()))fail(409,'В группе уже идёт видеочат');
   if(!Array.isArray(b.members)||b.members.length>3||b.members.some(u=>typeof u!=='string'))fail(400,'До четырёх устройств в видеочате');const members=[...new Set([uid,...b.members])].sort();for(const who of members)groups.group(c.id,who);
   const rid=crypto.randomUUID(),issued=clock(),value={v:1,server:true,id:rid,community:c.id,creator:uid,members,issued,expires:issued+86400000};
   groups.atomic(()=>{run('INSERT INTO group_call_rooms VALUES(?,?,?,?,?,0,?)',rid,c.id,uid,JSON.stringify(value),issued+ttl,issued);for(const who of members)run('INSERT INTO group_call_members VALUES(?,?,?,?)',rid,who,who===uid?user.session_hash:null,who===uid?issued:0);groups.service(c.id,'В группе начался видеочат.',{kind:'videochat',room:rid});});changed(c.id);json(res,value,201);return true;
  }
  if(op==='signal'){
   const v=b.signal,r=fromCard(v?.room);check(r,uid);const own=one('SELECT * FROM group_call_members WHERE room_id=? AND user_id=?',r.id,uid);if(own?.session_hash!==user.session_hash)fail(409,'Видеочат открыт на другом устройстве');
   if(typeof b.peer!=='string'||b.peer===uid||!card(r).members.includes(b.peer))fail(403,'Неверный адресат');groups.group(r.chat_id,b.peer);
   if(!v||!['offer','answer','ice','restart','restart-answer','heartbeat','room-join','room-end','hangup','decline','cancel','busy'].includes(v.action)||typeof v.callId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(v.callId)||JSON.stringify(v.payload??null).length>180000)fail(400,'Неверный сигнал');
   if(v.action==='room-end'&&r.creator!==uid&&!groups.rights(r.chat_id,uid).manage_calls)fail(403,'Завершить видеочат может организатор или администратор');
   run('UPDATE group_call_rooms SET expires=? WHERE id=?',clock()+ttl,r.id);run('UPDATE group_call_members SET last_seen=? WHERE room_id=? AND user_id=?',clock(),r.id,uid);
   const payload={callId:v.callId,action:v.action,payload:v.payload??null,video:!!v.video,room:card(r),from:uid,name:one('SELECT name FROM users WHERE id=?',uid).name,created:clock(),expires:clock()+60000};notifyUser(b.peer,{type:'group-call',...payload});json(res,{ok:true});return true;
  }
  let r=fromCard(b.card);groups.group(r.chat_id,uid);
  if(op==='join'){
   r=groups.atomic(()=>{const next=card(r),state=one('SELECT * FROM group_call_members WHERE room_id=? AND user_id=?',r.id,uid);if(state?.session_hash&&state.session_hash!==user.session_hash&&state.last_seen+45000>clock())fail(409,'Видеочат уже открыт на другом устройстве');
    if(!next.members.includes(uid)){if(next.members.length>=4)fail(409,'Видеочат заполнен: максимум четыре устройства');next.members.push(uid);next.members.sort();update(r,next);}
    run('INSERT INTO group_call_members VALUES(?,?,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET session_hash=excluded.session_hash,last_seen=excluded.last_seen',r.id,uid,user.session_hash,clock());run('UPDATE group_call_rooms SET expires=? WHERE id=?',clock()+ttl,r.id);return r;});broadcast(r);json(res,card(r));return true;
  }
  if(op==='end'){if(r.creator!==uid&&!groups.rights(r.chat_id,uid).manage_calls)fail(403,'Недостаточно прав');end(r);json(res,{ok:true});return true;}
  check(r,uid);
  if(op==='ready'){if(typeof b.peer!=='string'||!card(r).members.includes(b.peer))fail(403,'Участник не приглашён');groups.group(r.chat_id,b.peer);json(res,{ready:true});return true;}
  if(op==='inspect'){const own=one('SELECT * FROM group_call_members WHERE room_id=? AND user_id=?',r.id,uid);if(own?.session_hash&&own.session_hash===user.session_hash){run('UPDATE group_call_rooms SET expires=? WHERE id=?',clock()+ttl,r.id);run('UPDATE group_call_members SET last_seen=? WHERE room_id=? AND user_id=?',clock(),r.id,uid);}json(res,card(r));return true;}
  if(op==='end'){if(r.creator!==uid&&!groups.rights(r.chat_id,uid).manage_calls)fail(403,'Недостаточно прав');end(r);json(res,{ok:true});return true;}
  if(op==='leave'){const own=one('SELECT * FROM group_call_members WHERE room_id=? AND user_id=?',r.id,uid);if(own?.session_hash&&own.session_hash!==user.session_hash)fail(403,'Видеочат открыт на другом устройстве');run('UPDATE group_call_members SET session_hash=NULL,last_seen=0 WHERE room_id=? AND user_id=?',r.id,uid);const next=card(r);next.members=next.members.filter(w=>w!==uid);update(r,next);if(uid===r.creator||!next.members.length)end(r);else broadcast(r);json(res,{ok:true});return true;}
  fail(405,'Действие недоступно');
 }
 const timer=setInterval(()=>{for(const r of q('SELECT * FROM group_call_rooms WHERE ended=0 AND expires<=?',clock()))end(r);},10000);timer.unref();
 return {route,removeMember};
}
module.exports={attach};
