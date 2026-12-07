'use strict';
const {failure}=require('../../public/network-router.js');
const {validId}=require('./identity.cjs');
// Only the native selected credential and a fresh authenticated /me response can
// create this binding. Renderer-supplied usernames and IDs are not evidence.
class AccountBinding {
 constructor(peer,origin){this.peer=peer;this.store=peer.store;this.origin=origin;}
 state(account){const saved=this.store.get('account-binding');if(!saved)return null;const me=this.peer.identity.public();if(saved.origin!==this.origin||saved.device!==me.device||saved.fingerprint!==me.fingerprint||this.store.get('binding')?.user!==saved.user.id||account&&account.userId!==saved.user.id)throw failure('ACCOUNT_MISMATCH','Этот защищённый профиль принадлежит другому аккаунту или устройству');return saved;}
 commit(account,user){if(!account||!validId(user?.id)||user.id!==account.userId||this.store.get('local-profile'))throw failure('ACCOUNT_MISMATCH','Локальный профиль и другой аккаунт не заменяются автоматически');const old=this.state(account);if(old)return old;return this.store.transaction(()=>{this.peer.bind(user.id,user.name||user.username);const me=this.peer.identity.public();const value={version:1,origin:this.origin,user:{id:user.id,name:String(user.name||user.username).slice(0,80),username:String(user.username||'').slice(0,32)},device:me.device,fingerprint:me.fingerprint,verifiedAt:Date.now(),verification:'authenticated-central-session'};this.store.put('account-binding',value);this.peer.fault('before-account-binding-commit');return value;});}
}
module.exports={AccountBinding};
