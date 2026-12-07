'use strict';
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const {failure}=require('../../public/network-router.js');
function initializeStorage(electronStorage){
  let storage=electronStorage;
  if(process.platform==='win32'){
    // Direct CurrentUser DPAPI seals every record. Electron's deferred Local
    // State key write must not determine durability of a freshly made identity.
    let native;try{native=require('./native/node_modules/@primno/dpapi');}catch{}
    if(!native?.isPlatformSupported)throw failure('SECURE_STORAGE_UNAVAILABLE','Системное хранилище DPAPI недоступно. Проверьте комплектность desktop-сборки.');
    const magic=Buffer.from('SFD2'),entropy=Buffer.from('Sfera experimental network v2');
    storage={isEncryptionAvailable:()=>true,
      encryptString(text){const plain=Buffer.from(text,'utf8');try{return Buffer.concat([magic,Buffer.from(native.Dpapi.protectData(plain,entropy,'CurrentUser'))]);}finally{plain.fill(0);}},
      decryptString(bytes){if(!bytes.subarray(0,4).equals(magic))throw Error('Unsupported sealed record');const plain=Buffer.from(native.Dpapi.unprotectData(bytes.subarray(4),entropy,'CurrentUser'));try{return plain.toString('utf8');}finally{plain.fill(0);}}
    };
  }
  try{
    if(!storage?.isEncryptionAvailable()||(process.platform==='linux'&&storage.getSelectedStorageBackend?.()==='basic_text'))throw Error('Unavailable');
    const probe='Sfera OS storage readiness';if(storage.decryptString(storage.encryptString(probe))!==probe)throw Error('Probe failed');
  }catch{throw failure('SECURE_STORAGE_UNAVAILABLE','Защищённое хранилище ОС недоступно. Открытого хранения ключей нет.');}
  return storage;
}
// No plaintext fallback, including on Linux basic_text. This store belongs to
// Electron main only in the app. Renderer never receives account/session pickles.
class SecureStore {
  constructor(directory,safeStorage){
    this.safe=safeStorage;this.available();fs.mkdirSync(directory,{recursive:true});
    this.db=new DatabaseSync(path.join(directory,'network-v2.sqlite'));
    this.routingEpoch=0;this.statements=new Map();this.reads=new Map();this.readBytes=0;this.metrics={reads:0,hits:0,readMs:0,writes:0,writeMs:0,commitMs:0};
    // Single main-process writer: rollback journal avoids Windows WAL/SHM
    // reopen failures, while FULL sync preserves the same commit boundary.
    try{this.db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS sealed(k TEXT PRIMARY KEY, value BLOB NOT NULL)');}catch(e){this.db.close();throw e;}
  }
  available(){if(!this.safe?.isEncryptionAvailable()||(process.platform==='linux'&&this.safe.getSelectedStorageBackend?.()==='basic_text'))throw failure('SECURE_STORAGE_UNAVAILABLE','Защищённое хранилище ОС недоступно. Эксперимент остановлен; открытого хранения ключей нет.');}
  statement(sql){let query=this.statements.get(sql);if(!query){query=this.db.prepare(sql);this.statements.set(sql,query);}return query;}
  has(key){return !!this.statement('SELECT 1 FROM sealed WHERE k=?').get(key);}
  enableDevices(){const row=this.statement('SELECT value FROM sealed WHERE k=?').get('identity');if(!row)throw failure('SECURE_STORAGE_LOCKED','Нет идентичности');const data=Buffer.from(row.value),marker=Buffer.from('SFAD');if(data.subarray(0,4).equals(Buffer.from('SFRD')))return;if(data.subarray(0,4).equals(marker)||data.subarray(0,4).equals(Buffer.from('SFCD')))return;this.statement('UPDATE sealed SET value=? WHERE k=?').run(Buffer.concat([marker,data]),'identity');this.forget('identity');}
  routingKey(key){return /^(community:|community-peer:|peer-devices:|device-peer:|trust:|account-devices$|binding$)/.test(key);}
  enableCommunityDevices(){const row=this.statement('SELECT value FROM sealed WHERE k=?').get('identity');if(!row)throw failure('SECURE_STORAGE_LOCKED');let data=Buffer.from(row.value);if(['SFCD','SFRD'].includes(data.subarray(0,4).toString()))return;if(data.subarray(0,4).equals(Buffer.from('SFAD')))data=data.subarray(4);this.statement('UPDATE sealed SET value=? WHERE k=?').run(Buffer.concat([Buffer.from('SFCD'),data]),'identity');this.forget('identity');}
  enableAuthority(){const row=this.statement('SELECT value FROM sealed WHERE k=?').get('identity');if(!row)throw failure('SECURE_STORAGE_LOCKED');let data=Buffer.from(row.value);if(data.subarray(0,4).toString()==='SFRD')return;if(['SFAD','SFCD'].includes(data.subarray(0,4).toString()))data=data.subarray(4);this.statement('UPDATE sealed SET value=? WHERE k=?').run(Buffer.concat([Buffer.from('SFRD'),data]),'identity');this.forget('identity');}
  forget(key){const hit=this.reads.get(key);if(hit){this.readBytes-=hit.bytes;this.reads.delete(key);}}
  remember(key,sealed,plain){this.forget(key);if(plain.length>65536)return;const bytes=sealed.length+Buffer.byteLength(plain);this.reads.set(key,{sealed:Buffer.from(sealed),plain,bytes});this.readBytes+=bytes;while(this.reads.size>2048||this.readBytes>8388608)this.forget(this.reads.keys().next().value);}
  decode(key,bytes){this.metrics.reads++;this.available();const sealed=Buffer.from(bytes),hit=this.reads.get(key);if(hit&&hit.sealed.equals(sealed)){this.metrics.hits++;this.reads.delete(key);this.reads.set(key,hit);return JSON.parse(hit.plain);}this.forget(key);try{const data=['SFAD','SFCD','SFRD'].includes(sealed.subarray(0,4).toString())?sealed.subarray(4):sealed,plain=this.safe.decryptString(data),value=JSON.parse(plain);this.remember(key,sealed,plain);return value;}catch{throw failure('SECURE_STORAGE_LOCKED','Не удалось открыть защищённые данные сети. Ключи не заменены.');}}
  get(key){const at=performance.now();try{this.available();const row=this.statement('SELECT value FROM sealed WHERE k=?').get(key);if(!row){this.metrics.reads++;this.forget(key);return null;}return this.decode(key,row.value);}finally{this.metrics.readMs+=performance.now()-at;}}
  put(key,value){const at=performance.now();this.metrics.writes++;try{this.available();const plain=JSON.stringify(value);let sealed=this.safe.encryptString(plain);if(key==='identity'){const previous=this.statement('SELECT value FROM sealed WHERE k=?').get(key);if(previous&&['SFAD','SFCD','SFRD'].includes(Buffer.from(previous.value).subarray(0,4).toString()))sealed=Buffer.concat([Buffer.from(previous.value).subarray(0,4),sealed]);}this.statement('INSERT INTO sealed VALUES(?,?) ON CONFLICT(k) DO UPDATE SET value=excluded.value').run(key,sealed);this.remember(key,sealed,plain);if(this.routingKey(key))this.routingEpoch++;}finally{this.metrics.writeMs+=performance.now()-at;}}
  readPrefix(prefix){
    const at=performance.now();
    try{
      this.available();
      const upper=this.prefixEnd(prefix);
      const rows=upper
        ?this.statement('SELECT k,value FROM sealed WHERE k>=? AND k<? ORDER BY k').all(prefix,upper)
        :this.statement('SELECT k,value FROM sealed WHERE substr(k,1,?)=? ORDER BY k').all(prefix.length,prefix);
      return rows.map(r=>({key:r.k,value:this.decode(r.k,r.value)}));
    }finally{this.metrics.readMs+=performance.now()-at;}
  }
  prefixEnd(prefix){
    const last=prefix.charCodeAt(prefix.length-1);
    return last>0&&last<127?prefix.slice(0,-1)+String.fromCharCode(last+1):null;
  }
  list(prefix){return this.readPrefix(prefix).map(r=>r.value);}
  entries(prefix){return this.readPrefix(prefix);}
  remove(key){if(this.routingKey(key))this.routingEpoch++;this.statement('DELETE FROM sealed WHERE k=?').run(key);this.forget(key);}
  count(prefix){
    const upper=this.prefixEnd(prefix);
    return (upper?this.statement('SELECT count(*) AS n FROM sealed WHERE k>=? AND k<?').get(prefix,upper):
      this.statement('SELECT count(*) AS n FROM sealed WHERE substr(k,1,?)=?').get(prefix.length,prefix)).n;
  }
  transaction(fn){const depth=this.transactionDepth||0,name='sfera_nested_'+depth;this.db.exec(depth?'SAVEPOINT '+name:'BEGIN IMMEDIATE');this.transactionDepth=depth+1;try{const r=fn(),at=performance.now();this.db.exec(depth?'RELEASE '+name:'COMMIT');this.metrics.commitMs+=performance.now()-at;return r;}catch(e){this.routingEpoch++;this.reads.clear();this.readBytes=0;this.db.exec(depth?'ROLLBACK TO '+name:'ROLLBACK');if(depth)this.db.exec('RELEASE '+name);throw e;}finally{this.transactionDepth=depth;}}
  close(){if(!this.closed){this.reads.clear();this.readBytes=0;this.statements.clear();this.db.close();this.closed=true;}}
}
module.exports={SecureStore,initializeStorage};
