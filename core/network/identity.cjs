'use strict';
const crypto=require('node:crypto');
const {failure}=require('../../public/network-router.js');
const {POLICY}=require('./policy.cjs');
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const hash=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const fingerprint=p=>hash(['sfera-device-v2',p.ed,p.curve]);
const deviceId=p=>'d-'+fingerprint(p);
const cryptoMetrics={};
const olm=value=>{const at=performance.now();try{return JSON.parse(require('./olm/pkg/sfera_olm.js').invoke(JSON.stringify(value)));}catch{throw Object.assign(failure('E2EE_REJECTED','Проверка зашифрованного сообщения или ключа не пройдена'),{operation:value.op});}finally{const m=cryptoMetrics[value.op]??={count:0,ms:0};m.count++;m.ms+=performance.now()-at;}};
const invitationText=c=>JSON.stringify(['sfera-invitation',c.v,c.protocol,c.identity,c.device,c.ed,c.curve,c.user,c.name,c.target,c.chat,c.key,c.nonce,c.issued,c.expires]);
const transitionText=(old,c)=>JSON.stringify(['sfera-key-transition-v1',old.device,c.device,c.identity,c.user,c.target,c.chat,c.nonce,c.expires,hash(invitationText(c))]);
class Identity {
  constructor(store,{now=Date.now,fault=()=>{}}={}){
    Object.assign(this,{store,now,fault});
    if(!store.get('identity'))store.transaction(()=>{const a=olm({op:'new'}),i={...a,identity:'u-'+crypto.randomUUID()};i.device=deviceId(i);store.put('identity',i);});
  }
  public(){const {identity,device,ed,curve}=this.store.get('identity');return {identity,device,ed,curve,fingerprint:fingerprint({ed,curve})};}
  bind(user,name){if(!validId(user))throw failure('ACCOUNT_MISMATCH','Не выбран локальный аккаунт');const old=this.store.get('binding');if(old&&old.user!==user)throw failure('ACCOUNT_MISMATCH','Экспериментальный профиль закреплён за другим аккаунтом');if(!old)this.store.put('binding',{user,name:String(name||'').slice(0,80)});return old||{user,name};}
  // Called inside the caller's transaction. Never expires a live invitation.
  cleanup(){const expired=this.store.entries('issued:').filter(r=>r.value.expires+POLICY.skewMs<this.now());if(!expired.length)return;
    const i=this.store.get('identity');i.account=olm({op:'remove_keys',account:i.account,keys:expired.map(r=>r.value.key)}).account;this.store.put('identity',i);for(const r of expired)this.store.remove(r.key);
  }
  invitation({chat,peer}){
    if(!validId(chat)||!validId(peer))throw failure('INVALID_INVITATION','Выберите личный чат');
    return this.store.transaction(()=>{const binding=this.store.get('binding');if(!binding)throw failure('ACCOUNT_MISMATCH','Сначала войдите в локальный аккаунт');
      this.cleanup();if(this.store.count('issued:')>=POLICY.prekeys)throw failure('PREKEY_QUOTA','Все 128 приглашений ещё действуют. Дождитесь использования или истечения срока; действующие ключи не удаляются.');
      const i=this.store.get('identity'),r=olm({op:'invite',account:i.account});i.account=r.account;this.store.put('identity',i);
      const issued=this.now(),c={v:3,protocol:'olm-v1',...this.public(),user:binding.user,name:binding.name,target:peer,chat,key:r.key,nonce:crypto.randomUUID(),issued,expires:issued+POLICY.invitationMs};
      c.signature=olm({op:'sign',account:i.account,text:invitationText(c)}).signature;this.store.put('issued:'+c.key,{key:c.key,nonce:c.nonce,target:c.target,chat:c.chat,expires:c.expires});this.fault('before-invitation-commit');return c;
    });
  }
  validate(value,{chat,peer},target=this.store.get('binding')?.user){
    let c;try{c=typeof value==='string'?JSON.parse(value):value;}catch{throw failure('INVALID_INVITATION','Неверная карточка приглашения');}
    const b={user:target};if(!validId(chat)||!validId(peer)||!validId(target))throw failure('INVALID_INVITATION','Неверный контекст приглашения');
    if(!c||c.v!==3||c.protocol!=='olm-v1'||!validId(c.identity)||!validId(c.device)||!validId(c.nonce)||typeof c.name!=='string'||c.name.length>80||![c.ed,c.curve,c.key].every(k=>typeof k==='string'&&/^[A-Za-z0-9+/]{43}$/.test(k))||typeof c.signature!=='string'||c.signature.length>100||c.chat!==chat||c.user!==peer||c.target!==b?.user||c.device!==deviceId(c)||c.fingerprint!==fingerprint(c)||!Number.isSafeInteger(c.issued)||!Number.isSafeInteger(c.expires)||c.expires-c.issued!==POLICY.invitationMs||c.issued>this.now()+POLICY.skewMs)throw failure('INVALID_INVITATION','Приглашение не соответствует выбранному контакту, чату или версии. Старые карточки нужно обновить.');
    olm({op:'verify',ed:c.ed,signature:c.signature,text:invitationText(c)});
    if(c.expires<this.now())throw failure('INVITATION_EXPIRED','Срок приглашения истёк. Попросите новую карточку.');return c;
  }
  inspect(value,context){
    const c=this.validate(value,context),old=this.store.get('trust:'+c.user);
    if(old&&(old.device!==c.device||old.identity!==c.identity)){
      let signed=false;if(c.transition?.oldDevice===old.device){try{olm({op:'verify',ed:old.ed,signature:c.transition.signature,text:transitionText(old,c)});signed=true;}catch{}}
      this.store.put('trust:'+c.user,{...old,blocked:true,reason:'KEY_CHANGED',candidate:c,transitionVerified:signed});
      throw failure('PEER_KEY_MISMATCH','Ключ контакта изменился. Отправка заблокирована. Сверьте новый отпечаток и явно решите судьбу ожидающих сообщений.');
    }
    return c;
  }
  accept(value,context,confirmed){
    const c=this.inspect(value,context);
    this.confirm(c,confirmed);
    const old=this.store.get('trust:'+c.user);
    if(old?.blocked)throw failure('PEER_KEY_MISMATCH','Доверие заблокировано из-за смены ключа; повторный импорт его не восстанавливает');
    this.saveTrust(c,old);
    return this.peers();
  }
  restore(value,context,confirmed){const c=this.validate(value,context),old=this.store.get('trust:'+c.user);this.confirm(c,confirmed);if(!old?.verified||!old.blocked||old.device!==c.device||old.identity!==c.identity||old.fingerprint!==c.fingerprint||old.ed!==c.ed||old.curve!==c.curve)throw failure('PEER_KEY_MISMATCH','Восстановить можно только прежний проверенный ключ. Новый ключ требует отдельной замены.');this.store.transaction(()=>{this.store.put('trust-audit:'+c.user,{at:this.now(),action:'restore-original',fingerprint:c.fingerprint,candidateFingerprint:old.candidate?.fingerprint});this.saveTrust(c,old);});return this.peers();}
  confirm(c,confirmed){if(typeof confirmed!=='string'||confirmed.replace(/\s/g,'').toLowerCase()!==c.fingerprint)throw failure('VERIFICATION_REQUIRED','Сверьте полный отпечаток по независимому каналу и введите его');}
  saveTrust(c,old){if(!old&&this.store.count('trust:')>=POLICY.peers)throw failure('TRUST_QUOTA','Достигнут предел 64 проверенных контактов');const chats=[...new Set([...(old?.chats||[]),c.chat])];if(chats.length>128)throw failure('TRUST_QUOTA','Достигнут предел чатов контакта');this.store.put('trust:'+c.user,{...c,verified:true,blocked:false,chats,verifiedAt:this.now()});}
  signTransition(value,context){const b=this.store.get('binding');let c;try{c=typeof value==='string'?JSON.parse(value):value;}catch{throw failure('INVALID_TRANSITION','Неверная новая карточка');}
    // Validate as if the new device were the local sender: the recipient is
    // different from this profile's account, unlike a normal imported card.
    c=this.validate(c,{chat:context.chat,peer:b.user},context.peer);
    if(c.device===this.public().device)throw failure('INVALID_TRANSITION','Нужно новое устройство');return {...c,transition:{oldDevice:this.public().device,signature:this.sign(transitionText(this.public(),c))}};
  }
  peers(){return this.store.list('trust:').map(({user,name,device,identity,fingerprint,verified,blocked,chats,candidate,transitionVerified})=>({user,name,device,identity,fingerprint,verified,blocked,chats,candidateFingerprint:candidate?.fingerprint,candidateExpires:candidate?.expires,transitionVerified:!!transitionVerified}));}
  peer(user,chat){const p=this.store.get('trust:'+user);if(!p?.verified||!p.chats.includes(chat))throw failure('UNVERIFIED_PEER','Обменяйтесь приглашениями и проверьте отпечатки в настройках сети');if(p.blocked)throw failure('PEER_KEY_MISMATCH','Ключ контакта изменился. Отправка остановлена');return p;}
  sign(text){return olm({op:'sign',account:this.store.get('identity').account,text}).signature;}
}
module.exports={Identity,olm,cryptoMetrics,hash,validId,fingerprint,deviceId,invitationText,transitionText};
