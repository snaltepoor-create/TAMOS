'use strict';
// Only non-authentication data goes into IndexedDB. Every record is account-scoped.
const localStore = (() => {
  const opened=new Promise((resolve,reject)=>{const req=indexedDB.open('sfera-client',1);req.onupgradeneeded=()=>{const db=req.result;db.createObjectStore('records',{keyPath:'key'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  async function transaction(mode,fn){const db=await opened;return new Promise((resolve,reject)=>{const tx=db.transaction('records',mode);let value;fn(tx.objectStore('records'),v=>value=v);tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Не удалось сохранить локальные данные'));});}
  const jobs=[];let running=false;
  // Keep one writer and FIFO for each Outbox row. Bulk migration/GC is a barrier.
  // A new user intent may pass queued cache work, never a running transaction.
  async function run(){if(running)return;running=true;try{while(jobs.length){const barrier=jobs.findIndex(j=>j.barrier),limit=barrier<0?jobs.length:barrier;let index=jobs.findIndex((j,i)=>i<limit&&j.urgent);if(index<0)index=0;const job=jobs.splice(index,1)[0];try{job.resolve(await job.fn());}catch(e){job.reject(e);}}}finally{running=false;}}
  const serial=(fn,key='',barrier=false)=>new Promise((resolve,reject)=>{jobs.push({fn,resolve,reject,barrier,urgent:key.includes(':outbox:')});void run();});
  const records=prefix=>transaction('readonly',(s,set)=>{const r=s.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));r.onsuccess=()=>set(r.result);});
  async function hook(){const network=window.sferaNetwork;if(network){await network.ready;return network.storage;}}
  async function encode(key,value){const h=await hook();return h?.protects(key)?h.seal(key,value):value;}
  async function decode(key,value){const h=await hook();if(value?.__sferaProtected===3){if(!h)throw Error('Защищённое локальное хранилище недоступно');return h.open(key,value.ref);}if(value!==undefined&&h?.protects(key)){
    // Durable main COMMIT precedes pointer replacement. A crash before the
    // IndexedDB COMMIT leaves the old value and resumes this same migration.
    const sealed=await h.seal(key,value);await transaction('readwrite',s=>s.put({key,value:sealed}));
  }return value;}
  const get=key=>serial(async()=>{const value=await transaction('readonly',(s,set)=>{const r=s.get(key);r.onsuccess=()=>set(r.result?.value);});return decode(key,value);},key);
  const getMany=keys=>serial(async()=>{
    const values=await transaction('readonly',(store,set)=>{
      const result=Array(keys.length);
      set(result);
      keys.forEach((key,i)=>{const request=store.get(key);request.onsuccess=()=>{result[i]=request.result?.value;};});
    });
    const result=[];
    for(const [i,key] of keys.entries())result.push(await decode(key,values[i]));
    return result;
  });
  const put=(key,value)=>serial(async()=>{const encoded=await encode(key,value);await transaction('readwrite',s=>s.put({key,value:encoded}));},key);
  const remove=key=>serial(()=>transaction('readwrite',s=>s.delete(key)),key);
  const list=prefix=>serial(async()=>{const result=[];for(const r of await records(prefix))result.push(await decode(r.key,r.value));return result;},prefix);
  const clear=prefix=>serial(()=>transaction('readwrite',s=>s.delete(IDBKeyRange.bound(prefix,prefix+'\uffff'))),'',true);
  const migrate=user=>serial(async()=>{const h=await hook();if(!h)return;for(const r of await records(user+':'))await decode(r.key,r.value);const refs=(await records(user+':')).filter(r=>r.value?.__sferaProtected===3).map(r=>r.value.ref);await h.reconcile(refs);},'',true);
  const replaceRows=(user,plan)=>serial(async()=>{const marker=user+':trust-applied:'+plan.user,applied=await transaction('readonly',(s,set)=>{const r=s.get(marker);r.onsuccess=()=>set(r.result?.value);});if(applied===plan.id)return;
    const encoded=[];for(const row of plan.rows)encoded.push({key:user+':outbox:'+row.id,value:await encode(user+':outbox:'+row.id,row)});
    await transaction('readwrite',s=>{for(const id of plan.oldIds)s.delete(user+':outbox:'+id);for(const row of encoded)s.put(row);s.put({key:marker,value:plan.id});});
  },'',true);
  return {get,getMany,put,remove,list,clear,migrate,replaceRows};
})();
