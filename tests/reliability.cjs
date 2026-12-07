'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const path=require('node:path');
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const {WebSocket}=require('ws');
const {harness}=require('./harness.cjs');
const {createBackup}=require('../scripts/backup.cjs');
const h=harness('reliability');let alice,bob,eve,chat,message,file;
const req=(...args)=>h.request(...args);
before(async()=>{await h.boot();for(const name of ['alice','bob','eve']){const r=await req('/register',null,{username:name,name,password:'Sfera-Testing-2026'});assert.equal(r.status,200);if(name==='alice')alice=r.data;if(name==='bob')bob=r.data;if(name==='eve')eve=r.data;}chat=(await req('/chats',alice.token,{kind:'direct',members:[bob.user.id]})).data.id;});
after(()=>h.stop());
test('retrying an accepted request after restart produces exactly one message',async()=>{
  const body={client_id:crypto.randomUUID(),text:'Exactly once persisted'};let r=await req('/chats/'+chat+'/messages',alice.token,body);assert.equal(r.status,201);message=r.data;
  await h.stop();await h.boot();r=await req('/chats/'+chat+'/messages',alice.token,body);assert.equal(r.status,200);assert.equal(r.data.duplicate,true);assert.equal(r.data.id,message.id);
  const rows=(await req('/chats/'+chat+'/messages',alice.token)).data.messages;assert.equal(rows.filter(m=>m.client_id===body.client_id).length,1);
  assert.equal((await req('/chats/'+chat+'/messages',alice.token,{...body,text:'Changed request'})).status,409);
});
test('server acceptance, device delivery and reading are distinct and monotonic',async()=>{
  let r=await req('/chats/'+chat+'/messages',alice.token);let b=r.data.receipts.find(x=>x.user_id===bob.user.id);assert.equal(b.delivered_seq,0);assert.equal(b.read_seq,0);
  await req('/chats/'+chat+'/ack',bob.token,{through_seq:message.seq});r=await req('/chats/'+chat+'/messages',alice.token);b=r.data.receipts.find(x=>x.user_id===bob.user.id);assert.equal(b.delivered_seq,message.seq);assert.equal(b.read_seq,0);
  await req('/chats/'+chat+'/read',bob.token,{through_seq:message.seq});await req('/chats/'+chat+'/read',bob.token,{through_seq:0});r=await req('/chats/'+chat+'/messages',alice.token);assert.equal(r.data.receipts.find(x=>x.user_id===bob.user.id).read_seq,message.seq);
  assert.equal((await req('/chats/'+chat+'/ack',eve.token,{through_seq:message.seq})).status,403);assert.equal((await req('/chats/'+chat+'/read',bob.token,{through_seq:999999})).status,400);
});
test('cursor history handles equal timestamps without gaps and bounds page size',async()=>{
  const db=new DatabaseSync(path.join(h.folder,'sfera.sqlite'));db.exec('BEGIN IMMEDIATE');let seq=db.prepare('SELECT max(seq) n FROM messages').get().n;
  for(let i=0;i<260;i++)db.prepare('INSERT INTO messages(id,chat_id,sender,text,created,seq) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),chat,alice.user.id,'fixture '+i,100000,++seq);db.exec('COMMIT');db.close();
  const ids=[];let cursor='';do{const r=await req('/chats/'+chat+'/messages'+(cursor?'?cursor='+cursor:''),bob.token);assert.equal(r.status,200);assert.ok(r.data.messages.length<=100);ids.push(...r.data.messages.map(m=>m.id));cursor=r.data.nextCursor;}while(cursor);assert.equal(ids.length,261);assert.equal(new Set(ids).size,261);
  const unread=(await req('/chats/'+chat+'/messages?unread=1',bob.token)).data;
  assert.equal(unread.messages.length,96);
  assert.equal(unread.hasNewer,true);
  assert.equal(unread.firstUnreadSeq,unread.messages[1].seq);
  const next=(await req('/chats/'+chat+'/messages?after='+unread.messages.at(-1).seq+'&limit=200',bob.token)).data;
  assert.equal(next.hasNewer,false);
  assert.deepEqual(unread.messages.concat(next.messages).map(row=>row.id).sort(),ids.sort());
});
test('durable changes replay edits and deletions with current ACL filtering',async()=>{
  let head=0,more;do{const r=await req('/sync?after='+head,alice.token);head=r.data.cursor;more=r.data.hasMore;}while(more);
  await req('/messages/'+message.id,alice.token,{text:'Edited after disconnection'},'PATCH');let r=await req('/sync?after='+head,bob.token);assert.ok(r.data.changes.some(c=>c.chat_id===chat));
  r=await req('/sync?after=0',eve.token);assert.equal(r.data.changes.some(c=>c.chat_id===chat),false);
  await req('/messages/'+message.id,alice.token,null,'DELETE');assert.equal((await req('/chats/'+chat+'/messages?q=Edited',bob.token)).data.messages.length,0);
});
test('revoked membership applies to already-open WebSocket, HTTP and replay',async()=>{
  const group=(await req('/chats',alice.token,{kind:'group',title:'private',members:[bob.user.id]})).data.id;
  const ws=new WebSocket(h.base.replace('http','ws')+'/ws');const events=[];ws.on('message',d=>events.push(JSON.parse(d)));await new Promise(r=>ws.once('open',r));ws.send(JSON.stringify({type:'auth',token:bob.token}));await new Promise(r=>setTimeout(r,80));
  await req('/chats/'+group+'/members?id='+bob.user.id,alice.token,null,'DELETE');await req('/chats/'+group+'/messages',alice.token,{text:'Must not leak'});ws.send(JSON.stringify({type:'typing',chat:group}));await new Promise(r=>setTimeout(r,100));assert.equal(events.some(e=>e.type==='message'&&e.chat===group),false);assert.ok(events.some(e=>e.type==='error'));
  assert.equal((await req('/chats/'+group+'/messages',bob.token)).status,403);assert.equal((await req('/sync',bob.token)).data.changes.some(e=>e.chat_id===group),false);ws.close();
});
test('file SHA-256 and verified backup restore preserve data and drop sessions',async()=>{
  const payload=crypto.randomBytes(4096);const res=await fetch(h.base+'/api/upload',{method:'POST',headers:{Authorization:'Bearer '+alice.token,'X-File-Name':'bytes.bin'},body:payload});file=await res.json();assert.equal(file.sha256,crypto.createHash('sha256').update(payload).digest('hex'));
  await req('/chats/'+chat+'/messages',alice.token,{attachment:file.id,text:'File'});const download=await fetch(h.base+'/api/files/'+file.id,{headers:{Authorization:'Bearer '+bob.token}});assert.deepEqual(Buffer.from(await download.arrayBuffer()),payload);
  const target=path.join(h.folder,'backup');const manifest=await createBackup(h.folder,target);assert.equal(manifest.files[0].sha256,file.sha256);
  const restored=new DatabaseSync(path.join(target,'sfera.sqlite'));assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(restored.prepare("SELECT count(*) n FROM users WHERE account_type!='system'").get().n,3);assert.equal(restored.prepare('SELECT count(*) n FROM sessions').get().n,0);restored.close();assert.deepEqual(fs.readFileSync(path.join(target,'uploads',file.id)),payload);
});
test('sessions: private listing, immediate connection closure, all-others revocation',async()=>{
  const second=(await req('/login',null,{username:'alice',password:'Sfera-Testing-2026'})).data;const listing=(await req('/sessions',second.token)).data;assert.equal(listing.length,2);assert.ok(listing.every(s=>!s.hash));
  const old=listing.find(s=>!s.current);assert.equal((await req('/sessions/'+old.id,eve.token,null,'DELETE')).status,404);
  const ws=new WebSocket(h.base.replace('http','ws')+'/ws');await new Promise(r=>ws.once('open',r));ws.send(JSON.stringify({type:'auth',token:alice.token}));await new Promise(r=>setTimeout(r,50));const closed=new Promise(resolve=>ws.once('close',code=>resolve(code)));
  await req('/sessions?others=1',second.token,null,'DELETE');assert.equal(await closed,4001);assert.equal((await req('/me',alice.token)).status,401);assert.equal((await req('/me',second.token)).status,200);
});
