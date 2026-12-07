'use strict';
const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const h=harness('preferences');let alice,bob,saved,folder;
after(()=>h.stop());
test('account settings and folders are owned, validated and persist across restart',async()=>{
 await h.boot();alice=(await h.request('/register',null,{username:'settings_alice',name:'Alice',password:'Settings-2026'})).data;bob=(await h.request('/register',null,{username:'settings_bob',name:'Bob',password:'Settings-2026'})).data;
 assert.equal((await h.request('/preferences')).status,401);assert.equal((await h.request('/preferences',alice.token)).data.notifications,true);
 assert.equal((await h.request('/preferences',alice.token,{preview:false,calls:'contacts'},'PATCH')).status,200);assert.equal((await h.request('/preferences',bob.token)).data.preview,true);assert.equal((await h.request('/preferences',alice.token,{calls:'invalid'},'PATCH')).status,400);
 saved=(await h.request('/chats',alice.token)).data.find(c=>c.kind==='saved');folder=(await h.request('/folders',alice.token,{name:'Личное',types:['direct'],include:[saved.id],exclude:[],excludeMuted:false,unreadOnly:false})).data;
 assert.ok(folder.id);assert.deepEqual((await h.request('/folders',bob.token)).data,[]);assert.equal((await h.request('/folders/'+folder.id,bob.token,null,'DELETE')).status,404);
 const bobSaved=(await h.request('/chats',bob.token)).data[0];assert.equal((await h.request('/folders',alice.token,{...folder,include:[bobSaved.id]})).status,403);
 await h.stop();await h.boot();assert.equal((await h.request('/preferences',alice.token)).data.calls,'contacts');assert.equal((await h.request('/folders',alice.token)).data[0].name,'Личное');
});
test('folder revision conflicts and exact owned reorder do not lose or leak data',async()=>{
 const second=(await h.request('/folders',alice.token,{name:'Работа',types:['group'],include:[],exclude:[],excludeMuted:true,unreadOnly:false})).data;
 assert.equal((await h.request('/folders/'+folder.id,alice.token,{...folder,name:'Заметки'},'PATCH')).status,200);assert.equal((await h.request('/folders/'+folder.id,alice.token,{...folder,name:'Устаревшая правка'},'PATCH')).status,409);
 assert.equal((await h.request('/folders/order',alice.token,{ids:[second.id,folder.id]},'PUT')).status,200);assert.equal((await h.request('/folders/order',alice.token,{ids:[second.id,second.id]},'PUT')).status,409);
 assert.deepEqual((await h.request('/folders',alice.token)).data.map(f=>f.id),[second.id,folder.id]);assert.equal((await h.request('/folders/'+folder.id,alice.token,null,'DELETE')).status,200);assert.equal((await h.request('/chats/'+saved.id+'/messages',alice.token)).status,200);
});
test('server enforces typing and call privacy on WebSocket',async()=>{
 const {WebSocket}=require('ws');const chat=(await h.request('/chats',alice.token,{kind:'direct',members:[bob.user.id]})).data;const connect=token=>new Promise((resolve,reject)=>{const ws=new WebSocket(h.base.replace('http','ws')+'/ws');ws.on('error',reject);ws.on('open',()=>ws.send(JSON.stringify({type:'auth',token})));ws.on('message',raw=>{if(JSON.parse(raw).type==='ready')resolve(ws);});});const a=await connect(alice.token),b=await connect(bob.token);try{
 await h.request('/preferences',bob.token,{calls:'nobody'},'PATCH');const result=new Promise(resolve=>a.once('message',raw=>resolve(JSON.parse(raw))));a.send(JSON.stringify({type:'signal',chat:chat.id,to:bob.user.id,action:'offer',payload:{}}));assert.equal((await result).type,'error');
 await h.request('/preferences',alice.token,{typing:false},'PATCH');const received=[];b.on('message',raw=>received.push(JSON.parse(raw)));a.send(JSON.stringify({type:'typing',chat:chat.id}));await new Promise(r=>setTimeout(r,250));assert.equal(received.some(e=>e.type==='typing'),false);
 }finally{a.close();b.close();}
});
