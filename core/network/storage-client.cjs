'use strict';
const crypto=require('node:crypto'),P=require('./storage-protocol.cjs');
const {failure}=require('../../public/network-router.js');
// Passive receive/ACK recovery. User text is sent only by the existing Outbox.
class StorageClient {
 constructor(pool){this.pool=pool;this.peer=pool.peer;this.pending=new Map();}
 reply(node,p){const key=node.id+':'+p.request,w=this.pending.get(key);if(!w)return;this.pending.delete(key);clearTimeout(w.timer);p.error?w.reject(failure(p.error.code,'Хранение: '+p.error.code,!!p.error.retryable)):w.resolve(p.result);}
 disconnected(node){for(const [k,w]of this.pending)if(w.node===node){this.pending.delete(k);clearTimeout(w.timer);w.reject(failure('NETWORK_UNAVAILABLE','Узел отключён',true));}node.grants=new Set();}
 async rpc(node,value){
  const R=require('./route-policy.cjs'),started=performance.now();let rateWait=0;
  for(;;){const now=Date.now();if(this.pool.closed||!node.ready||!node.storage||node.ws?.readyState!==1)throw failure('NETWORK_UNAVAILABLE','Узел хранения недоступен',true);if(now-(node.rpcEpoch||0)>=10000){node.rpcEpoch=now;node.rpcCount=0;}if((node.rpcCount||0)<110){node.rpcCount=(node.rpcCount||0)+1;break;}const ms=Math.min(250,Math.max(1,10001-(now-node.rpcEpoch)));await new Promise(r=>setTimeout(r,ms));rateWait+=ms;}
  node.inFlight=(node.inFlight||0)+1;
  try{const result=await new Promise((resolve,reject)=>{
   if(node.ws.bufferedAmount>512000)return reject(failure('NETWORK_UNAVAILABLE','Очередь узла заполнена',true));
   const request=crypto.randomUUID(),key=node.id+':'+request,timer=setTimeout(()=>{this.pending.delete(key);reject(failure('NETWORK_UNAVAILABLE','Нет ответа хранилища',true));},this.pool.timeout);
   this.pending.set(key,{node,resolve,reject,timer});node.ws.send(JSON.stringify({type:'storage',request,...value}),e=>{if(e){clearTimeout(timer);this.pending.delete(key);reject(failure('NETWORK_UNAVAILABLE','Ошибка записи в узел',true));}});
  });R.success(node);return result;
  }catch(e){R.failed(node,e.code);throw e;
  }finally{node.inFlight--;const ms=Math.round(performance.now()-started),all=node.rpcMetrics??={},m=all[value.op]??={count:0,totalMs:0,maxMs:0,rateWaitMs:0};m.count++;m.totalMs+=ms;m.maxMs=Math.max(m.maxMs,ms);m.rateWaitMs+=rateWait;}
 }

 hint(node){node.dirty=true;return this.sync(node);}
 version(node,value){if(!node.mailboxVersions||!Number.isSafeInteger(value)||value<0)return;node.mailboxVersion=Math.max(node.mailboxVersion||0,value);if(node.mailboxVersion>(node.syncedVersion??-1))this.hint(node);}
 sync(node){if(node.sync)return node.sync;if(!node.ready||!node.storage||this.pool.closed)return Promise.resolve();const requested=node.dirty||!node.mailboxVersions||(node.syncedVersion??-1)<(node.mailboxVersion||0);node.dirty=false;const version=node.mailboxVersion||0;node.sync=this.run(node,requested).then(drained=>{if(drained!==false)node.syncedVersion=version;else node.dirty=true;}).catch(e=>{this.pool.lastError=e.code||'STORAGE_REJECTED';}).finally(()=>{node.sync=null;node.nextSync=Date.now()+(node.notifications?30000:4000);if(node.dirty&&!this.pool.closed)this.sync(node);});return node.sync;}
 async run(node,requested=true){node.grants??=new Set();let count=0;for(const g of this.peer.storageGrants(node.id,node.grants)){const key=g.grant.peer+':'+g.grant.sid+':'+g.grant.expires;if(node.grants.has(key))continue;if(++count>32)break;await this.rpc(node,g);node.grants.add(key);}
  await this.acknowledge(node);if(!requested)return;let after=node.cursor||0;for(let page=0;page<4;page++){const data=await this.rpc(node,{op:'fetch',after,limit:8});if(!data||!Array.isArray(data.items)||data.items.length>8||!Number.isSafeInteger(data.next)||data.next<after)throw failure('STORAGE_REJECTED','Неверная страница хранилища');for(const item of data.items){try{const result=this.peer.receiveStored(node.id,item);this.pool.onChange();if(result.ack)await this.acknowledge(node);if(result.delivered){this.pool.waiters.get(result.delivered)?.done();await this.rpc(node,{op:'settle',from:item.envelope.from,id:item.envelope.id,digest:item.digest});}}catch(e){this.pool.lastError=e.code||'ENVELOPE_REJECTED';}}
    after=data.next;node.cursor=after;if(!data.more){node.cursor=0;return true;}
  }return false;
 }
 async acknowledge(node){for(const r of this.peer.store.entries('storage-ack:'+node.id+':').slice(0,32)){const p=r.value;if(p.expires<=this.peer.now()){this.peer.store.remove(r.key);continue;}const value={op:'commit',envelope:P.wire(p.envelope),textDigest:p.textDigest,expires:p.expires};value.signature=this.peer.identity.sign(P.commitText(node.id,value));await this.rpc(node,value);this.peer.store.remove(r.key);}}
 async send(row,record){if(row.created+P.TTL<=this.peer.now())throw failure('STORAGE_EXPIRED','Срок хранения 7 дней истёк. Отправьте заново с новым ID.');const existing=this.peer.storageState(row.id,this.pool.nodes);if(existing.copies>=2)return {state:'stored',transport:'p2p',copies:existing.copies,expires:existing.expires,error:null};await this.pool.connectAll();const tried=new Set();let error;while(!this.pool.closed){const n=this.pool.choose(tried);if(!n)break;tried.add(n.id);if(!n.storage){error='STORAGE_UNSUPPORTED';continue;}try{const p={op:'put',envelope:P.wire(record.envelope),created:row.created,expires:row.created+P.TTL};p.signature=this.peer.identity.sign(P.putText(n.id,p));const receipt=await this.rpc(n,p);this.peer.storeReceipt(n,receipt);n.last=Date.now();}catch(e){error=e.code||'STORAGE_DISK';}if(this.peer.storageState(row.id,this.pool.nodes).copies>=2)break;}
  if(this.peer.receipt(row.id))return {state:'delivered',transport:'p2p',message:this.peer.present(row)};const status=this.peer.storageState(row.id,this.pool.nodes);if(!status.copies)throw failure(error||'NETWORK_UNAVAILABLE','Не удалось получить подтверждения хранения: '+(error||'нет связи'),!['ID_CONFLICT','STORAGE_EXPIRED','STORAGE_ENVELOPE','STORAGE_RECEIPT'].includes(error));return {state:'stored',transport:'p2p',copies:status.copies,expires:status.expires,error:status.copies<2?error||'NETWORK_UNAVAILABLE':null};
 }
 close(){for(const n of this.pool.nodes)this.disconnected(n);}
}
module.exports={StorageClient};
