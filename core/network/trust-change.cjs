'use strict';
const crypto=require('node:crypto');
const {eligible,failure}=require('../../public/network-router.js');
const {validId,hash}=require('./identity.cjs');
class TrustChange {
  constructor(peer){this.peer=peer;this.store=peer.store;}
  plans(){return this.store.list('replacement:');}
  replace({user,fingerprint,decision,rows}){
    if(!validId(user)||!['cancel','resend'].includes(decision)||!Array.isArray(rows)||rows.length>256)throw failure('INVALID_DECISION','Выберите отмену или явную повторную отправку (до 256 ожидающих сообщений)');
    const old=this.store.get('trust:'+user),candidate=old?.candidate;if(!old?.blocked||!candidate)throw failure('KEY_CHANGE_REQUIRED','Нет заблокированной смены ключа');
    const c=this.peer.identity.validate(candidate,{chat:candidate.chat,peer:user});this.peer.identity.confirm(c,fingerprint);
    const existing=this.store.get('replacement:'+user);if(existing)throw failure('DECISION_PENDING','Сначала завершите сохранённое решение');
    const binding=this.store.get('binding');if(rows.some(r=>!r||r.user!==binding.user||r.peer!==user||!eligible(r)||!validId(r.id)||r.id.length<16||!validId(r.chat)||!old.chats.includes(r.chat)||!Number.isSafeInteger(r.created)||r.created<0||r.payload.client_id!==r.id||r.payload.text.length>16000||r.transport==='central')||new Set(rows.map(r=>r.id)).size!==rows.length)throw failure('INVALID_MESSAGE','Неверные ожидающие сообщения');
    const durable=this.store.list('out:').filter(r=>r.peer===old.device&&!r.delivered&&!r.cancelled&&r.row.created+30*86400000>=this.peer.now());if(durable.some(r=>!rows.some(x=>x.id===r.row.id)))throw failure('PENDING_INCOMPLETE','Нужен полный список ожидающих сообщений старой сессии');
    return this.store.transaction(()=>{const plan={id:crypto.randomUUID(),user,oldFingerprint:old.fingerprint,newFingerprint:c.fingerprint,decision,at:this.peer.now(),oldIds:rows.map(r=>r.id),rows:decision==='resend'?rows.map(r=>{const id=crypto.randomUUID();return {...r,id,created:this.peer.now(),payload:{...r.payload,client_id:id},status:'queued',transport:'p2p',error:null};}):[]};
      for(const row of rows){const record=this.store.get('out:'+row.id);if(record){if(record.peer!==old.device||record.request!==hash([row.id,row.user,row.peer,row.chat,row.payload.text,row.created]))throw failure('ID_CONFLICT','Очередь изменилась; обновите решение');record.cancelled=true;this.store.put('out:'+row.id,record);this.store.remove('pending:'+row.id);}}
      this.peer.identity.saveTrust(c,old);for(const prefix of ['session:','session-meta:'])for(const r of this.store.entries(prefix+old.device+':'))this.store.remove(r.key);this.store.remove('active:'+old.device);this.store.remove('inbound-rate:'+old.device);
      this.store.put('replacement:'+user,plan);this.store.put('trust-decision:'+user,{...plan,rows:undefined,oldIds:undefined});this.peer.fault('before-trust-commit');return plan;
    });
  }
  applied({user,id}){const plan=this.store.get('replacement:'+user);if(plan?.id!==id)throw failure('INVALID_DECISION','Неверное подтверждение миграции очереди');this.store.remove('replacement:'+user);return {ok:true};}
}
module.exports={TrustChange};
