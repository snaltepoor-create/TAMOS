'use strict';
function attachCalls({q,one,run,json,fail,canPost,member,privacyAllowed,notifyUser}){
 function allowed(c,user){if(!c||![c.caller,c.callee].includes(user.id))fail(404,'Звонок не найден');member(c.chat_id,user.id);return c;}
 function status(c){for(const uid of [c.caller,c.callee])notifyUser(uid,{type:'call-status',callId:c.id,chat:c.chat_id,state:c.state});}
 function finish(c,state){run('UPDATE call_sessions SET state=?,expires=? WHERE id=?',state,Date.now(),c.id);c.state=state;status(c);for(const uid of [c.caller,c.callee])notifyUser(uid,{type:"signal",callId:c.id,chat:c.chat_id,from:uid===c.caller?c.callee:c.caller,action:state==="declined"?"busy":"hangup"});}
 function expire(){for(const c of q("SELECT * FROM call_sessions WHERE state IN ('ringing','accepted') AND expires<?",Date.now()))finish(c,c.state==='ringing'?'missed':'ended');run('DELETE FROM call_sessions WHERE created<?',Date.now()-7*86400000);}
 function identity(uid,viewer){const row=one('SELECT name,username,avatar FROM users WHERE id=?',uid);return {name:row.name,username:row.username||'',avatar:privacyAllowed(uid,viewer,'photo')?(row.avatar||''):''};}
 function snapshot(c,user){return {id:c.id,chat:c.chat_id,caller:c.caller,callee:c.callee,video:!!c.video,state:c.state,expires:c.expires,acceptedHere:c.accepted_session===user.session_hash,...identity(c.caller,user.id),...(user.id===c.callee&&c.state==='ringing'?{offer:JSON.parse(c.offer)}:{})};}
 function route(req,res,url,user,b){if(url.pathname==='/api/calls/pending'&&req.method==='GET'){expire();json(res,q("SELECT * FROM call_sessions WHERE callee=? AND state='ringing' AND expires>?",user.id,Date.now()).filter(c=>{try{member(c.chat_id,user.id);return true;}catch{return false;}}).map(c=>snapshot(c,user)));return true;}
  const m=url.pathname.match(/^\/api\/calls\/([a-f0-9-]{36})(?:\/(decline|heartbeat|end))?$/);if(!m)return false;expire();const c=allowed(one('SELECT * FROM call_sessions WHERE id=?',m[1]),user);if(['heartbeat','end'].includes(m[2])&&req.method==='POST'){if(user.session_hash!==c.caller_session&&user.session_hash!==c.accepted_session)fail(403,'Звонок открыт на другом устройстве');if(c.state==='accepted'){if(m[2]==='end')finish(c,'ended');else run('UPDATE call_sessions SET expires=? WHERE id=?',Date.now()+180000,c.id);}json(res,{state:c.state,ok:true});return true;}if(m[2]==='decline'&&req.method==='POST'){if(c.callee!==user.id)fail(403,'Нет доступа');if(c.state==='ringing')finish(c,'declined');json(res,{ok:true});return true;}if(req.method!=='GET')fail(405,'Метод не поддерживается');json(res,snapshot(c,user));return true;
 }
 function signal(b,user){
  if(b.action==='offer'){
   const chat=canPost(b.chat,user.id);
   if(chat.kind!=='direct'||b.to===user.id)fail(400,'Неверный адресат');
   member(b.chat,b.to);
   if(one('SELECT 1 FROM agent_accounts WHERE user_id=?',b.to))fail(403,'Звонки с ИИ пока недоступны');
  }
  if(typeof b.callId!=='string'){if(b.action==='offer')return false;const legacy=one("SELECT id FROM call_sessions WHERE chat_id=? AND state IN ('ringing','accepted') AND ((caller=? AND callee=?) OR (caller=? AND callee=?))",b.chat,user.id,b.to,b.to,user.id);if(!legacy)return false;b={...b,callId:legacy.id};}if(!/^[a-f0-9-]{36}$/.test(b.callId))fail(400,'Неверный звонок');expire();let c=one('SELECT * FROM call_sessions WHERE id=?',b.callId);
  if(b.action==='offer'){
   if(c)fail(409,'Вызов уже создан');if(!privacyAllowed(b.to,user.id,'calls'))fail(403,'Собеседник ограничил звонки');if(q("SELECT id FROM call_sessions WHERE state IN ('ringing','accepted') AND (caller IN (?,?) OR callee IN (?,?))",user.id,b.to,user.id,b.to).length)fail(409,'Собеседник занят');if(b.payload?.type!=='offer'||typeof b.payload.sdp!=='string'||b.payload.sdp.length>100000)fail(400,'Не удалось создать звонок');const now=Date.now();run("INSERT INTO call_sessions(id,chat_id,caller,callee,caller_session,state,offer,video,created,expires) VALUES(?,?,?,?,?,'ringing',?,?,?,?)",b.callId,b.chat,user.id,b.to,user.session_hash,JSON.stringify(b.payload),b.video?1:0,now,now+60000);c=one('SELECT * FROM call_sessions WHERE id=?',b.callId);
  }else{allowed(c,user);if(c.chat_id!==b.chat||![c.caller,c.callee].includes(b.to)||b.to===user.id)fail(403,'Нет доступа');if(!['ringing','accepted'].includes(c.state))return true;canPost(c.chat_id,user.id);
   if(b.action==='heartbeat'){if(user.session_hash===c.caller_session||user.session_hash===c.accepted_session)run('UPDATE call_sessions SET expires=? WHERE id=?',Date.now()+180000,c.id);return true;}
   if(b.action==='answer'){if(user.id!==c.callee)fail(403,'Нет доступа');if(c.accepted_session&&c.accepted_session!==user.session_hash)fail(409,'Звонок принят на другом устройстве');if(c.state==='accepted')return true;run("UPDATE call_sessions SET accepted_session=?,state='accepted',expires=? WHERE id=? AND state='ringing'",user.session_hash,Date.now()+180000,c.id);c=one('SELECT * FROM call_sessions WHERE id=?',c.id);status(c);}
   if(user.id===c.caller&&user.session_hash!==c.caller_session||user.id===c.callee&&c.accepted_session&&user.session_hash!==c.accepted_session)return true;
   if(['hangup','busy'].includes(b.action)){finish(c,b.action==='busy'?'declined':'ended');return true;}
   if(!['answer','ice','restart','restart-answer','presentation'].includes(b.action))fail(400,'Неизвестный сигнал');
  }
  notifyUser(b.to,{type:'signal',callId:c.id,chat:c.chat_id,from:user.id,...(b.action==='offer'?identity(user.id,b.to):{name:one('SELECT name FROM users WHERE id=?',user.id).name}),action:b.action,payload:b.payload,video:!!c.video});return true;
 }
 const timer=setInterval(expire,5000);timer.unref();return {route,signal};
}
module.exports={attachCalls};
