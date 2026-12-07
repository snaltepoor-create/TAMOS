// JavaScript, discovery.cjs, owner-endorsed local account bootstrap v4; anchored trust and operational Olm invitations stay separate.
'use strict';
const crypto=require('node:crypto');
const {hash,olm,validId,fingerprint,deviceId,invitationText}=require('./identity.cjs');
const {registryBody,publicTuple}=require('./account-devices.cjs');
const {same}=require('./device-links.cjs');
const {certHash}=require('./authority.cjs');
const {failure}=require('../../public/network-router.js');
const {POLICY}=require('./policy.cjs');
const VERSION=4,PROTOCOL='sfera-account-discovery-v1',LIMIT=32768;
const fields=['v','protocol','purpose','identity','device','ed','curve','fingerprint','user','name','registry','epoch','head','authorityFingerprint','nonce','issued','expires','invitation','digest','endorsement','signature'];
const innerFields=['v','protocol','identity','device','ed','curve','fingerprint','user','name','target','chat','key','nonce','issued','expires','signature'];
const fail=(code,message)=>{throw failure(code,message||'Карточка аккаунта не подтверждена');};
const body=c=>JSON.stringify(['sfera-account-discovery-v1',c.v,c.protocol,c.purpose,c.user,c.name,publicTuple(c),c.fingerprint,registryBody(c.registry),c.registry.signature,c.epoch,c.head,c.authorityFingerprint,c.nonce,c.issued,c.expires,c.invitation?invitationText(c.invitation):null,c.invitation?.signature||null]);
const endorsementText=digest=>JSON.stringify(['sfera-account-discovery-owner-v1',digest]);
const deviceText=digest=>JSON.stringify(['sfera-account-discovery-device-v1',digest]);
const normalized=v=>typeof v==='string'?v.replace(/\s/g,'').toLowerCase():'';
class Discovery {
 constructor(peer){this.peer=peer;this.store=peer.store;}
 profile(){const p=this.store.get('local-profile');if(!p||this.store.get('binding')?.user!==p.id)fail('ACCOUNT_MISMATCH');return p;}
 issue(context,targetDevice){
  const p=this.profile(),d=this.peer.devices;
  if(!d.own()&&p.id!=='lp-'+this.peer.identity.public().fingerprint)fail('DEVICE_AUTHORITY_REQUIRED');
  const r=d.initialize();d.requireActive();if(!this.store.get('account-authority'))fail('DEVICE_AUTHORITY_REQUIRED');d.authority.requireSigner(r);
  if(r.user!==p.id||r.user!=='lp-'+fingerprint(r.anchor))fail('ACCOUNT_MISMATCH');
  return this.store.transaction(()=>{
   const invitation=context?this.peer.identity.invitation(context):null;
   if(invitation&&targetDevice){const lease=this.store.get('issued:'+invitation.key);this.store.put('issued:'+invitation.key,{...lease,targetDevice});}
   const head=d.authority.current(r),issued=invitation?.issued||this.peer.now();
   const c={v:VERSION,protocol:PROTOCOL,purpose:invitation?'invitation':'discovery',...this.peer.identity.public(),user:p.id,name:invitation?.name||p.name,registry:structuredClone(r),epoch:head.epoch,head:head.parent,authorityFingerprint:head.fingerprint,nonce:invitation?.nonce||crypto.randomUUID(),issued,expires:issued+POLICY.invitationMs,invitation};
   c.digest=hash(body(c));c.endorsement=d.sign(endorsementText(c.digest));c.signature=this.peer.identity.sign(deviceText(c.digest));
   if(Buffer.byteLength(JSON.stringify(c))>LIMIT)fail('DISCOVERY_SIZE');return c;
  });
 }
 inspect(value){
  let c;try{if(typeof value==='string'&&Buffer.byteLength(value)>LIMIT)fail('DISCOVERY_SIZE');c=typeof value==='string'?JSON.parse(value):value;}catch(e){if(e.code)throw e;fail('INVALID_INVITATION');}
  if(!c||typeof c!=='object'||Array.isArray(c)||Buffer.byteLength(JSON.stringify(c))>LIMIT)fail('DISCOVERY_SIZE');
  if(c.v!==VERSION||c.protocol!==PROTOCOL)fail('DISCOVERY_VERSION','Эта версия приглашения не поддерживается. Обновите Сферу на обоих устройствах.');
  if(Object.keys(c).some(k=>!fields.includes(k))||fields.some(k=>!Object.hasOwn(c,k))||!['discovery','invitation'].includes(c.purpose)||!validId(c.user)||!validId(c.identity)||!validId(c.nonce)||c.device!==deviceId(c)||c.fingerprint!==fingerprint(c)||typeof c.name!=='string'||!c.name.trim()||c.name.length>80||![c.ed,c.curve].every(k=>typeof k==='string'&&/^[A-Za-z0-9+/]{43}$/.test(k))||!Number.isSafeInteger(c.issued)||c.issued<1||!Number.isSafeInteger(c.expires)||c.expires-c.issued!==POLICY.invitationMs||c.issued>this.peer.now()+POLICY.skewMs||!Number.isSafeInteger(c.epoch)||typeof c.head!=='string'||!/^(?:[a-f0-9]{64})?$/.test(c.head)||typeof c.authorityFingerprint!=='string'||!/^[a-f0-9]{64}$/.test(c.authorityFingerprint)||typeof c.digest!=='string'||!/^[a-f0-9]{64}$/.test(c.digest)||![c.endorsement,c.signature].every(s=>typeof s==='string'&&s.length>0&&s.length<=100))fail('INVALID_INVITATION');
  if(c.expires<=this.peer.now())fail('INVITATION_EXPIRED');
  const me=this.profile();if(c.user===me.id)fail('INVALID_INVITATION');
  const r=c.registry;if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.parent!=='string'||!/^(?:[a-f0-9]{64})?$/.test(r.parent)||typeof r.signature!=='string'||r.signature.length>100)fail('DEVICE_CERTIFICATE');
  this.peer.devices.validate(r);if(r.user!==c.user||r.user!=='lp-'+fingerprint(r.anchor))fail('DEVICE_CERTIFICATE');
  const oldRoot=this.store.get('trust:'+c.user),old=this.store.get('peer-devices:'+c.user);
  if(oldRoot&&(!oldRoot.verified||oldRoot.blocked||!same(oldRoot,r.anchor)))fail('PEER_KEY_MISMATCH');
  if(old&&!same(old.anchor,r.anchor))fail('DEVICE_CERTIFICATE');
  const authority=this.peer.devices.authority,head=authority.check(r,old,true);
  if(c.epoch!==head.epoch||c.head!==head.parent||c.authorityFingerprint!==head.fingerprint)fail('AUTHORITY_STALE');
  if(old&&head.epoch===authority.head(old).epoch&&(r.version<old.version||r.version===old.version&&registryBody(r)!==registryBody(old)))fail('DEVICE_ROLLBACK');
  if(!r.devices.some(d=>d.status==='active'&&same(d,c)))fail('DEVICE_REVOKED');
  const context={chat:require('./local-profile.cjs').directId(me.id,c.user),peer:c.user};
  if(c.purpose==='discovery'){if(c.invitation!==null)fail('INVALID_INVITATION');}
  else {
   const i=c.invitation;if(!i||typeof i!=='object'||Array.isArray(i)||Object.keys(i).some(k=>!innerFields.includes(k))||!same(i,c)||i.user!==c.user||i.name!==c.name||i.nonce!==c.nonce||i.issued!==c.issued||i.expires!==c.expires)fail('ENVELOPE_BINDING');
   this.peer.identity.validate(i,context);
  }
  const digest=hash(body(c));if(digest!==c.digest)fail('DISCOVERY_CHANGED');
  olm({op:'verify',ed:head.ed,signature:c.endorsement,text:endorsementText(digest)});
  olm({op:'verify',ed:c.ed,signature:c.signature,text:deviceText(digest)});
  return {card:c,context,name:c.name,fingerprint:c.fingerprint,accountFingerprint:fingerprint(r.anchor),authorityFingerprint:head.fingerprint,digest,sessionInvitation:c.purpose==='invitation',certifiedAccount:true,epoch:head.epoch,head:head.parent,knownAccount:!!oldRoot,requiresIndependentVerification:true};
 }
 accept(v){
  const checked=this.inspect(v.card),c=checked.card,r=c.registry;
  if(v.digest!==checked.digest)fail('DISCOVERY_CHANGED','Карточка изменилась после проверки. Проверьте её заново.');
  if(normalized(v.fingerprint)!==checked.fingerprint||normalized(v.accountFingerprint)!==checked.accountFingerprint||normalized(v.authorityFingerprint)!==checked.authorityFingerprint)fail('VERIFICATION_REQUIRED','Независимо сверьте отпечатки аккаунта, текущей authority и устройства.');
  const d=this.peer.devices,me=this.profile();if(!d.own()&&me.id!=='lp-'+this.peer.identity.public().fingerprint)fail('DEVICE_AUTHORITY_REQUIRED');
  if(d.own())d.authority.requireSigner(d.own());
  return this.store.transaction(()=>{
   if(!d.own())d.initialize();const old=this.store.get('peer-devices:'+c.user),authority=d.authority,floor=authority.floor(c.user,old);
   for(const certificate of (r.authority||[]).slice(floor.length))this.store.put('authority-confirm:'+c.user+':'+certHash(certificate),{fingerprint:checked.authorityFingerprint,digest:checked.digest,at:this.peer.now()});
   authority.record(r,old);this.store.put('peer-devices:'+c.user,structuredClone(r));
   const before=this.store.get('trust:'+c.user);if(!before&&this.store.count('trust:')>=POLICY.peers)fail('TRUST_QUOTA');
   const chats=[...new Set([...(before?.chats||[]),checked.context.chat])];if(chats.length>128)fail('TRUST_QUOTA');
   // Existing root trust is retained byte-for-byte in its public key tuple. The new device is stored only under device-peer.
   this.store.put('trust:'+c.user,{...(before||r.anchor),user:c.user,name:c.name,fingerprint:checked.accountFingerprint,verified:true,blocked:false,chats,verifiedAt:this.peer.now()});
   if(c.invitation){this.store.put(this.peer.links.cardKey(c.device,checked.context.chat),structuredClone(c.invitation));this.store.put('device-protocol:'+c.device,{version:1,user:c.user,established:this.peer.now(),bootstrapDigest:checked.digest});}
   this.store.put('local-contact:'+c.user,{id:c.user,name:c.name,username:'',local:true});
   this.store.put('discovery-confirm:'+c.user+':'+c.device,{digest:checked.digest,accountFingerprint:checked.accountFingerprint,authorityFingerprint:checked.authorityFingerprint,deviceFingerprint:checked.fingerprint,epoch:c.epoch,head:c.head,at:this.peer.now()});
   const reply=this.issue(checked.context,c.device);this.peer.links.publish();
   return {snapshot:new(require('./local-profile.cjs').LocalProfile)(this.peer).snapshot(),reply,chat:checked.context.chat,bootstrapDigest:checked.digest};
  });
 }
}
module.exports={Discovery,body,endorsementText,deviceText,VERSION,PROTOCOL,LIMIT};
