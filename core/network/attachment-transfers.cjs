"use strict";
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),P=require('./attachment-crypto.cjs');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
class AttachmentTransfers {
 constructor({peer,directory,pool,onChange=()=>{}}){Object.assign(this,{peer,directory,pool,onChange});this.store=peer.store;peer.files=this;this.busy=false;this.closed=false;this.cleanupAt=0;fs.mkdirSync(directory,{recursive:true});this.timer=setInterval(()=>this.tick().catch(()=>{}),750);this.timer.unref();}
 file(id,i){if(!/^b-[a-f0-9]{64}$/.test(id)||!Number.isInteger(i)||i<0||i>=512)throw P.fail('BLOB_FORMAT');return path.join(this.directory,id+'.'+i+'.part');}
 savePart(d,i,b){const dest=this.file(d.id,i),temp=dest+'.tmp',fd=fs.openSync(temp,'w',0o600);try{fs.writeFileSync(fd,b);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(temp,dest);}
 row(id){if(!/^b-[a-f0-9]{64}$/.test(id))throw P.fail('BLOB_FORMAT');const r=this.store.get('blob:'+id);if(!r)throw P.fail('BLOB_UNKNOWN');return r;}
 static reserved(r){return r.reserved??(r.received===true||['importing','uploading','downloading','failed'].includes(r.state));}
 capacity(d){const rows=this.store.list('blob:').filter(r=>r.descriptor.id!==d.id&&AttachmentTransfers.reserved(r));if(rows.length>=128||rows.reduce((n,r)=>n+r.descriptor.size,0)+d.size>256*1024*1024)throw P.fail('BLOB_LOCAL_FULL');}
 clean(){for(const r of this.store.list('blob:'))if(!r.received&&!(r.state==='downloading'&&this.peer.accountDelivery.files.sources(r).length)&&r.state!=='expired'&&r.descriptor.expires<=Date.now()){for(let i=0;i<r.descriptor.chunks;i++){const file=this.file(r.descriptor.id,i);if(fs.existsSync(file))fs.unlinkSync(file);}r.state='expired';r.error='BLOB_EXPIRED';r.reserved=false;r.copies=0;r.progress=0;this.persist(r);}}
 static import(peer,text){const d=P.parse(text);if(!d)return null;const old=peer.store.get('blob:'+d.id);if(old){if(Object.keys(d).some(k=>old.descriptor[k]!==d[k]))throw P.fail('ID_CONFLICT');}else{peer.store.put('blob:'+d.id,{descriptor:d,direction:'receive',received:false,reserved:false,state:'available',progress:0,copies:0});}return {text:d.caption,attachment:P.publicFile(d)};}
 state(r){return {...P.publicFile(r.descriptor),state:r.state,received:r.received===true,copies:r.descriptor.expires>Date.now()?(r.copies||0):0,progress:r.progress||0,error:r.error||null,chunks:r.descriptor.chunks,expires:r.descriptor.expires,pendingMetadata:r.pendingMetadata===true,targetCopies:2,replicationPending:r.direction==='send'&&r.descriptor.expires>Date.now()&&(r.copies||0)<2,receipts:(r.receipts||[]).map(x=>({node:x.node,expires:x.expires,confirmedAt:x.confirmedAt})),timings:r.timings||{},diagnostics:r.diagnostics||{}};}
 verify(r){const hash=crypto.createHash('sha256');for(let i=0;i<r.descriptor.chunks;i++)hash.update(P.decrypt(r.descriptor,i,fs.readFileSync(this.file(r.descriptor.id,i))));if(hash.digest('hex')!==r.descriptor.sha256)throw P.fail('BLOB_INTEGRITY');}
 async execute(v){const allowed={begin:['op','name','mime','size','caption','presentation','voice','duration','chat','clientId'],chunk:['op','id','index','data'],finish:['op','id'],fetch:['op','id'],status:['op','id'],message:['op','id'],queued:['op','id'],clear:['op','id'],read:['op','id','index'],'read-batch':['op','id','index','count'],retry:['op','id'],list:['op']};if(!allowed[v?.op]||Object.keys(v).some(k=>!allowed[v.op].includes(k)))throw P.fail('BLOB_FORMAT');if(v.op==='list')return this.store.list('blob:').map(r=>this.state(r));
  if(v.op==='begin'){const d=P.create(v);if(v.chat!==undefined&&(typeof v.chat!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v.chat)||typeof v.clientId!=='string'||!/^[A-Za-z0-9_-]{16,80}$/.test(v.clientId)))throw P.fail('BLOB_FORMAT');this.clean();this.capacity(d);this.store.put('blob:'+d.id,{chat:v.chat,clientId:v.clientId,descriptor:d,direction:'send',received:false,reserved:true,state:'importing',progress:0,copies:0});return this.state(this.row(d.id));}
  let r=this.row(v.id),d=r.descriptor;
  if(v.op==='chunk'){if(r.state!=='importing'||typeof v.data!=='string'||v.data.length>87384)throw P.fail('BLOB_FORMAT');const b=Buffer.from(v.data,'base64');if(b.length!==P.length(d,v.index)||b.toString('base64')!==v.data)throw P.fail('BLOB_SIZE');const file=this.file(d.id,v.index);if(fs.existsSync(file)){if(!P.decrypt(d,v.index,fs.readFileSync(file)).equals(b))throw P.fail('ID_CONFLICT');}else this.savePart(d,v.index,P.encrypt(d,v.index,b));return {ok:true};}
  if(v.op==='finish'){if(r.state!=='importing'){if(r.direction==='send'&&r.received)return {text:P.PREFIX+JSON.stringify(d),attachment:P.publicFile(d)};throw P.fail('BLOB_FORMAT');}const hash=crypto.createHash('sha256');for(let i=0;i<d.chunks;i++)hash.update(P.decrypt(d,i,fs.readFileSync(this.file(d.id,i))));d.sha256=hash.digest('hex');r.descriptor=d;r.state='uploading';r.received=true;r.pendingMetadata=!!r.chat;r.nodes=[];r.receipts=[];r.queuedAt=Date.now();this.store.put('blob:'+d.id,r);this.tick().catch(()=>{});return {text:P.PREFIX+JSON.stringify(d),attachment:P.publicFile(d)};}
  if(v.op==='message')return {text:P.PREFIX+JSON.stringify(d),attachment:P.publicFile(d),chat:r.chat,clientId:r.clientId};if(v.op==='queued'){r.pendingMetadata=false;this.store.put('blob:'+d.id,r);return {ok:true};}if(v.op==='clear'){if(!r.received||['uploading','downloading'].includes(r.state)||r.direction==='send'&&(r.copies||0)<2&&d.expires>Date.now()||r.pendingMetadata)throw P.fail('BLOB_NOT_READY');for(let i=0;i<d.chunks;i++){const file=this.file(d.id,i);if(fs.existsSync(file))fs.unlinkSync(file);}r.received=false;r.reserved=false;r.direction='receive';r.state='available';r.progress=0;r.accountCursor=0;r.next=0;this.peer.accountDelivery.files.cleanup(d.id);this.store.put('blob:'+d.id,r);return {ok:true};}
  if(v.op==='fetch'||v.op==='retry'){if(r.received){this.verify(r);return this.state(r);}this.clean();if(d.expires<=Date.now()&&!this.peer.accountDelivery.files.sources(r).length)throw P.fail('BLOB_EXPIRED');this.capacity(d);r.reserved=true;r.state='downloading';r.error=null;r.queuedAt=Date.now();require('./transfer-diagnostics.cjs').record(r,'queued');this.store.put('blob:'+d.id,r);this.tick().catch(()=>{});return this.state(r);}
  if(v.op==='read-batch'){if(!r.received)throw P.fail('BLOB_NOT_READY');if(!Number.isInteger(v.index)||!Number.isInteger(v.count)||v.count<1||v.count>8||v.index<0||v.index+v.count>d.chunks)throw P.fail('BLOB_FORMAT');const parts=[];for(let i=v.index;i<v.index+v.count;i++)parts.push(P.decrypt(d,i,fs.readFileSync(this.file(d.id,i))).toString('base64'));return {parts};}
  if(v.op==='read'){if(!r.received)throw P.fail('BLOB_NOT_READY');return {data:P.decrypt(d,v.index,fs.readFileSync(this.file(d.id,v.index))).toString('base64')};}
  return this.state(r);
 }
 persist(r){if(this.closed)return;const latest=this.store.get('blob:'+r.descriptor.id);if(latest){r.pendingMetadata=latest.pendingMetadata;r.accountSources=latest.accountSources;if(latest.received&&!r.received)return;}this.store.put('blob:'+r.descriptor.id,r);this.onChange();}
 measure(r,key,start){const ms=Math.max(0,performance.now()-start),m=r.timings??={};m[key]??={count:0,totalMs:0,maxMs:0};m[key].count++;m[key].totalMs=Math.round(m[key].totalMs+ms);m[key].maxMs=Math.max(m[key].maxMs,Math.round(ms));}
 confirm(r,n,status){const d=r.descriptor;if(status.corrupt)throw P.fail('BLOB_INTEGRITY');if(status.complete!==true||status.expires!==d.expires)throw P.fail('BLOB_NOT_READY');r.nodes=[...new Set([...(r.nodes||[]),n.id])];r.receipts=(r.receipts||[]).filter(x=>x.node!==n.id);r.receipts.push({node:n.id,expires:d.expires,confirmedAt:Date.now()});r.copies=r.nodes.length;this.persist(r);}
 choices(pool){if(typeof pool.choose!=='function')return pool.nodes.filter(n=>n.ready&&n.storage&&!(n.quarantineUntil>0));const remaining=[],excluded=new Set();let n;while((n=pool.choose(excluded))){excluded.add(n.id);if(n.storage)remaining.push(n);}return remaining;}
 async tick(){
  if(this.busy||this.closed)return;const now=Date.now();if(now-this.cleanupAt>=60000){this.clean();this.cleanupAt=now;}const pool=this.pool();if(!pool?.storage||pool.closed)return;
  this.busy=true;try{for(const r of this.store.list('blob:')){
   if(this.closed)break;const d=r.descriptor,upload=r.direction==='send';
   // Keep receipts during outages, but an explicitly removed identity cannot
   // satisfy replication into the current configured set. Reconcile before
   // skipping a previously complete job; otherwise it never reaches pruning.
   if(upload&&r.state==='stored'&&d.expires>now){const retained=(r.nodes||[]).filter(id=>pool.nodes.some(n=>n.id===id));if(retained.length!==(r.nodes||[]).length){r.nodes=retained;r.copies=retained.length;r.next=0;this.persist(r);}}
   if(!(r.state==='uploading'||r.state==='downloading'||upload&&r.state==='stored'&&(r.copies||0)<2)||r.next>Date.now())continue;
   if(this.store.get('account-file-request:'+d.id))continue;if(d.expires<=Date.now()&&!upload&&this.peer.accountDelivery.files.sources(r).length){r.error='OWN_DEVICE_FALLBACK';this.persist(r);continue;}if(d.expires<=Date.now()){r.state='expired';r.error='BLOB_EXPIRED';r.copies=0;this.persist(r);continue;}
   if(!r.timings?.jobWait){this.measure(r,'jobWait',performance.now()-Math.max(0,Date.now()-(r.queuedAt||Date.now())));}
   // Previous confirmed identities remain valid until TTL, even during an outage.
   r.nodes=[...new Set(r.nodes||[])].filter(id=>pool.nodes.some(n=>n.id===id));r.copies=r.nodes.length;
   let error=null,integrity=false;
   for(const n of this.choices(pool)){
    if(this.closed)break;if(upload&&r.nodes.includes(n.id))continue;
    const rpc=async v=>{const started=performance.now();try{const result=await pool.storage.rpc(n,v);if(this.closed)throw P.fail('BLOB_CLOSED');return result;}finally{this.measure(r,'rpc',started);const stage={'blob-init':'blobInit','blob-status':'blobStatus','blob-get':'blobGet','blob-put':'blobPut'}[v.op];require('./transfer-diagnostics.cjs').record(r,stage,{ms:performance.now()-started,part:v.index});}};
    try{
     if(upload){
      const manifest={id:d.id,size:d.size,chunks:d.chunks,chunk:d.chunk,created:d.created,expires:d.expires,readHash:P.sha(d.token)};
      const status=await rpc({op:'blob-init',manifest}),parts=new Set(status.parts);
      for(let i=0;i<d.chunks;i++){if(this.closed)return;if(parts.has(i))continue;const started=performance.now(),b=fs.readFileSync(this.file(d.id,i));this.measure(r,'readCipher',started);await rpc({op:'blob-put',id:d.id,index:i,data:b.toString('base64'),digest:P.sha(b)});r.progress=(i+1)/d.chunks;if(i%4===0||i===d.chunks-1)this.persist(r);}
      this.confirm(r,n,await rpc({op:'blob-status',id:d.id,token:d.token}));
     }else{
      const status=await rpc({op:'blob-status',id:d.id,token:d.token});this.confirm(r,n,status);if(r.received)continue;
      for(let i=0;i<d.chunks;i++){
       if(this.closed)return;const file=this.file(d.id,i);
       if(fs.existsSync(file)){try{P.decrypt(d,i,fs.readFileSync(file));continue;}catch(e){if(e.code!=='BLOB_INTEGRITY')throw e;fs.unlinkSync(file);}}
       const part=await rpc({op:'blob-get',id:d.id,index:i,token:d.token}),b=Buffer.from(part.data,'base64'),started=performance.now();P.decrypt(d,i,b);this.savePart(d,i,b);this.measure(r,'verifyWrite',started);require('./transfer-diagnostics.cjs').record(r,'decryptWrite',{ms:performance.now()-started,bytes:b.length,part:i});r.progress=(i+1)/d.chunks;if(i%4===0||i===d.chunks-1)this.persist(r);
      }
      const started=performance.now();this.verify(r);this.measure(r,'verifyWhole',started);require('./transfer-diagnostics.cjs').record(r,'verify',{ms:performance.now()-started});require('./transfer-diagnostics.cjs').record(r,'completed');r.received=true;
     }
     r.error=null;this.persist(r);if(upload&&r.copies>=2)break;
    }catch(e){if(this.closed)return;error=e.code||'BLOB_IO';require('./transfer-diagnostics.cjs').record(r,'retry',{code:error,backoffMs:3000});integrity ||= ['BLOB_INTEGRITY','BLOB_FORMAT','ID_CONFLICT'].includes(error);if(error==='BLOB_INTEGRITY'){r.nodes=(r.nodes||[]).filter(id=>id!==n.id);r.receipts=(r.receipts||[]).filter(x=>x.node!==n.id);r.copies=r.nodes.length;require('./route-policy.cjs').failed(n,error);}}
   }
   if(upload){r.state=r.copies?'stored':'uploading';r.progress=r.copies?1:r.progress;r.error=r.copies>=2?null:error;r.next=r.copies>=2?0:Date.now()+3000;}
   else if(r.received){r.state='received';r.progress=1;r.error=null;r.next=0;}
   else{r.state=integrity?'failed':'downloading';r.error=error||'NETWORK_UNAVAILABLE';r.next=Date.now()+3000;}
   this.persist(r);
  }}finally{this.busy=false;}
 }

 close(){this.closed=true;clearInterval(this.timer);}
}
module.exports={AttachmentTransfers};
