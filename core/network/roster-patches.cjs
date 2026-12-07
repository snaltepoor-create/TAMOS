'use strict';
// A transport compression only: reconstruct the exact signed full roster and
// run the existing version-chain, identity, permissions and signature checks.
const {failure}=require('../../public/network-router.js');
function pack(g,previous,user){
 if(!previous?.members.some(m=>m.user===user)||JSON.stringify(require('./authority.cjs').authorityBody(previous.authority))!==JSON.stringify(require('./authority.cjs').authorityBody(g.authority)))return {base:0,card:g};
 const card={...g};delete card.members;
 return {base:previous.version,card,changes:g.members.filter(m=>JSON.stringify(m)!==JSON.stringify(previous.members.find(x=>x.user===m.user)))};
}
function unpack(c,p){
 if(!p||Object.keys(p).some(k=>!['base','card','changes'].includes(k))||!Number.isSafeInteger(p.base)||p.base<0)throw failure('COMMUNITY_CHAIN','Неверная версия состава');
 if(p.base===0)return p.card;
 const old=c.store.get('community-version:'+p.card?.id+':'+p.base);
 if(!old||p.card?.members||p.card.version!==p.base+1||!Array.isArray(p.changes)||p.changes.length>64||new Set(p.changes.map(x=>x.user)).size!==p.changes.length)throw failure('COMMUNITY_CHAIN','Нет подтверждённой основы состава');
 const members=old.members.map(m=>p.changes.find(x=>x.user===m.user)||m);
 for(const m of p.changes)if(!members.some(x=>x.user===m.user))members.push(m);
 members.sort((a,b)=>a.user<b.user?-1:1);
 return {...p.card,members};
}
module.exports={pack,unpack};
