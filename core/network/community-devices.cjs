'use strict';
const {failure}=require('../../public/network-router.js');
const {same}=require('./device-links.cjs');
class CommunityDevices {
 constructor(peer){this.peer=peer;this.store=peer.store;}
 actor(member,device,active=true){
  if(!member)throw failure('COMMUNITY_ROLE','Нет участника');
  const registry=this.peer.links.registry(member.user);
  if(!registry){if(device!==member.device)throw failure('DEVICE_CERTIFICATE','Нет сертификата устройства');return member;}
  this.peer.devices.authority.current(registry);if(!same(registry.anchor,member))throw failure('DEVICE_CERTIFICATE','Membership anchor отличается');
  const actor=registry.devices.find(d=>d.device===device);
  if(!actor&&!active){const past=this.store.get('authority-public-device:'+member.user+':'+device);if(past)return {...past,user:member.user,name:member.name,status:'historical'};}if(!actor||active&&actor.status!=='active')throw failure('DEVICE_REVOKED','Устройство отозвано');
  return {...actor,user:member.user,name:member.name};
 }
 memberSender(sender,member){if(!sender||sender.user!==member?.user)return false;try{return same(sender,this.actor(member,sender.device));}catch{return false;}}
 routes(g,user){
  const member=g.members.find(m=>m.user===user),own=g.members.find(m=>m.user===this.store.get('binding')?.user);
  if(!member||!own||!['active','invited'].includes(member.status)||!['active','invited'].includes(own.status)||this.store.get('trust:'+user)?.blocked)throw failure('COMMUNITY_ROLE','Нет участия');
  const registry=this.peer.links.registry(user),devices=registry?registry.devices.filter(d=>d.status==='active'):[member];
  if(registry)this.peer.devices.authority.current(registry);if(registry&&!same(registry.anchor,member))throw failure('DEVICE_CERTIFICATE','Membership anchor отличается');
  return devices.map(d=>{const old=this.store.get('community-peer:'+g.id+':'+user+(d.device===member.device?'':':'+d.device)),card=this.store.get(this.peer.links.cardKey(d.device,g.id)),p={...member,...d,...(old&&same(old,d)?old:{}),...card,user,name:member.name,verified:true,blocked:false,chats:[g.id],scope:g.id};delete p.accountScope;return p;});
 }
 route(g,user,device){const routes=this.routes(g,user),p=device?routes.find(p=>p.device===device):routes.find(p=>p.device===g.members.find(m=>m.user===user)?.device)||routes[0];if(!p)throw failure('DEVICE_REVOKED','Нет разрешённого устройства');return p;}
 canSequence(){return this.peer.devices.own()?this.peer.devices.authority.canSign():this.peer.identity.public().device===this.peer.devices.authorityPublic().device;}
 delegate(command,g){this.peer.devices.requireActive();const own=this.peer.devices.own(),targets=own?.devices.filter(d=>d.status==='active'&&d.device!==this.peer.identity.public().device)||[];if(!targets.length)throw failure('DEVICE_AUTHORITY_REQUIRED','Нет другого устройства для подтверждения изменения');this.peer.quota('community-owner-pending:',128);const id=require('node:crypto').randomUUID(),request={op:'community-owner-command',id,command,version:g?.version||0,digest:g?require('./communities.cjs').digest(g):''};this.store.enableCommunityDevices?.();return this.store.transaction(()=>{this.store.put('community-owner-pending:'+id,{id,command,created:this.peer.now(),state:'queued'});for(const d of targets)this.peer.accountDelivery.enqueue(d.device,request);return {pending:true,requestId:id};});}
 ownerControl(p,v){if(v.op==='community-owner-result'){const key='community-owner-pending:'+v.id,old=this.store.get(key);if(old)this.store.put(key,{...old,state:v.ok?'completed':'failed',error:v.error||null,community:v.community||null});return;}if(!this.canSequence())return;if(!require('./identity.cjs').validId(v.id)||v.id.length<16||!v.command||!['create','edit','invite','role','remove','block'].includes(v.command.op))throw failure('COMMUNITY_ROLE');const c=this.peer.communities,g=v.command.op==='create'?null:c.get(v.command.id),key='community-owner-seen:'+v.id,h=require('./identity.cjs').hash([p.device,v.command,v.version,v.digest]),old=this.store.get(key);if(old){if(old.digest!==h)throw failure('ID_CONFLICT');return;}if(g&&g.owner!==p.user)throw failure('COMMUNITY_OWNER');this.peer.quota('community-owner-seen:',512);let result;try{if(g&&(g.version!==v.version||require('./communities.cjs').digest(g)!==v.digest))throw failure('COMMUNITY_CHANGED');const next=c.command(v.command);result={op:'community-owner-result',id:v.id,ok:true,community:next.id};}catch(error){if(error.retryable)throw error;result={op:'community-owner-result',id:v.id,ok:false,error:error.code||'COMMUNITY_INVALID'};}this.store.put(key,{digest:h,created:this.peer.now()});this.peer.accountDelivery.enqueue(p.device,result);}
 mirrorRoster(g){const own=this.peer.devices.own(),me=this.peer.identity.public().device;if(!own)return;for(const d of own.devices)if(d.status==='active'&&d.device!==me)this.peer.accountDelivery.enqueue(d.device,{op:'records',records:[{type:'roster',value:g}]});}
 recipients(g,author,authorDevice){const me=this.peer.identity.public().device;return g.members.filter(m=>m.status==='active').map(m=>({user:m.user,device:m.device,state:'waiting',copies:0,targets:this.routes(g,m.user).filter(p=>p.device!==me&&p.device!==authorDevice).map(p=>({device:p.device,state:'waiting',copies:0}))})).filter(r=>r.targets.length);}
 refresh(job){const g=this.peer.communities.get(job.post.community);for(const r of job.recipients){if(!r.targets)continue;const member=g.members.find(m=>m.user===r.user);for(const t of r.targets){if(t.state==='delivered')continue;try{if(member?.status!=='active')throw failure('DEVICE_REVOKED');this.actor(member,t.device);}catch(e){if(!['DEVICE_REVOKED','COMMUNITY_ROLE'].includes(e.code))throw e;t.state='revoked';}}
   r.state=r.targets.every(t=>['delivered','revoked'].includes(t.state))?'delivered':r.targets.some(t=>t.state==='failed')?'failed':'waiting';r.copies=Math.min(...r.targets.map(t=>t.copies||0));}return job;}
}
module.exports={CommunityDevices};
