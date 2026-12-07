'use strict';
const crypto=require('node:crypto');
const {hash,validId}=require('./identity.cjs');
const {POLICY}=require('./policy.cjs');
const {failure}=require('../../public/network-router.js');
const protectedKey=(key,user)=>typeof key==='string'&&key.length<=200&&key.startsWith(user+':')&&/^(outbox:|peer:|cache:|community-create:(group|channel)$|drafts$|synced-drafts$|chats$|profile$|contacts$|cursor$)/.test(key.slice(user.length+1));
// Passive bodies only: no timer, send method, or queue enumeration. IndexedDB
// owns queue membership; refs here cannot cause delivery on their own.
class BodyVault {
  constructor(peer){this.peer=peer;this.store=peer.store;}
  check(key){const user=this.store.get('binding')?.user;if(!user||!protectedKey(key,user))throw failure('INVALID_STORAGE_KEY','Недопустимый ключ локального тела');return user;}
  seal({key,value}){const user=this.check(key),text=JSON.stringify(value);if(!text||Buffer.byteLength(text)>POLICY.bodyBytes)throw failure('STORAGE_QUOTA','Локальная запись больше 4 МиБ');
    return this.store.transaction(()=>{const index='body-index:'+hash(key),old=this.store.get(index),ref=old?.ref||crypto.randomUUID(),record={key,user,value,bytes:Buffer.byteLength(text),updated:this.peer.now()};
      const rows=this.store.list('body-index:');if(!old&&rows.length>=POLICY.bodies||rows.reduce((s,r)=>s+(r.bytes||0),0)-(old?.bytes||0)+record.bytes>POLICY.totalBodyBytes)throw failure('STORAGE_QUOTA','Защищённое локальное хранилище заполнено');
      this.store.put('body:'+ref,record);this.store.put(index,{ref,key,user,bytes:record.bytes});this.peer.fault('before-body-commit');return {__sferaProtected:3,ref};
    });}
  open({key,ref}){this.check(key);if(!validId(ref))throw failure('INVALID_STORAGE_REF','Неверная ссылка');const row=this.store.get('body:'+ref);if(!row||row.key!==key||row.user!==this.store.get('binding').user)throw failure('SECURE_STORAGE_LOCKED','Защищённое тело недоступно; открытого fallback нет');return row.value;}
  reconcile({refs}){if(!Array.isArray(refs)||refs.length>POLICY.bodies||refs.some(r=>!validId(r)))throw failure('INVALID_STORAGE_REF','Неверный список ссылок');const live=new Set(refs),user=this.store.get('binding')?.user;
    // A grace period covers seal -> IndexedDB COMMIT interruption. Reconciliation
    // is called only after a complete successful scan/migration by the renderer.
    return this.store.transaction(()=>{let removed=0;for(const r of this.store.entries('body:'))if(r.value.user===user&&!live.has(r.key.slice(5))&&r.value.updated+86400000<this.peer.now()){this.store.remove(r.key);this.store.remove('body-index:'+hash(r.value.key));removed++;}return {removed};});}
}
module.exports={BodyVault,protectedKey};
