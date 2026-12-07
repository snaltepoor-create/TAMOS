// JavaScript, tests/agent-api.cjs, real owned accounts, same ACLs, scoped keys and replayable compact events.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{harness}=require('./harness.cjs');
async function fixture(name,{enabled=true}={}){const h=harness(name),prior=process.env.TAMOS_AGENT_API_ENABLED;process.env.TAMOS_AGENT_API_ENABLED=enabled?'1':'0';await h.boot();if(prior===undefined)delete process.env.TAMOS_AGENT_API_ENABLED;else process.env.TAMOS_AGENT_API_ENABLED=prior;
const req=(p,t,b,m)=>h.request(p,t,b,m),owner=(await req('/register',null,{username:'agent_owner',name:'Алексей',password:'Agent-Local-Test-2026'})).data,peer=(await req('/register',null,{username:'agent_peer',name:'Марина',password:'Agent-Local-Test-2026'})).data;
const create=async(username='helper_ai')=>{const r=await req('/agents',owner.token,{name:'Помощник',username,client_id:crypto.randomUUID()});assert.equal(r.status,201,JSON.stringify(r.data));return r.data.agent;},key=async(a,options={})=>{const r=await req('/agents/'+a.id+'/keys',owner.token,{client_id:crypto.randomUUID(),...options});assert.equal(r.status,201,JSON.stringify(r.data));return r.data;},call=(t,method,p,body)=>req('/agent/v1/request',t,{method,path:p,body});return {h,req,owner,peer,create,key,call,stop:()=>h.stop()};}
test('agent feature is closed by default and does not alter ordinary profiles',async()=>{const f=await fixture('ai-disabled',{enabled:false});try{assert.equal((await f.req('/agents',f.owner.token)).status,404);assert.equal((await f.req('/me',f.owner.token)).data.user.name,'Алексей');assert.equal((await f.req('/me',f.owner.token)).data.user.ai,false);}finally{await f.stop();}});
test('owner binding, one-time hashed keys, classification and creation quota',async()=>{const f=await fixture('ai-owner');const{req,h,owner,peer}=f;try{const client=crypto.randomUUID(),data={name:'Секретарь',username:'secretary_ai',client_id:client},first=await req('/agents',owner.token,data);assert.equal(first.status,201);const a=first.data.agent;assert(a.ai);assert.equal(a.owner_id,owner.user.id);assert(a.name.endsWith(' · ИИ'));assert.equal((await req('/agents',owner.token,data)).data.agent.id,a.id);assert.equal((await req('/agents',owner.token,{...data,name:'Другое'})).status,409);assert.equal((await req('/agents/'+a.id,peer.token)).status,404);
const issued=await f.key(a),list=(await req('/agents/'+a.id+'/keys',owner.token)).data;assert(!JSON.stringify(list).includes(issued.token));const db=new DatabaseSync(path.join(h.folder,'sfera.sqlite'));const row=db.prepare('SELECT token_hash FROM agent_keys WHERE id=?').get(issued.key.id);assert.equal(row.token_hash,crypto.createHash('sha256').update(issued.token).digest('hex'));assert(!fs.readFileSync(path.join(h.folder,'sfera.sqlite')).includes(Buffer.from(issued.token)));db.close();assert.equal((await req('/api/no',issued.token)).status,403);
assert.equal((await req('/agent/v1/request',issued.token,{method:'POST',path:'/agents',body:data})).status,403);assert.equal((await f.call(issued.token,'PATCH','/me',{name:'Новая роль',bio:'',username:'secretary_ai',ai:false,account_type:'user'})).data.ai,true);assert((await req('/users?q=secretary_ai',owner.token)).data[0].name.endsWith(' · ИИ'));
await f.create('another_ai');await f.create('third_ai');assert.equal((await req('/agents',owner.token,{name:'Четвёртый',username:'fourth_ai',client_id:crypto.randomUUID()})).status,403);
const kclient=crypto.randomUUID();assert.equal((await req('/agents/'+a.id+'/keys',owner.token,{client_id:kclient})).status,201);assert.equal((await req('/agents/'+a.id+'/keys',owner.token,{client_id:kclient})).data.code,'KEY_ALREADY_CREATED');
}finally{await f.stop();}});
test('messages, uploads, edits, reactions and ownership use the normal handlers',async()=>{const f=await fixture('ai-content');try{const a=await f.create(),k=await f.key(a),dm=await f.call(k.token,'POST','/chats',{kind:'direct',members:[f.peer.user.id]});assert.equal(dm.status,201);const cid=dm.data.id,client=crypto.randomUUID(),body={text:'Проверка от ИИ',client_id:client};const sent=await f.req('/agent/v1/chats/'+cid+'/messages',k.token,body);assert.equal(sent.status,201);assert(sent.data.message.sender.ai);assert.equal((await f.req('/agent/v1/chats/'+cid+'/messages',k.token,body)).data.message.duplicate,true);assert.equal((await f.req('/agent/v1/chats/'+cid+'/messages',k.token,{...body,text:'Другой текст'})).status,409);assert.equal((await f.call(k.token,'PATCH','/messages/'+sent.data.message.id,{text:'Исправлено'})).status,200);assert.equal((await f.call(k.token,'POST','/messages/'+sent.data.message.id+'/reaction',{emoji:'👍'})).status,200);
const up=await fetch(f.h.base+'/api/agent/v1/files',{method:'POST',headers:{Authorization:'Bearer '+k.token,'X-File-Name':'agent.txt','Content-Type':'text/plain'},body:'real AI file'});assert.equal(up.status,201);const file=await up.json();const post=await f.req('/agent/v1/chats/'+cid+'/messages',k.token,{text:'Документ',attachment:file.id,presentation:'document',client_id:crypto.randomUUID()});assert.equal(post.status,201);const dl=await fetch(f.h.base+'/api/agent/v1/files/'+file.id,{headers:{Authorization:'Bearer '+k.token}});assert.equal(await dl.text(),'real AI file');const peerHistory=(await f.req('/chats/'+cid+'/messages',f.peer.token)).data.messages;assert.equal(peerHistory.length,2);assert(peerHistory.every(m=>m.sender_ai&&m.sender_name.endsWith(' · ИИ')));assert.equal((await f.req('/chats/'+cid, k.token)).status,403);assert.equal((await f.call(k.token,'POST','/security/recovery',{password:'x'})).status,403);
}finally{await f.stop();}});
test('read-only and per-chat scopes cannot escape through generic calls or files',async()=>{const f=await fixture('ai-scopes');try{const a=await f.create(),full=await f.key(a),g1=(await f.call(full.token,'POST','/chats',{kind:'group',title:'Разрешённая',members:[]})).data,g2=(await f.call(full.token,'POST','/chats',{kind:'group',title:'Другой чат',members:[]})).data,limited=await f.key(a,{permissions:['read'],chat_ids:[g1.id]});assert.equal((await f.req('/agent/v1/chats',limited.token)).data.chats.length,1);assert.equal((await f.req('/agent/v1/chats/'+g2.id+'/messages',limited.token)).status,403);assert.equal((await f.req('/agent/v1/chats/'+g1.id+'/messages',limited.token,{text:'Нельзя',client_id:crypto.randomUUID()})).status,403);assert.equal((await f.call(limited.token,'GET','/chats/'+g2.id+'/messages')).status,403);assert.equal((await f.call(limited.token,'GET','/library/messages')).status,403);assert.equal((await f.call(limited.token,'POST','/chats',{kind:'group',title:'Нельзя',members:[]})).status,403);
const untrusted=(await f.req('/chats',f.owner.token,{kind:'group',title:'Чужой',members:[]})).data;assert.equal((await f.call(full.token,'GET','/chats/'+untrusted.id+'/messages')).status,403);assert.equal((await f.req('/agent/v1/bootstrap',f.owner.token)).status,403);
}finally{await f.stop();}});
test('durable event cursors replay, bind identity and survive restart without leaking old hidden history',async()=>{const f=await fixture('ai-events');try{const a=await f.create(),k=await f.key(a),g=(await f.req('/chats',f.owner.token,{kind:'group',title:'История',members:[a.id]})).data,base=(await f.req('/agent/v1/bootstrap',k.token)).data;
const old=(await f.req('/chats/'+g.id+'/messages',f.owner.token,{text:'Старая история'})).data;const e=(await f.req('/agent/v1/events?cursor='+encodeURIComponent(base.cursor),k.token)).data;assert(e.events.some(x=>x.message?.id===old.id));assert.deepEqual((await f.req('/agent/v1/events?cursor='+encodeURIComponent(base.cursor),k.token)).data.events,e.events);
await f.req('/groups/'+g.id+'/members/'+a.id,f.owner.token,{},'DELETE');await f.req('/groups/'+g.id+'/settings',f.owner.token,{history:'hidden'},'PATCH');const invite=(await f.req('/groups/'+g.id+'/invites',f.owner.token,{})).data;await f.call(k.token,'POST','/group-invites/join',{token:invite.link.slice(15)});assert(!(await f.req('/agent/v1/events?cursor='+encodeURIComponent(base.cursor),k.token)).data.events.some(x=>x.message?.id===old.id));assert.equal((await f.req('/agent/v1/messages/'+old.id,k.token)).status,404);
const a2=await f.create('other_helper_ai'),k2=await f.key(a2);assert.equal((await f.req('/agent/v1/events?cursor='+encodeURIComponent(base.cursor),k2.token)).status,400);assert.equal((await f.req('/agent/v1/events?cursor='+encodeURIComponent(base.cursor+'x'),k.token)).status,400);
const beforeRestart=(await f.req('/agent/v1/bootstrap',k.token)).data;await f.stop();process.env.TAMOS_AGENT_API_ENABLED='1';await f.h.boot();delete process.env.TAMOS_AGENT_API_ENABLED;const newer=(await f.req('/chats/'+g.id+'/messages',f.owner.token,{text:'После перезапуска'})).data;assert((await f.req('/agent/v1/events?cursor='+encodeURIComponent(beforeRestart.cursor),k.token)).data.events.some(x=>x.message?.id===newer.id));assert.equal((await f.req('/agent/v1/events/ack',k.token,{cursor:beforeRestart.cursor})).status,200);
}finally{await f.stop();}});
test('long polling wakes for messages and revoked keys stop pending access',async()=>{const f=await fixture('ai-poll');try{const a=await f.create(),k=await f.key(a),g=(await f.req('/chats',f.owner.token,{kind:'group',title:'Ожидание',members:[a.id]})).data,bootstrap=(await f.req('/agent/v1/bootstrap',k.token)).data,started=Date.now(),wait=f.req('/agent/v1/events?wait=3&cursor='+encodeURIComponent(bootstrap.cursor),k.token);await new Promise(r=>setTimeout(r,350));await f.req('/chats/'+g.id+'/messages',f.owner.token,{text:'Разбудить'});const reply=await wait;assert.equal(reply.status,200);assert(Date.now()-started>=350);assert.equal(reply.data.events.filter(x=>x.type==='message.created').length,1);
const next=(await f.req('/agent/v1/bootstrap',k.token)).data,pending=f.req('/agent/v1/events?wait=10&cursor='+encodeURIComponent(next.cursor),k.token);await new Promise(r=>setTimeout(r,250));await f.req('/agents/'+a.id+'/keys/'+k.key.id,f.owner.token,null,'DELETE');const stopped=await pending;assert.equal(stopped.status,401);assert.equal((await f.req('/agent/v1/bootstrap',k.token)).status,401);
}finally{await f.stop();}});
test('channel author remains AI-labelled, ordinary publisher rights and blocks still apply',async()=>{const f=await fixture('ai-channel');try{const a=await f.create(),k=await f.key(a),channel=(await f.req('/chats',f.owner.token,{kind:'channel',title:'Новости',members:[a.id]})).data;assert.equal((await f.req('/agent/v1/chats/'+channel.id+'/messages',k.token,{text:'Нет прав',client_id:crypto.randomUUID()})).status,403);await f.req('/channels/'+channel.id+'/admins',f.owner.token,{id:a.id,rights:{post_messages:true}});const sent=await f.req('/agent/v1/chats/'+channel.id+'/messages',k.token,{text:'Публикация',client_id:crypto.randomUUID()});assert.equal(sent.status,201);assert(sent.data.message.sender.ai);assert(sent.data.message.sender.name.endsWith(' · ИИ'));assert.equal((await f.call(k.token,'POST','/channels/'+channel.id+'/admins',{id:f.peer.user.id,rights:{add_admins:true}})).status,403);
const dm=(await f.call(k.token,'POST','/chats',{kind:'direct',members:[f.peer.user.id]})).data;await f.req('/block',f.peer.token,{id:a.id,blocked:true});assert.equal((await f.req('/agent/v1/chats/'+dm.id+'/messages',k.token,{text:'Заблокировано',client_id:crypto.randomUUID()})).status,403);
}finally{await f.stop();}});

test('model accounting reserves capacity, checks owner boundaries and settles each run once', async () => {
  const f = await fixture('ai-model-budget');
  try {
    const agent = await f.create();
    const key = await f.key(agent, { permissions: ['write'] });
    const sibling = await f.key(agent, { permissions: ['write'] });
    const readOnly = await f.key(agent, { permissions: ['read'] });
    const route = '/agents/' + agent.id + '/usage';
    assert.equal((await f.req(route, f.peer.token)).status, 404);
    assert.equal((await f.req(route, f.owner.token, { daily_tokens: 200 }, 'PATCH')).data.daily_tokens, 200);
    const reserve = (token, client_id, tokens) => f.req('/agent/v1/usage/reserve', token, { client_id, tokens });
    const id = crypto.randomUUID();
    assert.equal((await reserve(readOnly.token, id, 120)).status, 403);
    const simultaneous = await Promise.all([reserve(key.token, id, 120), reserve(key.token, id, 120)]);
    assert.deepEqual(simultaneous.map(result => result.data.acquired).sort(), [false, true]);
    assert.equal((await reserve(key.token, crypto.randomUUID(), 81)).data.error.code, 'MODEL_BUDGET_EXCEEDED');
    assert.equal((await reserve(sibling.token, id, 120)).status, 409);
    const pending = (await f.req(route, f.owner.token)).data;
    assert.equal(pending.reserved_tokens, 120);
    assert.equal(pending.calls, 0);
    const body = { client_id: id, input_tokens: 45, output_tokens: 15, cached_tokens: 10, calls: 2, duration_ms: 180, result: 'ok' };
    assert.equal((await f.req('/agent/v1/usage/finish', sibling.token, body)).status, 404);
    assert.equal((await f.req('/agent/v1/usage/finish', key.token, body)).data.duplicate, false);
    assert.equal((await f.req('/agent/v1/usage/finish', key.token, body)).data.duplicate, true);
    assert.equal((await f.req('/agent/v1/usage/finish', key.token, { ...body, output_tokens: 16 })).status, 409);
    assert.equal((await reserve(key.token, crypto.randomUUID(), 140)).data.acquired, true);
    const usage = (await f.req(route, f.owner.token)).data;
    assert.deepEqual([usage.calls, usage.input_tokens, usage.output_tokens, usage.cached_tokens, usage.average_ms, usage.reserved_tokens],
      [2, 45, 15, 10, 180, 140]);
  } finally {
    await f.stop();
  }
});

test('reaction and poll vote retries cannot undo a later action', async () => {
  const f = await fixture('ai-repeat-actions');
  try {
    const agent = await f.create();
    const chat = (await f.req('/chats', f.owner.token, { kind: 'direct', members: [agent.id] })).data;
    const outside = (await f.req('/chats', f.owner.token, { kind: 'group', title: 'Другой чат', members: [agent.id] })).data;
    const key = await f.key(agent, { permissions: ['read', 'write'], chat_ids: [chat.id] });
    const poll = (await f.req('/chats/' + chat.id + '/messages', f.owner.token, {
      poll: { question: 'Выбор', options: ['Да', 'Нет'], multiple: true },
    })).data;
    const hidden = (await f.req('/chats/' + outside.id + '/messages', f.owner.token, { text: 'Отдельный чат' })).data;
    assert.equal((await f.call(key.token, 'PUT', '/messages/' + hidden.id + '/reaction', {
      emoji: '👍', active: true, client_id: crypto.randomUUID(),
    })).status, 403);
    for (const [name, args] of [['reaction', { emoji: '👍' }], ['vote', { option: 0 }]]) {
      const route = '/messages/' + poll.id + '/' + name;
      const first = { ...args, active: true, client_id: crypto.randomUUID() };
      const send = payload => f.call(key.token, 'PUT', route, payload);
      assert.equal((await send(first)).data.changed, true);
      assert.equal((await send(first)).data.duplicate, true);
      assert.equal((await send({ ...first, active: false })).data.error.code, 'IDEMPOTENCY_CONFLICT');
      assert.equal((await send({ ...first, client_id: crypto.randomUUID(), active: false })).data.changed, true);
      assert.equal((await send(first)).data.duplicate, true);
    }
    const result = (await f.req('/chats/' + chat.id + '/messages', f.owner.token)).data.messages.find(row => row.id === poll.id);
    assert.deepEqual(result.reactions, []);
    assert.deepEqual(result.votes, []);
  } finally {
    await f.stop();
  }
});
