'use strict';
const {failure}=require('../../public/network-router.js');
const urlPattern=/^(stuns?|turns?):([a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::([0-9]{1,5}))?(?:\?transport=(udp|tcp))?$/;
function validate(v,now=Date.now()){if(v?.source==='nodes'){if(v.version!==1||v.testOnly!==true||!['all','relay'].includes(v.iceTransportPolicy)||Object.keys(v).some(k=>!['version','testOnly','iceTransportPolicy','source'].includes(k)))throw failure('INVALID_ICE','Неверная настройка выдачи TURN через узлы');return v;}if(!v||v.version!==1||v.testOnly!==true||!['all','relay'].includes(v.iceTransportPolicy)||!Array.isArray(v.iceServers)||v.iceServers.length>8||Object.keys(v).some(k=>!['version','testOnly','iceTransportPolicy','iceServers'].includes(k)))throw failure('INVALID_ICE','Нужна явная тестовая ICE-конфигурация v1');for(const s of v.iceServers){if(!s||Object.keys(s).some(k=>!['urls','username','credential','expires'].includes(k))||!Array.isArray(s.urls)||!s.urls.length||s.urls.length>4)throw failure('INVALID_ICE','Неверные адреса ICE');for(const url of s.urls){const m=typeof url==='string'&&url.length<512&&url.match(urlPattern);if(!m||m[3]&&(+m[3]<1||+m[3]>65535))throw failure('INVALID_ICE','Недопустимый ICE URL');}const turn=s.urls.some(u=>u.startsWith('turn'));if(turn&&(typeof s.username!=='string'||!s.username||s.username.length>256||typeof s.credential!=='string'||!s.credential||s.credential.length>256||!Number.isSafeInteger(s.expires)||s.expires<=now||s.expires>now+7*86400000))throw failure('TURN_UNAVAILABLE','Для TURN нужны действующие краткосрочные учётные данные');if(!turn&&(s.username!==undefined||s.credential!==undefined||s.expires!==undefined))throw failure('INVALID_ICE','STUN не принимает TURN credentials');}return v;}
function read(store,now=Date.now()){
 const v=store.get('ice-config')||{version:1,testOnly:true,iceTransportPolicy:'all',iceServers:[]};
 if(v.source==='nodes')throw failure('TURN_UNAVAILABLE','Получите действующие TURN credentials через узел');
 const active=v.iceServers.filter(s=>!s.urls.some(u=>u.startsWith('turn'))||s.expires>now);
 const expires=active.filter(s=>s.urls.some(u=>u.startsWith('turn'))).map(s=>s.expires);
 const iceServers=active.map(s=>({urls:s.urls,...(s.username?{username:s.username,credential:s.credential}:{})}));
 if(v.iceTransportPolicy==='relay'&&!expires.length)throw failure('TURN_UNAVAILABLE','Разрешённый TURN недоступен или credentials истекли');
 return {iceServers,iceTransportPolicy:v.iceTransportPolicy,...(expires.length?{credentialsExpiresAt:Math.min(...expires)}:{})};
}
async function resolve(store,pool){const v=store.get('ice-config');if(v?.source==='nodes'){if(!pool)throw failure('TURN_UNAVAILABLE','Узлы не подключены');const credentials=await pool.iceConfig(v.iceTransportPolicy);return read({get:()=>credentials});}return read(store);}
module.exports={validate,read,resolve};
