// JavaScript, channel-live.cjs, authenticated one-way broadcasts: one publisher and a bounded audience, never a group mesh.
'use strict';
const crypto=require('node:crypto');
function attach({q,one,run,json,fail,channels,groups,notifyUser,changed,limited}){
 const clock=()=>Date.now(),limit=8,lease=90000;
 function active(cid){return one('SELECT * FROM channel_broadcasts WHERE chat_id=? AND ended=0 AND expires>?',cid,clock());}
 function room(id){const r=one('SELECT * FROM channel_broadcasts WHERE id=? AND ended=0 AND expires>?',id,clock());if(!r)fail(410,'Трансляция завершена');groups.active(r.chat_id);return r;}
 function viewers(r){return q('SELECT user_id,seen FROM channel_broadcast_viewers WHERE room_id=? AND seen>?',r.id,clock()-45000);}
 function card(r,uid){return {id:r.id,channel:r.chat_id,host:r.host,created:r.created,expires:r.expires,viewerLimit:limit,viewerCount:viewers(r).length,...uid===r.host?{viewers:viewers(r).map(v=>v.user_id)}:{}};}
 function roster(r){notifyUser(r.host,{type:'channel-live-roster',chat:r.chat_id,room:card(r,r.host)});}
 function end(r,actor=r.host){run('UPDATE channel_broadcasts SET ended=1 WHERE id=?',r.id);for(const uid of new Set([r.host,...q('SELECT user_id FROM channel_broadcast_viewers WHERE room_id=?',r.id).map(v=>v.user_id)]))notifyUser(uid,{type:'channel-live-ended',chat:r.chat_id,room:r.id});channels.audit(r.chat_id,actor,'broadcast-end',r.id);changed(r.chat_id);}
 function removed(cid,uid){const r=active(cid);if(!r)return;if(r.host===uid){end(r);return;}run('DELETE FROM channel_broadcast_viewers WHERE room_id=? AND user_id=?',r.id,uid);notifyUser(uid,{type:'channel-live-ended',chat:cid,room:r.id});roster(r);}
 function deleted(cid){const r=active(cid);if(r)end(r);}
 function route(req,res,url,user,b){const m=url.pathname.match(/^\/api\/channel-live\/(active|start|join|heartbeat|leave|end|signal)$/);if(!m)return false;if(req.method!=='POST')fail(405,'Нужен POST');const op=m[1],uid=user.id;limited('channel-live:'+uid,900);
  if(op==='active'){channels.channel(b.channel,uid);const r=active(b.channel);json(res,{room:r?card(r,uid):null});return true;}
  if(op==='start'){channels.requireRight(b.channel,uid,'manage_calls');if(active(b.channel))fail(409,'В канале уже идёт трансляция');for(const old of q('SELECT * FROM channel_broadcasts WHERE chat_id=? AND ended=0',b.channel))end(old);const id=crypto.randomUUID(),now=clock();run('INSERT INTO channel_broadcasts VALUES(?,?,?,?,?,?,0)',id,b.channel,uid,user.session_hash,now,now+lease);channels.audit(b.channel,uid,'broadcast-start',id);groups.service(b.channel,'В канале началась трансляция.',{kind:'channel-live',room:id});changed(b.channel);json(res,card(room(id),uid),201);return true;}
  const r=room(b.room);channels.channel(r.chat_id,uid);const host=uid===r.host;
  if(op==='end'){channels.requireRight(r.chat_id,uid,'manage_calls');end(r,uid);json(res,{ok:true});return true;}
  if(host){if(r.session_hash!==user.session_hash)fail(409,'Трансляция открыта на другом устройстве');if(!channels.allowed(r.chat_id,uid,'manage_calls')){end(r);fail(403,'Право вести трансляцию отозвано');}}
  const current=one('SELECT * FROM channel_broadcast_viewers WHERE room_id=? AND user_id=?',r.id,uid);
  if(op==='join'){if(!host){if(current&&current.session_hash!==user.session_hash&&current.seen>clock()-45000)fail(409,'Просмотр открыт на другом устройстве');if((!current||current.seen<=clock()-45000)&&viewers(r).length>=limit)fail(409,'Все восемь мест зрителей заняты');run('INSERT INTO channel_broadcast_viewers VALUES(?,?,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET session_hash=excluded.session_hash,seen=excluded.seen',r.id,uid,user.session_hash,clock());roster(r);}json(res,card(r,uid));return true;}
  if(!host&&(!current||current.session_hash!==user.session_hash||current.seen<clock()-45000))fail(403,'Сначала присоединитесь к трансляции');
  if(op==='heartbeat'){if(host)run('UPDATE channel_broadcasts SET expires=? WHERE id=?',clock()+lease,r.id);else run('UPDATE channel_broadcast_viewers SET seen=? WHERE room_id=? AND user_id=?',clock(),r.id,uid);json(res,card(room(r.id),uid));return true;}
  if(op==='leave'){if(host)end(r);else{run('DELETE FROM channel_broadcast_viewers WHERE room_id=? AND user_id=?',r.id,uid);roster(r);}json(res,{ok:true});return true;}
  if(op==='end'){if(!host)fail(403,'Завершить может ведущий');end(r);json(res,{ok:true});return true;}
  if(op==='signal'){if(!['offer','answer','ice'].includes(b.action)||typeof b.peer!=='string'||b.peer===uid||JSON.stringify(b.payload??null).length>180000)fail(400,'Неверный сигнал');if(host){if(b.action==='answer')fail(403,'Ведущий отправляет предложение');const v=one('SELECT * FROM channel_broadcast_viewers WHERE room_id=? AND user_id=? AND seen>?',r.id,b.peer,clock()-45000);if(!v)fail(403,'Зритель вышел');channels.channel(r.chat_id,b.peer);}else if(b.peer!==r.host||b.action==='offer')fail(403,'Зрителю доступен только ответ ведущему');notifyUser(b.peer,{type:'channel-live-signal',chat:r.chat_id,room:r.id,from:uid,action:b.action,payload:b.payload??null});json(res,{ok:true});return true;}
  fail(405,'Метод не поддерживается');
 }
 const timer=setInterval(()=>{for(const r of q('SELECT * FROM channel_broadcasts WHERE ended=0')){if(r.expires<=clock()||!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',r.chat_id,r.host)||!channels.allowed(r.chat_id,r.host,'manage_calls')){end(r);continue;}const old=q('SELECT user_id FROM channel_broadcast_viewers WHERE room_id=? AND seen<=?',r.id,clock()-45000);if(old.length){run('DELETE FROM channel_broadcast_viewers WHERE room_id=? AND seen<=?',r.id,clock()-45000);roster(r);}}},10000);timer.unref();channels.bindBroadcast(removed,deleted);
 return {route,removed,deleted};
}
module.exports={attach};
