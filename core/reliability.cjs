'use strict';
const crypto=require('node:crypto');
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
function requestHash(chat,body) { const data={chat};for(const key of ['text','attachment','reply','forward','poll','scheduled','presentation','duration','album','voice','sticker','stickerId','forward_hide_author','forward_hide_caption','forward_text','topic_id'])if(body[key]!==undefined)data[key]=body[key];return crypto.createHash('sha256').update(JSON.stringify(canonical(data))).digest('hex'); }
function attachReliability({db,q,one,run,fail,member,json,online,notifyChat,audit,onRead,messageVisible=()=>true}) {
  function revoke(hash) {const old=one('SELECT user_id,device_hash FROM sessions WHERE hash=?',hash);run('DELETE FROM sessions WHERE hash=?',hash);if(old?.device_hash&&!one('SELECT 1 FROM sessions WHERE user_id=? AND device_hash=? AND expires>?',old.user_id,old.device_hash,Date.now())){run('DELETE FROM trusted_devices WHERE user_id=? AND device_hash=?',old.user_id,old.device_hash);run('DELETE FROM login_challenges WHERE user_id=? AND device_hash=?',old.user_id,old.device_hash);}for(const sockets of online.values())for(const ws of sockets)if(ws.sessionHash===hash)ws.close(4001,'Session revoked');}
  async function route(req,res,url,user,body) {
    const p=url.pathname;
    if(p==='/api/sessions'&&req.method==='GET'){json(res,q('SELECT session_id id,created,last_seen,device,platform,os,location,expires,hash=? current FROM sessions WHERE user_id=? AND expires>? ORDER BY created DESC',user.session_hash,user.id,Date.now()));return true;}
    if(p==='/api/sessions'&&req.method==='DELETE'&&url.searchParams.get('others')==='1'){const targets=q('SELECT hash,session_id,device,platform,os,location FROM sessions WHERE user_id=? AND hash!=?',user.id,user.session_hash);for(const s of targets){revoke(s.hash);audit?.(user.id,'session_revoked',s.session_id,s);}json(res,{ok:true});return true;}
    const session=p.match(/^\/api\/sessions\/([\w-]+)$/);
    if(session&&req.method==='DELETE'){const s=one('SELECT hash,session_id,device,platform,os,location FROM sessions WHERE session_id=? AND user_id=?',session[1],user.id);if(!s)fail(404,'Сеанс не найден');revoke(s.hash);audit?.(user.id,'session_revoked',s.session_id,s);json(res,{ok:true});return true;}
    const ack=p.match(/^\/api\/chats\/([\w-]+)\/(ack|read)$/);
    if(ack&&req.method==='POST'){
      const cid=ack[1],prior=member(cid,user.id),seq=body.through_seq;
      if(!Number.isSafeInteger(seq)||seq<0)fail(400,'Укажите номер последнего полученного сообщения');
      const message=seq?one('SELECT * FROM messages WHERE chat_id=? AND seq=? AND scheduled=0',cid,seq):null;
      if(seq&&(!message||!messageVisible(message,user.id)))fail(400,'Неизвестная граница подтверждения');
      if(ack[2]==='read')run('UPDATE members SET delivered_seq=max(delivered_seq,?),read_seq=max(read_seq,?),last_read=max(last_read,COALESCE((SELECT created FROM messages WHERE seq=?),0)) WHERE chat_id=? AND user_id=?',seq,seq,seq,cid,user.id);
      else run('UPDATE members SET delivered_seq=max(delivered_seq,?) WHERE chat_id=? AND user_id=?',seq,cid,user.id);
      if(ack[2]==='read')onRead?.(cid,user.id,seq);
      const receipt=one('SELECT user_id,delivered_seq,read_seq,last_read FROM members WHERE chat_id=? AND user_id=?',cid,user.id);
      if(receipt.delivered_seq!==prior.delivered_seq||receipt.read_seq!==prior.read_seq||receipt.last_read!==prior.last_read)notifyChat(cid,{type:'receipt',chat:cid,receipt});
      json(res,{ok:true,receipt});return true;
    }
    if(p==='/api/sync'&&req.method==='GET'){
      const after=Number(url.searchParams.get('after')||0);if(!Number.isSafeInteger(after)||after<0)fail(400,'Неверный курсор');
      const head=one('SELECT COALESCE(max(seq),0) seq FROM changes').seq;
      if(after>head){json(res,{cursor:head,reset:true,changes:[],hasMore:false});return true;}
      const rows=q('SELECT c.seq,c.chat_id,c.kind,EXISTS(SELECT 1 FROM members m WHERE m.chat_id=c.chat_id AND m.user_id=?) visible FROM changes c WHERE c.seq>? ORDER BY c.seq LIMIT 201',user.id,after);
      const page=rows.slice(0,200);const visible=page.filter(c=>c.visible).map(({visible,...change})=>change);
      json(res,{cursor:page.at(-1)?.seq||head,changes:visible,hasMore:rows.length>200,reset:false});return true;
    }
    return false;
  }
  return {route,revoke};
}
module.exports={attachReliability,requestHash};
