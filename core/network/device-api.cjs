'use strict';
const crypto=require('node:crypto'),{validId}=require('./identity.cjs'),{failure}=require('../../public/network-router.js');
const OPS=['bootstrap-inspect','bootstrap-confirm','call-check','authority-rotate','authority-inspect','authority-confirm','state','certificate','peer-registry','initialize','request','approve','install','revoke','sync','export-begin','export-part','export-close','import-begin','import-part','import-finish'];
function validateDevices(v){if(!v||typeof v!=='object'||Array.isArray(v)||!OPS.includes(v.op)||Object.keys(v).some(k=>!['op','user','request','fingerprint','bundle','device','history','id','offset','data','size','key','registry','mode','digest','authorityFingerprint','accountFingerprint','chat','card'].includes(k))||JSON.stringify(v).length>100000)throw failure('INVALID_ARGUMENT','Неверное действие устройств');}
class DeviceApi {
 constructor(peer){this.peer=peer;this.transfers=new Map();}
 clean(){for(const [k,v]of this.transfers)if(v.expires<=Date.now())this.transfers.delete(k);}
 transfer(id,kind){const v=this.transfers.get(id);if(!v||v.kind!==kind)throw failure('RECOVERY_REJECTED','Передача архива завершена или истекла');return v;}
 execute(v){validateDevices(v);this.clean();const d=this.peer.devices;
  if(v.op==='bootstrap-inspect')return new(require('./discovery.cjs').Discovery)(this.peer).inspect(v.card);if(v.op==='bootstrap-confirm')return new(require('./discovery.cjs').Discovery)(this.peer).accept(v);
  if(v.op==='call-check')return d.authority.callCheck(v);if(v.op==='authority-rotate')return d.authority.rotate(v.mode);if(v.op==='authority-inspect')return d.authority.inspect(v.registry);if(v.op==='authority-confirm')return d.authority.confirm(v.registry,v.fingerprint,v.digest);if(v.op==='state')return d.state();if(v.op==='certificate'){const r=d.own();if(!r)throw failure('DEVICE_AUTHORITY_REQUIRED','Сначала подключите устройства');return r;}if(v.op==='peer-registry'){const root=this.peer.store.get('trust:'+v.registry?.user);if(!root||v.fingerprint!==root.fingerprint)throw failure('VERIFICATION_REQUIRED','Сверьте корень контакта');this.peer.links.acceptRegistry(v.registry,root);this.peer.links.publish();return {accepted:true,user:root.user};}if(v.op==='initialize'){d.initialize();return d.state();}
  if(v.op==='request'){if(this.peer.store.get('binding')&&v.user&&v.user!==this.peer.store.get('binding').user)throw failure('ACCOUNT_MISMATCH','Используйте отдельный профиль');return d.request(v.user);}
  if(v.op==='approve'){const b=d.approve(v.request,v.fingerprint);this.peer.links.publish();return b;}
  if(v.op==='install'){const r=d.install(v.bundle,v.fingerprint,v.authorityFingerprint);this.peer.store.put('account-sync-needed',true);this.peer.links.publish();return r;}
  if(v.op==='revoke'){d.revoke(v.device);this.peer.links.publish();return d.state();}
  if(v.op==='sync')return this.peer.accountDelivery.sync(v.device);
  if(v.op==='export-begin'){if(this.transfers.size>=2)throw failure('BUSY','Завершите предыдущую передачу',true);const data=d.backup(v.history===true),id=crypto.randomUUID();this.transfers.set(id,{kind:'export',data:data.archive,expires:Date.now()+300000});return {id,size:data.archive.length,key:data.key,includesHistory:data.includesHistory};}
  if(v.op==='export-part'){const t=this.transfer(v.id,'export');if(!Number.isSafeInteger(v.offset)||v.offset<0||v.offset>t.data.length)throw failure('RECOVERY_REJECTED','Неверная позиция');return {data:t.data.slice(v.offset,v.offset+65536),done:v.offset+65536>=t.data.length};}
  if(v.op==='export-close'){this.transfers.delete(v.id);return {closed:true};}
  if(v.op==='import-begin'){if(this.peer.store.has('binding')||d.own())throw failure('RECOVERY_NONEMPTY','Восстановление требует пустого отдельного профиля');if(this.transfers.size>=2||!Number.isSafeInteger(v.size)||v.size<40||v.size>12*1024*1024||typeof v.key!=='string'||!/^[a-f0-9]{64}$/.test(v.key))throw failure('RECOVERY_REJECTED','Неверный архив или ключ');const id=crypto.randomUUID();this.transfers.set(id,{kind:'import',key:v.key,size:v.size,data:'',expires:Date.now()+300000});return {id};}
  if(v.op==='import-part'){const t=this.transfer(v.id,'import');if(v.offset!==t.data.length||typeof v.data!=='string'||v.data.length>65536||!v.data.length||!/^[A-Za-z0-9+/=]+$/.test(v.data)||t.data.length+v.data.length>t.size)throw failure('RECOVERY_REJECTED','Неверный фрагмент архива');t.data+=v.data;return {received:t.data.length};}
  if(v.op==='import-finish'){const t=this.transfer(v.id,'import');try{if(t.data.length!==t.size)throw failure('RECOVERY_REJECTED','Архив не завершён');const r=d.recover({v:1,archive:t.data,key:t.key});this.peer.links.publish();return r;}finally{this.transfers.delete(v.id);}}
  throw failure('INVALID_ARGUMENT','Неизвестное действие');
 }
}
module.exports={DeviceApi,validateDevices,OPS};
