'use strict';
const VERSION=require('./package.json').version;
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const gzip = promisify(require('node:zlib').gzip);
const { DatabaseSync } = require('node:sqlite');
const { WebSocketServer, WebSocket } = require('ws');

const internet=require('./core/internet.cjs');
const sharing=require('./public/sharing-model.js');
const MAX_UPLOAD=Number(process.env.SFERA_MAX_UPLOAD_BYTES||50*1024*1024);
if(!Number.isSafeInteger(MAX_UPLOAD)||MAX_UPLOAD<1||MAX_UPLOAD>64*1024*1024)throw Error('SFERA_MAX_UPLOAD_BYTES must be between 1 and 67108864');
const DATA = process.env.SFERA_DATA || path.join(__dirname, 'data');
fs.mkdirSync(path.join(DATA, 'uploads'), { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'sfera.sqlite'));
require('./core/migrate.cjs').migrate(db);
const {attachReliability,requestHash}=require('./core/reliability.cjs');
const statements = new Map();
const statementCacheLimit = 256;
function statement(sql) {
  let prepared = statements.get(sql);
  if (prepared) {
    statements.delete(sql);
  } else {
    prepared = db.prepare(sql);
    if (statements.size >= statementCacheLimit) statements.delete(statements.keys().next().value);
  }
  statements.set(sql, prepared);
  return prepared;
}
const q = (sql, ...params) => statement(sql).all(...params);
const one = (sql, ...params) => statement(sql).get(...params);
const run = (sql, ...params) => {
  const result = statement(sql).run(...params);
  if(result.changes)agentAPI?.observeWrite();
  return result;
};
const id = () => crypto.randomUUID();
const digest = s => crypto.createHash('sha256').update(s).digest('hex');
const now = () => Date.now();
const online = new Map();
let systemInbox,groups,groupCalls,channels,channelLive,agentAPI;
const rate = new Map();
const preferences=require('./core/preferences.cjs').attachPreferences({db,q,one,run,json,fail,member,changed,notifyUser});
const media=require('./core/media.cjs').attachMedia({one,q,run,json,fail,DATA,avatarAccess:(owner,viewer)=>privacyAllowed(owner,viewer,"photo"),historySQL:(...a)=>groups.sql(...a),extraFileAccess:(f,u)=>channels?.extraFileAccess(f,u)||false});
const stickers=require('./core/stickers.cjs').attachStickers({q,one,run,db,json,fail,media,DATA,limited});
const {attachTransfers,writeChunks}=require('./core/transfers.cjs');
const transfers=attachTransfers({q,one,run,json,fail,DATA,media});
const releases=require('./core/releases.cjs').attach({json,fail});
const drafts=require('./core/drafts.cjs').attach({q,one,run,member,json,fail,notifyUser});
const calls=require('./core/calls.cjs').attachCalls({q,one,run,json,fail,canPost,member,privacyAllowed,notifyUser});
const usernames=require('./core/usernames.cjs').attach({one,q,fail});
const library=require('./core/message-library.cjs').attach({db,q,one,run,json,fail,limited,member,chatInfo,presentMessages,historySQL:(...a)=>groups.sql(...a)});
const profiles=require('./core/profiles.cjs').attachProfiles({q,one,run,json,fail,publicUser,presentMessage,member,limited,privacyAllowed,historySQL:(...a)=>groups.sql(...a)});
const push=require('./core/push.cjs').attachPush({q,one,run,json,fail,preferences,messageVisible:(m,u)=>groups.visible(m,u),inquiryNotice:(u,t)=>channels?.notice(u,t),pendingInquiries:u=>channels?.pendingNotices(u)||[]});
const reliability=attachReliability({db,q,one,run,fail,member,json,online,notifyChat,messageVisible:(m,u)=>groups.visible(m,u),onRead:(cid,uid,seq)=>systemInbox?.markRead(cid,uid,seq),audit:(...args)=>securityEvents.event(...args)});
const securityEvents=require('./core/security-events.cjs').attachSecurityEvents({q,one,run,json,fail,notifyUser,limited,revoke:hash=>reliability.revoke(hash)});
const support=require('./core/support.cjs').attachSupport({db,q,one,run,json,fail,limited,notifyUser,changed,DATA});
systemInbox=require('./core/system-inbox.cjs').attach({db,q,one,run,json,fail,limited,support,securityEvents,notifyChat,presentMessage});
const directory=require('./core/directory.cjs').attach({db,q,one,run,json,fail,publicUser,support,changed,chatInfo,member,joinGroup:(cid,uid)=>groups.join(cid,uid),joinChannel:(cid,uid)=>channels.join(cid,uid)});
groups=require('./core/groups.cjs').attach({db,q,one,run,json,fail,member,changed,notifyUser,notifyChat,publicUser,privacyAllowed,presentMessage,DATA,onMemberRemoved:(...a)=>groupCalls?.removeMember(...a)});
groupCalls=require('./core/group-calls.cjs').attach({db,q,one,run,json,fail,groups,notifyUser,changed,publicUser});
channels=require('./core/channels.cjs').attach({db,q,one,run,json,fail,member,changed,notifyUser,notifyChat,publicUser,privacyAllowed,presentMessage,DATA,media,groups,limited});
channelLive=require('./core/channel-live.cjs').attach({q,one,run,json,fail,channels,groups,notifyUser,changed,limited});
systemInbox.bootstrap();
function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function limited(key, max, span = 60000) {
  const bucket = rate.get(key);
  if (!bucket || bucket.until < now()) { rate.set(key, { count: 1, until: now() + span }); return; }
  if (++bucket.count > max) fail(429, 'Слишком много запросов. Попробуйте чуть позже.');
}
function privacyAllowed(target,viewer,key){if(target===viewer)return true;const rule=preferences.get(target)[key];return rule!=='nobody'&&(rule!=='contacts'||!!one('SELECT 1 FROM contacts WHERE user_id=? AND contact_id=?',target,viewer||''));}
function publicUser(u,viewer=u.id) { const ai=!!agentAPI?.isAI(u.id);return { id: u.id, ai, bot:u.account_type==='bot', username: u.public_username || '', name: ai?u.name.replace(/ · ИИ$/u,'')+' · ИИ':u.name, bio: u.bio, avatar:privacyAllowed(u.id,viewer,'photo')?(u.avatar||''):'', avatarOriginal:privacyAllowed(u.id,viewer,'photo')&&u.avatar_original?one('SELECT id,name,mime,size,sha256 FROM uploads WHERE id=?',u.avatar_original):null, online:privacyAllowed(u.id,viewer,'presence')&&!!online.get(u.id)?.size }; }
function selfUser(u){return {...publicUser(u),login:u.username,tamosAdministrator:support.isAdmin(u)};}
function getSession(token) { return token && one("SELECT u.*, s.hash session_hash,s.session_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>? AND u.account_type!='system' AND NOT EXISTS(SELECT 1 FROM agent_accounts a WHERE a.user_id=u.id)", digest(token), now()); }
function member(chat, user) { const m = one('SELECT c.*,m.muted,m.archived,m.pinned,m.last_read,m.read_seq,m.delivered_seq FROM chats c JOIN members m ON m.chat_id=c.id WHERE c.id=? AND m.user_id=?', chat, user); if (!m) fail(403, 'Нет доступа к чату'); groups?.active(chat);return m; }
function canPost(chat, user) {
  const c = member(chat, user);
  if(c.kind==='system')fail(403,'Системные сообщения управляются командами TAMOS');
  if(c.kind==='channel')channels.requireRight(c.id,user,'post_messages');
  if (c.kind === 'direct') { const other = one('SELECT user_id FROM members WHERE chat_id=? AND user_id!=?', chat, user); if (other && one('SELECT 1 FROM blocks WHERE (user_id=? AND blocked_id=?) OR (user_id=? AND blocked_id=?)', user, other.user_id, other.user_id, user)) fail(403, 'Обмен сообщениями заблокирован'); }
  return c;
}
function notifyUser(user, data, raw, presentation) {
  if(groups&&data.type==='message'&&data.message){
    raw??=one('SELECT * FROM messages WHERE id=?',data.message.id);
    if(!raw||!groups.visible(raw,user))return;
    data={...data,message:presentMessage(raw,user,presentation)};
  }
  if(systemInbox&&data.type==='security')systemInbox.security(user,data.eventId);
  if(systemInbox&&data.type==='support-changed')systemInbox.refresh(user);
  push.notify(user,data);
  if(data.type==='presence'&&!privacyAllowed(data.user,user,'presence'))data={...data,online:false};
  let payload;
  for(const ws of online.get(user)||[])if(ws.readyState===WebSocket.OPEN){
    if(one('SELECT 1 FROM sessions WHERE hash=? AND expires>?',ws.sessionHash,now()))ws.send(payload??=JSON.stringify(data));
    else ws.close(4001,'Session expired');
  }
}
function notifyChat(chat, data) {
  const raw=data.type==='message'&&data.message?one('SELECT * FROM messages WHERE id=?',data.message.id):null;
  if(data.type==='message'&&data.message&&!raw)return;
  const presentation=raw?loadMessagePresentation([raw]):undefined;
  for(const {user_id} of q('SELECT user_id FROM members WHERE chat_id=?',chat))notifyUser(user_id,data,raw,presentation);
}
function changed(chat) { notifyChat(chat, { type: 'changed', chat }); }
function rowsById(values,sql) {
  const ids=[...new Set(values.filter(Boolean))],result=[];
  for(let i=0;i<ids.length;i+=200){
    const batch=ids.slice(i,i+200),markers=batch.map(()=>'?').join(',');
    result.push(...q(sql.replace('@ids',markers),...batch));
  }
  return result;
}
function indexRows(rows,key) { return new Map(rows.map(row=>[row[key],row])); }
function groupRows(rows,key) {
  const result=new Map();
  for(const row of rows){
    const {[key]:id,...value}=row;
    if(!result.has(id))result.set(id,[]);
    result.get(id).push(value);
  }
  return result;
}
const senderSQL="SELECT id,name,public_username,EXISTS(SELECT 1 FROM agent_accounts a WHERE a.user_id=users.id) ai FROM users WHERE id";
const replySQL="SELECT m.id,m.text,u.name,m.chat_id,m.seq,EXISTS(SELECT 1 FROM agent_accounts a WHERE a.user_id=m.sender) ai FROM messages m JOIN users u ON u.id=m.sender WHERE m.deleted=0 AND m.scheduled=0 AND m.id";
function loadMessagePresentation(messages) {
  const ids=messages.map(m=>m.id);
  const polls=new Map(messages.filter(m=>m.poll).map(m=>[m.id,JSON.parse(m.poll)]));
  const voteIds=messages.map(m=>polls.get(m.id)?.vote_message||m.id);
  const files=messages.filter(m=>m.attachment).map(m=>JSON.parse(m.attachment).id);
  return {
    senders:indexRows(rowsById(messages.map(m=>m.sender),senderSQL+' IN (@ids)'),'id'),
    replies:indexRows(rowsById(messages.map(m=>m.reply_to),replySQL+' IN (@ids)'),'id'),
    files:indexRows(rowsById(files,'SELECT id,mime,metadata FROM uploads WHERE id IN (@ids)'),'id'),
    reactions:groupRows(rowsById(ids,'SELECT message_id,emoji,user_id FROM reactions WHERE message_id IN (@ids)'),'message_id'),
    votes:groupRows(rowsById(voteIds,'SELECT message_id,user_id,option_idx FROM votes WHERE message_id IN (@ids)'),'message_id'),
    polls,
    system:indexRows(rowsById(ids,'SELECT message_id,payload FROM system_message_meta WHERE message_id IN (@ids)'),'message_id'),
    groups:groups?.messageMetadata(ids,rowsById),
    channels:channels?.postMetadata(ids,rowsById)
  };
}
function presentMessages(messages,viewer) {
  if(messages.length<2)return messages.map(m=>presentMessage(m,viewer));
  const presentation=loadMessagePresentation(messages);
  return messages.map(m=>presentMessage(m,viewer,presentation));
}
function presentMessage(m, viewer, presentation) {
  if (!m) return null;
  const u = presentation ? presentation.senders.get(m.sender) : one(senderSQL+'=?',m.sender);
  const rich=m.attachment?sharing.readCaption(m.text):null;
  const pollData=m.poll?(presentation?presentation.polls.get(m.id):JSON.parse(m.poll)):null,voteId=pollData?.vote_message||m.id;
  const senderAI=!!u.ai;
  const source=m.reply_to?(presentation?presentation.replies.get(m.reply_to):one(replySQL+'=?',m.reply_to)):null;
  const reply=source&&(!viewer||!groups||groups.visible(source,viewer))?{
    id:source.id,text:sharing.summary(source.text),name:source.ai?source.name.replace(/ · ИИ$/u,'')+' · ИИ':source.name,ai:!!source.ai
  }:null;
  const publication=presentation ? presentation.channels?.get(m.id)||null : channels?.postMeta(m.id);
  const group=presentation ? presentation.groups?.get(m.id)||null : groups?.metadata(m.id);
  const system=presentation ? JSON.parse(presentation.system.get(m.id)?.payload||'null') : systemInbox?.meta(m.id);
  const attachment=m.attachment?JSON.parse(m.attachment):null;
  const votes=presentation ? presentation.votes.get(voteId)||[] : q('SELECT user_id,option_idx FROM votes WHERE message_id=?',voteId);
  return { ...m,channel:publication,group,system,...(rich?{text:rich.text}:{}), sender_ai:senderAI, sender_name: senderAI?(publication?.title||u.name).replace(/ · ИИ$/u,'')+' · ИИ':publication?.title||u.name, sender_username: publication?'':u.public_username || '', attachment: attachment ? {...media.enrich(attachment,presentation?.files.get(attachment.id)),...(rich?.poster?{poster:rich.poster}:{})} : null,
    poll: pollData,
    reactions: presentation ? presentation.reactions.get(m.id)||[] : q('SELECT emoji,user_id FROM reactions WHERE message_id=?',m.id),
    votes: votes.map(v=>pollData?.anonymous&&v.user_id!==viewer?{user_id:null,option_idx:v.option_idx}:v),
    reply };
}
function validateChatProfile(b){
 const avatar=b.avatar||'';if(typeof avatar!=='string'||avatar.length>90000||(avatar&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)))fail(400,'Неверная аватарка');
 const description=textValue(b.description||'',500);const visibility=['group','channel'].includes(b.kind)&&b.visibility==='public'?'public':'private';const slug=visibility==='public'?String(b.slug||'').toLowerCase():null;if(slug&&(!require('./core/usernames.cjs').valid(slug)||one('SELECT 1 FROM username_claims WHERE username=?',slug)))fail(400,'Адрес занят или неверен: 5–32 латинских символа, цифры и _');if(visibility==='public'&&!slug)fail(400,'Введите адрес публичного канала');return {avatar,description,visibility,slug};
}
function chatInfo(c, user, snapshot) {
  const channelMembersRestricted=c.kind==='channel'&&!channels.base.admin(c.id,user);
  const people = snapshot ? snapshot.people.get(c.id)||[] :
    q('SELECT u.* FROM users u JOIN members m ON m.user_id=u.id WHERE m.chat_id=?'+(channelMembersRestricted?' AND u.id=?':''),c.id,...(channelMembersRestricted?[user]:[])).map(u=>publicUser(u,user));
  const peer = c.kind === 'direct' ? people.find(u => u.id !== user) : null;
  const floor=snapshot?0:groups?.floor(c.id,user)||0;
  const latest=snapshot?snapshot.latest.get(c.id)||null:presentMessage(one('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq>? ORDER BY seq DESC LIMIT 1',c.id,floor),user);
  return { ...c, system:c.kind==='system', group:c.kind==='group'?groups?.summary(c.id,user):null,...one('SELECT avatar,description,visibility,slug FROM chat_profiles WHERE chat_id=?',c.id), channel:c.kind==='channel'?channels?.summary(c.id,user):null,verification:support.verification(c.id), title: peer?.name || c.title, peer, members: people, latest,
    unread: snapshot?snapshot.unread.get(c.id):one('SELECT count(*) n FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND sender!=? AND seq>?',c.id,user,Math.max(c.read_seq||0,floor)).n };
}
function chatList(user) {
  const floor='COALESCE(gm.history_floor,0)';
  const rows=q(`SELECT c.*,m.muted,m.archived,m.pinned,m.last_read,m.read_seq,m.delivered_seq,
    (SELECT s.id FROM messages s WHERE s.chat_id=c.id AND s.deleted=0 AND s.scheduled=0 AND s.seq>${floor} ORDER BY s.seq DESC LIMIT 1) latest_id,
    (SELECT count(*) FROM messages s WHERE s.chat_id=c.id AND s.deleted=0 AND s.scheduled=0 AND s.sender!=m.user_id AND s.seq>max(COALESCE(m.read_seq,0),${floor})) unread_count
    FROM members m JOIN chats c ON c.id=m.chat_id LEFT JOIN group_member_state gm ON gm.chat_id=c.id AND gm.user_id=m.user_id
    LEFT JOIN group_settings gs ON gs.chat_id=c.id WHERE m.user_id=? AND COALESCE(gs.deleted_at,0)=0 ORDER BY m.rowid`,user);
  const allowedPeople=q(`SELECT p.chat_id,u.* FROM members own JOIN chats c ON c.id=own.chat_id
    JOIN members p ON p.chat_id=own.chat_id JOIN users u ON u.id=p.user_id
    LEFT JOIN group_settings gs ON gs.chat_id=c.id
    WHERE own.user_id=? AND COALESCE(gs.deleted_at,0)=0 AND (c.kind!='channel' OR p.user_id=own.user_id OR c.owner=own.user_id
       OR EXISTS(SELECT 1 FROM group_admins a WHERE a.chat_id=c.id AND a.user_id=own.user_id)) ORDER BY p.rowid`,user);
  const people=new Map(),profiles=new Map();
  for(const {chat_id,...row} of allowedPeople){
    if(!profiles.has(row.id))profiles.set(row.id,publicUser(row,user));
    if(!people.has(chat_id))people.set(chat_id,[]);
    people.get(chat_id).push(profiles.get(row.id));
  }
  const messages=rowsById(rows.map(r=>r.latest_id),'SELECT * FROM messages WHERE id IN (@ids)');
  const latest=indexRows(presentMessages(messages,user),'chat_id');
  const unread=new Map(rows.map(r=>[r.id,r.unread_count]));
  const snapshot={people,latest,unread};
  return rows.map(({latest_id,unread_count,...row})=>chatInfo(row,user,snapshot)).sort((a,b)=>b.pinned-a.pinned||(b.latest?.created||b.created)-(a.latest?.created||a.created));
}
async function body(req, limit = 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) fail(413, 'Превышен размер загрузки'); chunks.push(chunk); }
  return Buffer.concat(chunks);
}
function json(res, data, status = 200) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }
function textValue(v, max, label = 'Текст') { if (typeof v !== 'string' || v.length > max) fail(400, `${label}: недопустимая длина`); return v.trim(); }
function getMessage(mid, uid) { const m = one('SELECT * FROM messages WHERE id=? AND deleted=0', mid); if (!m) fail(404, 'Сообщение не найдено'); member(m.chat_id, uid);if(groups&&!groups.visible(m,uid))fail(404,'Сообщение не найдено'); if (m.scheduled && m.sender !== uid) fail(404, 'Сообщение не найдено'); return m; }
function issueSession(user,req){const token=crypto.randomBytes(32).toString('hex'),sessionId=id(),meta=securityEvents.describe(req);run('INSERT INTO sessions(hash,user_id,expires,session_id,created,last_seen,device,device_hash,platform,os,location) VALUES(?,?,?,?,?,?,?,?,?,?,?)',digest(token),user.id,now()+30*86400000,sessionId,now(),now(),meta.device,req.sferaDevice||null,meta.platform,meta.os,meta.location);if(req.newDevice||req.unusualDevice)securityEvents.event(user.id,req.newDevice?'login_new':'login_unusual',req.securityRequest||sessionId,{...meta,session_id:sessionId});return {token,user:selfUser(user)};}
const accountAccess=require('./core/account-access.cjs').attach({db,q,one,run,fail,json,body,scrypt,limited,clientIP:internet.clientIP,issue:issueSession,revoke:hash=>reliability.revoke(hash),securityEvents});
agentAPI=require('./core/agent-api.cjs').attach({db,q,one,run,json,fail,limited,usernames,member,chatInfo,getMessage,presentMessage,visible:(...a)=>groups.visible(...a),publicUser,extraFileAccess:(...args)=>channels.extraFileAccess(...args),
 invoke:async(req,user,method,url,value)=>{let answer;const response={headersSent:false,setHeader(){},writeHead(status){this.headersSent=true;this.status=status;},end(bytes){answer={status:this.status||200,data:JSON.parse(String(bytes))};}};const child=Object.create(req);child.method=method;await api(child,response,url,{user,body:value||{}});if(!answer)fail(500,'Нет ответа API');return answer;},
 pipe:(req,res,user,url)=>api(req,res,url,{user,body:{}})});
async function api(req, res, url, context) {
  const p = url.pathname; const method = req.method;if(releases.route(req,res,url))return;if(await accountAccess.publicRoute(req,res,url))return;
  if (p === '/api/health') return json(res, { ok: true, app: 'sfera', version: VERSION, ...(process.env.SFERA_TEST_CENTRAL==='stage13'?{testOnly:true,testStage:13}:{}), schema: one('SELECT count(*) n FROM schema_migrations').n });
  if(p==='/api/registration'){
    if(method!=='GET')fail(405,'Нужен GET');
    limited('registration-info:'+internet.clientIP(req),120,600000);
    return json(res,{enabled:internet.registrationOpen(),...accountAccess.registrationStatus(accountAccess.device(req,res))});
  }
  if (p === '/api/register' || p === '/api/login') {
    if (method !== 'POST') fail(405, 'Нужен POST');
    limited('auth:' + internet.clientIP(req), 30, 600000);
    let b;try{b=JSON.parse((await body(req,8192)).toString());}catch(e){if(e.status)throw e;fail(400,'Некорректный JSON');}if(!b||Array.isArray(b)||typeof b!=='object')fail(400,'Нужен объект JSON');
    const username = textValue(b.username, 32, 'Имя пользователя').toLowerCase();
    if (!/^[a-z0-9_]{3,32}$/.test(username)) fail(400, 'Логин: 3–32 латинские буквы, цифры или _');
    if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 128) fail(400, 'Пароль: от 8 до 128 символов');
    const device=accountAccess.device(req,res);let user = one("SELECT * FROM users WHERE username=? AND account_type!='system'", username);
    if (p === '/api/register') { internet.authorizeRegistration(req);accountAccess.requireRegistrationSlot(device);
      if (user) fail(409, 'Этот логин уже занят');
      const name = textValue(b.name, 60, 'Имя'); if (!name) fail(400, 'Укажите имя');
      const salt = crypto.randomBytes(16).toString('hex'); const hash = await scrypt(b.password, salt, 64);
      const uid = id(); const chat = id();
      const publicUsername=Object.hasOwn(b,'publicUsername')?usernames.assign(b.publicUsername,uid):usernames.check(username,uid).available?username:null;
      db.exec('BEGIN');
      try { run('INSERT INTO users(id,username,name,password,created,public_username) VALUES(?,?,?,?,?,?)', uid, username, name, salt + ':' + hash.toString('hex'), now(),publicUsername);
        accountAccess.registration(uid,device);run('INSERT INTO chats VALUES(?,?,?,?,?)', chat, 'saved', 'Избранное', uid, now());
        run('INSERT INTO members(chat_id,user_id) VALUES(?,?)', chat, uid); db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); if (e.message.includes('UNIQUE')) fail(409, 'Логин или никнейм уже занят'); throw e; }
      user = one('SELECT * FROM users WHERE id=?', uid);
    } else {
      const [salt, saved] = (user?.password || '00000000000000000000000000000000:' + '0'.repeat(128)).split(':');
      const hash = await scrypt(b.password, salt, 64);
      if (!user || agentAPI.isAI(user.id) || !crypto.timingSafeEqual(hash, Buffer.from(saved, 'hex')) || one('SELECT password FROM users WHERE id=?',user.id)?.password!==user.password) {securityEvents.failed(user,req,internet.clientIP(req));fail(401, 'Неверный логин или пароль');}
    }
    if(p==='/api/login'){const pending=accountAccess.login(user,device,req);if(pending)return json(res,pending);}
    return json(res,issueSession(user,req));
  }
  if(media.ticketRoute(req,res,url))return;
  const token=(req.headers.authorization || '').replace(/^Bearer /, '');
  const user = context?.user || (token.startsWith('tamos_ai_v1_')?agentAPI.authenticate(token):getSession(token));
  if (!user) fail(401, 'Войдите в аккаунт');
  if(user.agent_key&&!context&&!p.startsWith('/api/agent/v1/'))fail(403,'Ключ ИИ работает только через Agent API');
  limited('api:' + user.id, 1200);
  if(await transfers.route(req,res,url,user))return;
  let b = context?.body || {};
  if (!context && ['POST', 'PATCH', 'PUT','DELETE'].includes(method) && p !== '/api/upload' && p!=='/api/agent/v1/files') { try { b = JSON.parse((await body(req)).toString() || '{}'); } catch (e) { if (e.status) throw e; fail(400, 'Некорректный JSON'); } }
  if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Нужен объект JSON');
  if(!user.agent_key)run('UPDATE sessions SET last_seen=? WHERE hash=? AND last_seen<?',now(),user.session_hash,now()-60000);
  if(!context&&await agentAPI.route(req,res,url,user,b))return;
  if(!user.agent_key)accountAccess.device(req,res);if(['/api/chats','/api/push/pending','/api/me'].includes(p))systemInbox.refresh(user);
  if(await systemInbox.route(req,res,url,user,b))return;
  if(directory.route(req,res,url,user,b))return;
  if(await support.route(req,res,url,user,b))return;
  if(await media.route(req,res,url,user,b))return;
  if(await stickers.route(req,res,url,user,b))return;
  if(securityEvents.route(req,res,url,user,b))return;if(await accountAccess.route(req,res,url,user,b))return;
  if(await reliability.route(req,res,url,user,b))return;
  if(drafts.route(req,res,url,user,b))return;
  if(preferences.route(req,res,url,user,b))return;
  if(await push.route(req,res,url,user,b))return;
  if(profiles.route(req,res,url,user,b))return;
  if(library.route(req,res,url,user))return;
  if(calls.route(req,res,url,user,b))return;
  if (p === '/api/me' && method === 'GET') return json(res, { user: selfUser(user), iceServers: internet.iceServers(user.id) });
  if (p === '/api/me/avatar' && method === 'PUT') {
    const value=b.avatar;
    if(typeof value!=='string'||value.length>90000)fail(400,'Аватарка слишком большая');
    if(value){const m=value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);if(!m)fail(400,'Выберите PNG, JPEG или WebP');const data=Buffer.from(m[2],'base64');const valid=m[1]==='png'?data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?data[0]===255&&data[1]===216&&data[2]===255:data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP';if(!valid)fail(400,'Неверный формат изображения');}
    let original=null;if(value&&b.original){const file=one('SELECT * FROM uploads WHERE id=? AND owner=?',b.original,user.id);if(!file||file.size>15*1024*1024)fail(400,'Исходное фото не найдено или слишком большое');const info=await media.inspect(file.id);if(info.kind!=='photo'||!['image/png','image/jpeg','image/webp'].includes(info.mime)||!info.width||!info.height)fail(400,'Выберите PNG, JPEG или WebP');original=file.id;}run('UPDATE users SET avatar=?,avatar_original=? WHERE id=?',value,original,user.id);for(const c of q('SELECT chat_id FROM members WHERE user_id=?',user.id))changed(c.chat_id);notifyUser(user.id,{type:'account-updated'});return json(res,selfUser(one('SELECT * FROM users WHERE id=?',user.id)));
  }
  if (p === '/api/me' && method === 'PATCH') {
    const name=textValue(b.name,60,'Имя');if(!name)fail(400,'Введите имя');
    const bio=textValue(b.bio||'',200),username=Object.hasOwn(b,'username')?usernames.assign(b.username,user.id):user.public_username;
    try{run('UPDATE users SET name=?,bio=?,public_username=? WHERE id=?',name,bio,username,user.id);}catch(e){if(e.message.includes('UNIQUE'))fail(409,'Этот никнейм уже занят');throw e;}
    for(const c of q('SELECT chat_id FROM members WHERE user_id=?',user.id))changed(c.chat_id);
    notifyUser(user.id,{type:'account-updated'});
    return json(res,selfUser(one('SELECT * FROM users WHERE id=?',user.id)));
  }
  if(p==='/api/usernames/check'&&method==='GET')return json(res,usernames.check(url.searchParams.get('q'),url.searchParams.get('kind')==='community'?null:user.id));
  if (p === '/api/logout' && method === 'POST') { reliability.revoke(user.session_hash); securityEvents.event(user.id,'session_logout',user.session_id,securityEvents.describe(req)); return json(res, { ok: true }); }
  if(p==='/api/users'&&method==='GET')return json(res,usernames.search(url.searchParams.get('q')).filter(u=>u.id!==user.id&&u.account_type!=='system').map(u=>publicUser(u,user.id)));
  if (p === '/api/contacts' && method === 'GET') return json(res, q('SELECT u.* FROM users u JOIN contacts c ON c.contact_id=u.id WHERE c.user_id=?', user.id).map(u => ({ ...publicUser(u,user.id), blocked: !!one('SELECT 1 FROM blocks WHERE user_id=? AND blocked_id=?', user.id, u.id) })));
  if (p === '/api/contacts' && method === 'POST') { if (!one("SELECT 1 FROM users WHERE id=? AND account_type!='system'", b.id) || b.id === user.id) fail(400, 'Пользователь не найден'); run('INSERT OR IGNORE INTO contacts VALUES(?,?)', user.id, b.id); return json(res, { ok: true }); }
  if (p === '/api/block' && method === 'POST') { if (!one('SELECT 1 FROM users WHERE id=?', b.id) || b.id === user.id) fail(400, 'Пользователь не найден'); if (b.blocked) run('INSERT OR IGNORE INTO blocks VALUES(?,?)', user.id, b.id); else run('DELETE FROM blocks WHERE user_id=? AND blocked_id=?', user.id, b.id); return json(res, { ok: true }); }
  if(groups.route(req,res,url,user,b))return;if(await channels.route(req,res,url,user,b))return;if(channelLive.route(req,res,url,user,b))return;if(groupCalls.route(req,res,url,user,b))return;
  if (p === '/api/chats' && method === 'GET') return json(res, chatList(user.id));
  if (p === '/api/chats' && method === 'POST') {
    if (!['direct', 'group', 'channel'].includes(b.kind)) fail(400, 'Неизвестный тип чата');
    if (!Array.isArray(b.members) || b.members.length > 100) fail(400, 'Не более 100 участников');
    const users = [...new Set([user.id, ...b.members])];
    if (b.kind === 'direct' && users.length !== 2) fail(400, 'Выберите собеседника');
    for(const uid of users)if(uid!==user.id&&['group','channel'].includes(b.kind)&&!privacyAllowed(uid,user.id,'invites'))fail(403,'Участник ограничил приглашения в группы и каналы');
    for (const uid of users) if (typeof uid !== 'string' || !one("SELECT 1 FROM users WHERE id=? AND account_type!='system'", uid)) fail(400, 'Пользователь не найден');
    if (b.kind === 'direct') { const existing = one("SELECT c.* FROM chats c JOIN members a ON a.chat_id=c.id JOIN members b ON b.chat_id=c.id WHERE c.kind='direct' AND a.user_id=? AND b.user_id=?", user.id, users.find(u => u !== user.id)); if (existing) return json(res, chatInfo(member(existing.id, user.id), user.id)); }
    const title = b.kind === 'direct' ? '' : textValue(b.title, 100, 'Название'); if (b.kind !== 'direct' && !title) fail(400, 'Введите название');
    const requestId=b.kind!=='direct'&&b.client_id!==undefined?b.client_id:null;
    if(requestId!==null&&(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId)))fail(400,'Неверный идентификатор создания');
    const requestHash=digest(JSON.stringify([b.kind,title,[...users].sort(),b.avatar||'',b.description||'',b.visibility==='public'?'public':'private',b.visibility==='public'?String(b.slug||'').toLowerCase():null]));
    if(requestId){const prior=one('SELECT * FROM community_creations WHERE user_id=? AND request_id=?',user.id,requestId);if(prior){if(prior.request_hash!==requestHash)fail(409,'Запрос создания уже использован для других данных');return json(res,chatInfo(member(prior.chat_id,user.id),user.id));}}
    const meta=validateChatProfile(b);const cid = id(); db.exec('BEGIN');
    try { run('INSERT INTO chats VALUES(?,?,?,?,?)', cid, b.kind, title, user.id, now()); for (const uid of users) run('INSERT INTO members(chat_id,user_id) VALUES(?,?)', cid, uid);run('INSERT INTO chat_profiles VALUES(?,?,?,?,?)',cid,meta.avatar,meta.description,meta.visibility,meta.slug);if(requestId)run('INSERT INTO community_creations VALUES(?,?,?,?)',user.id,requestId,requestHash,cid); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    changed(cid); return json(res, chatInfo(member(cid, user.id), user.id), 201);
  }
  if(p==='/api/channels'&&method==='GET'){const query=(url.searchParams.get('q')||'').replace(/^@/,'').toLowerCase().slice(0,40);return json(res,query.length<2?[]:q("SELECT c.id,c.title,c.kind,c.owner,p.avatar,p.description,p.slug FROM chats c JOIN chat_profiles p ON p.chat_id=c.id WHERE c.kind='channel' AND p.visibility='public' AND NOT EXISTS(SELECT 1 FROM group_settings gs WHERE gs.chat_id=c.id AND gs.deleted_at>0) AND (instr(p.slug,?)>0 OR instr(lower(c.title),?)>0) LIMIT 30",query,query).map(c=>({...c,verification:support.verification(c.id)})));}
  if(p==='/api/channels/join'&&method==='POST'){const c=one("SELECT c.id FROM chats c JOIN chat_profiles p ON p.chat_id=c.id WHERE c.kind='channel' AND p.visibility='public' AND p.slug=?",b.slug);if(!c)fail(404,'Публичный канал не найден');channels.join(c.id,user.id);changed(c.id);return json(res,chatInfo(member(c.id,user.id),user.id));}
  const chatMatch = p.match(/^\/api\/chats\/([\w-]+)(?:\/(messages|read|members|search))?$/);
  if (chatMatch) {
    const cid = chatMatch[1], action = chatMatch[2]; const c = member(cid, user.id);
    if (!action && method === 'GET') return json(res, chatInfo(c, user.id));
    if (!action && method === 'PATCH') { if(c.kind==='system'&&(b.archived||b.pinned===false||b.title!==undefined))fail(403,'Чат TAMOS всегда закреплён');for (const key of ['muted', 'archived', 'pinned']) if (b[key] !== undefined) run(`UPDATE members SET ${key}=? WHERE chat_id=? AND user_id=?`, b[key] ? 1 : 0, cid, user.id); if (b.title !== undefined) { if (c.owner !== user.id || !['group', 'channel'].includes(c.kind)) fail(403, 'Название меняет владелец'); const title = textValue(b.title, 100); if (!title) fail(400, 'Введите название'); run('UPDATE chats SET title=? WHERE id=?', title, cid); } changed(cid); return json(res, { ok: true }); }
    if(action==='members'&&c.kind==='channel'&&method==='POST'){channels.requireRight(cid,user.id,'invite_users');channels.join(cid,b.id,{inviter:user.id});return json(res,{ok:true});}
    if(action==='members'&&c.kind==='channel'&&method==='DELETE'){channels.remove(cid,user.id,url.searchParams.get('id')||user.id);return json(res,{ok:true});}
    if(action==='members'&&c.kind==='group'&&method==='POST'){groups.requireRight(cid,user.id,'invite_users');groups.join(cid,b.id,{inviter:user.id});return json(res,{ok:true});}
    if(action==='members'&&c.kind==='group'&&method==='DELETE'){groups.remove(cid,user.id,url.searchParams.get('id')||user.id);return json(res,{ok:true});}
    if (action === 'members' && method === 'POST') { if (c.owner !== user.id || !['group', 'channel'].includes(c.kind)) fail(403, 'Добавить участника может владелец'); if (!one("SELECT 1 FROM users WHERE id=? AND account_type!='system'", b.id)) fail(400, 'Пользователь не найден');if(!privacyAllowed(b.id,user.id,'invites'))fail(403,'Пользователь ограничил приглашения'); run('INSERT OR IGNORE INTO members(chat_id,user_id) VALUES(?,?)', cid, b.id); changed(cid); return json(res, { ok: true }); }
    if (action === 'members' && method === 'DELETE') { const uid = url.searchParams.get('id') || user.id; if (c.owner !== user.id && uid !== user.id) fail(403, 'Нет прав'); if (!['group', 'channel'].includes(c.kind) || uid === c.owner) fail(400, 'Владелец не может покинуть чат'); run('DELETE FROM members WHERE chat_id=? AND user_id=?', cid, uid); notifyUser(uid, { type: 'changed', chat: cid }); changed(cid); return json(res, { ok: true }); }
    if (['messages', 'search'].includes(action) && method === 'GET') {
      const cursor=Number(url.searchParams.get('cursor')||Number.MAX_SAFE_INTEGER),limit=Math.max(1,Math.min(200,Number(url.searchParams.get('limit'))||100));
      if(!Number.isSafeInteger(cursor)||cursor<1)fail(400,'Неверный курсор истории');
      const search=(url.searchParams.get('q')||'').slice(0,200);const scope=' AND seq>'+groups.floor(cid,user.id)+' AND ('+groups.topicSQL(cid,url.searchParams.get('topic'),'messages')+')';
      const scheduled=url.searchParams.get('scheduled')==='1';
      if(url.searchParams.has('after')){
        const after=Number(url.searchParams.get('after'));if(!Number.isSafeInteger(after)||after<0||scheduled||search)fail(400,'Неверный курсор следующих сообщений');
        const rows=q('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq>?'+scope+' ORDER BY seq LIMIT ?',cid,after,limit+1),page=rows.slice(0,limit);
        return json(res,{messages:presentMessages(page,user.id),receipts:q('SELECT user_id,last_read,delivered_seq,read_seq FROM members WHERE chat_id=?',cid),hasNewer:rows.length>limit});
      }
      const firstUnread=url.searchParams.get('unread')==='1'&&!scheduled&&!search?one('SELECT seq FROM messages WHERE chat_id=? AND sender!=? AND deleted=0 AND scheduled=0 AND seq>?'+scope+' ORDER BY seq LIMIT 1',cid,user.id,c.read_seq||0):null;
      if(firstUnread){
        const before=q('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq<?'+scope+' ORDER BY seq DESC LIMIT 5',cid,firstUnread.seq).reverse();
        const after=q('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq>=?'+scope+' ORDER BY seq LIMIT 96',cid,firstUnread.seq);
        const page=[...before,...after.slice(0,95)];
        return json(res,{
          messages:presentMessages(page,user.id),
          receipts:q('SELECT user_id,last_read,delivered_seq,read_seq FROM members WHERE chat_id=?',cid),
          hasMore:!!one('SELECT 1 FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq<?'+scope,cid,page[0].seq),
          hasNewer:after.length>95,
          firstUnreadSeq:firstUnread.seq
        });
      }
      const rows=scheduled?q('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled>0 AND sender=? AND seq<?'+scope+' ORDER BY seq DESC LIMIT ?',cid,user.id,cursor,limit+1):q('SELECT * FROM messages WHERE chat_id=? AND deleted=0 AND scheduled=0 AND seq<? AND instr(lower(text),lower(?))>0'+scope+' ORDER BY seq DESC LIMIT ?',cid,cursor,search,limit+1);
      const page=rows.slice(0,limit).reverse();
      const receipts=q('SELECT user_id,last_read,delivered_seq,read_seq FROM members WHERE chat_id=?',cid);
      return json(res,{messages:presentMessages(page,user.id),receipts,hasMore:rows.length>limit,nextCursor:rows.length>limit?page[0].seq:null});
    }
    if (action === 'messages' && method === 'POST') {
      canPost(cid,user.id);
      const clientId=b.client_id===undefined?id():b.client_id;
      if(typeof clientId!=='string'||! /^[a-zA-Z0-9_-]{16,80}$/.test(clientId))fail(400,'Неверный идентификатор отправки');
      const hash=requestHash(cid,b);
      const existing=one('SELECT * FROM messages WHERE sender=? AND client_id=?',user.id,clientId);
      if(existing){if(existing.chat_id!==cid||existing.request_hash!==hash)fail(409,'Этот идентификатор уже использован для другого сообщения');return json(res,{...presentMessage(existing,user.id),duplicate:true});}
      limited('send:'+user.id,90);
      if(b.forward&&(b.attachment||b.poll||b.stickerId))fail(400,'Пересылка не совмещается с другим вложением');
      let text = textValue(b.text || '', 16000); let attachment = null; let poll = null; let forwarded = null;
      if(b.stickerId)attachment=stickers.attachment(b.stickerId,user);
      else if (b.attachment) { const owned = one('SELECT * FROM uploads WHERE id=? AND owner=?', b.attachment, user.id); if (!owned) fail(400, 'Файл не найден');const a=await media.inspect(owned.id);  attachment = { id: a.id, name: a.name, mime: a.mime, size: a.size, sha256:a.sha256, voice:b.voice===true&&a.mime.startsWith('audio/'),sticker:b.sticker===true&&a.mime.startsWith('image/'),presentation:b.presentation==='document'?'document':'media', duration:Number.isFinite(b.duration)&&b.duration>0&&b.duration<86400?b.duration:null, kind:b.presentation==='document'?'document':b.sticker===true&&a.mime.startsWith('image/')?'sticker':b.voice===true&&a.mime.startsWith('audio/')?'voice':a.kind,width:a.width,height:a.height,codec:a.codec,album:typeof b.album==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(b.album)?b.album:null }; }
      if(b.forward){
        if(b.forward_hide_author!==undefined&&typeof b.forward_hide_author!=='boolean'||b.forward_hide_caption!==undefined&&typeof b.forward_hide_caption!=='boolean')fail(400,'Неверные настройки пересылки');
        const source=getMessage(b.forward,user.id);if(source.scheduled)fail(400,'Сначала отправьте сообщение');text=source.text;attachment=source.attachment?JSON.parse(source.attachment):null;
        let embeddedAuthor=null;for(let depth=0;depth<8;depth++){const wrapper=sharing.readForward(text);if(!wrapper)break;embeddedAuthor=embeddedAuthor||wrapper.author;text=wrapper.text;}
        if(sharing.readForward(text))fail(400,'Слишком много вложенных пересылок');
        const sourceCaption=attachment?sharing.readCaption(text):null;
        // Embedded attribution is a display label, never an account, certificate or permission.
        const author=source.forwarded||(privacyAllowed(source.sender,user.id,'forwarding')?(embeddedAuthor||sourceCaption?.author||one('SELECT name FROM users WHERE id=?',source.sender).name):'Скрытый автор');forwarded=b.forward_hide_author?null:author;
        if(source.poll){poll={...JSON.parse(source.poll),vote_message:JSON.parse(source.poll).vote_message||source.id};}
        if(attachment){const envelope=sharing.readCaption(text);if(envelope)text=sharing.caption(envelope.text,{cover:envelope.poster});if(b.album===null)attachment.album=null;else if(typeof b.album==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(b.album))attachment.album=b.album;if(b.forward_hide_caption)text=envelope?sharing.caption('',{cover:envelope.poster}):'';if(b.forward_text!==undefined&&!b.forward_hide_caption)text=sharing.caption(textValue(b.forward_text,16000),{cover:envelope?.poster});}
      }
      if (b.poll) { if (!Array.isArray(b.poll.options) || b.poll.options.length < 2 || b.poll.options.length > 10) fail(400, 'Опрос: от 2 до 10 вариантов'); const question = textValue(b.poll.question, 200); const options = b.poll.options.map(o => textValue(o, 100)); if (!question || options.some(o => !o) || new Set(options).size !== options.length) fail(400, 'Заполните вопрос и разные варианты'); if(b.poll.multiple!==undefined&&typeof b.poll.multiple!=='boolean'||b.poll.anonymous!==undefined&&typeof b.poll.anonymous!=='boolean')fail(400,'Неверный режим опроса');poll = { question, options, multiple:!!b.poll.multiple, anonymous:!!b.poll.anonymous }; text = question; }
      if (!text && !attachment && !poll) fail(400, 'Пустое сообщение');
      if (b.reply) { const reply = getMessage(b.reply, user.id); if (reply.chat_id !== cid || reply.scheduled) fail(400, 'Неверный ответ'); }
      const schedule = b.scheduled===undefined?0:Number(b.scheduled);if(!Number.isSafeInteger(schedule)||schedule<0)fail(400,'Неверное время отправки'); if (schedule && (!Number.isSafeInteger(schedule) || schedule < now() + 1000 || schedule > now() + 365 * 86400000)) fail(400, 'Выберите время в будущем, не позднее года');
      const topicId=groups.checkMessage(cid,user.id,{text,attachment,poll,topicId:b.topic_id});const mid=id();db.exec('BEGIN IMMEDIATE');try{const seq=one('SELECT COALESCE(max(seq),0)+1 seq FROM messages').seq;run('INSERT INTO messages(id,chat_id,sender,text,attachment,reply_to,forwarded,poll,created,scheduled,client_id,request_hash,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',mid,cid,user.id,text,attachment?JSON.stringify(attachment):null,b.reply||null,forwarded,poll?JSON.stringify(poll):null,now(),schedule,clientId,hash,seq);groups.tag(mid,topicId);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      channels.published(mid,user.id,schedule?'schedule':'post');if (!schedule) notifyChat(cid, { type: 'message', chat: cid, message: presentMessage(one('SELECT * FROM messages WHERE id=?', mid)) });
      return json(res, presentMessage(one('SELECT * FROM messages WHERE id=?', mid),user.id), 201);
    }
  }
  const msgMatch = p.match(/^\/api\/messages\/([\w-]+)(?:\/(reaction|vote|pin))?$/);
  if (msgMatch) {
    const m = getMessage(msgMatch[1], user.id), action = msgMatch[2]; const c = member(m.chat_id, user.id);if(c.kind==='system'&&method!=='GET')fail(403,'История системного чата изменяется только системными командами');
    if (user.agent_key && method === 'PUT' && ['reaction', 'vote'].includes(action)) {
      if (typeof b.active !== 'boolean') fail(400, 'Укажите состояние active');
      let result;
      if (action === 'reaction') {
        if (!require('./public/group-model.js').reactions.includes(b.emoji)) fail(400, 'Неизвестная реакция');
        result = agentAPI.writeAction(user, b.client_id, [action, m.id, b.emoji, b.active], () => {
          const args = [m.id, user.id, b.emoji];
          const present = !!one('SELECT 1 FROM reactions WHERE message_id=? AND user_id=? AND emoji=?', ...args);
          if (present === b.active) return false;
          if (c.kind === 'channel') channels.base.canReact(c.id, user.id, b.emoji, present);
          if (c.kind === 'group') groups.canReact(c.id, user.id, b.emoji, present);
          if (b.active) run('INSERT INTO reactions VALUES(?,?,?)', ...args);
          else run('DELETE FROM reactions WHERE message_id=? AND user_id=? AND emoji=?', ...args);
          return true;
        });
        if (result.changed && !m.scheduled) changed(m.chat_id);
      } else {
        const poll = m.poll && JSON.parse(m.poll);
        if (!poll || !Number.isInteger(b.option) || !poll.options[b.option]) fail(400, 'Нет такого варианта');
        const voteId = poll.vote_message || m.id;
        result = agentAPI.writeAction(user, b.client_id, [action, m.id, b.option, b.active], () => {
          const args = [voteId, user.id, b.option];
          const present = !!one('SELECT 1 FROM votes WHERE message_id=? AND user_id=? AND option_idx=?', ...args);
          if (present === b.active) return false;
          if (b.active) {
            if (!poll.multiple) run('DELETE FROM votes WHERE message_id=? AND user_id=?', voteId, user.id);
            run('INSERT INTO votes VALUES(?,?,?)', ...args);
          } else run('DELETE FROM votes WHERE message_id=? AND user_id=? AND option_idx=?', ...args);
          return true;
        });
        if (result.changed) {
          for (const destination of q("SELECT DISTINCT chat_id FROM messages WHERE deleted=0 AND (id=? OR json_extract(poll,'$.vote_message')=?)", voteId, voteId)) {
            changed(destination.chat_id);
          }
        }
      }
      return json(res, { ok: true, duplicate: result.duplicate, changed: result.changed });
    }
    if (!action && method === 'PATCH') { if(c.kind==='channel')channels.requireRight(c.id,user.id,'edit_messages');else{if(m.sender!==user.id)fail(403,'Можно редактировать только свои сообщения');canPost(m.chat_id,user.id);} const text = textValue(b.text, 16000);groups.checkMessage(m.chat_id,user.id,{text,attachment:m.attachment?JSON.parse(m.attachment):null,topicId:groups.metadata(m.id)?.topicId}); if (!text && !m.attachment) fail(400, 'Пустое сообщение'); if (m.poll) fail(400, 'Опрос нельзя редактировать'); run('UPDATE messages SET text=?,edited=? WHERE id=?', text, now(), m.id); }
    else if (!action && method === 'DELETE') { if(c.kind==='channel')channels.requireRight(c.id,user.id,'delete_messages');if (c.kind!=='channel'&&m.sender !== user.id && c.owner !== user.id && !groups.rights(c.id,user.id).delete_messages) fail(403, 'Нет прав на удаление'); run('UPDATE messages SET deleted=1,text=?,attachment=NULL,poll=NULL WHERE id=?', '', m.id); }
    else if (action === 'reaction' && method === 'POST') { if(c.kind==='channel')channels.base.canReact(c.id,user.id,b.emoji,!!one('SELECT 1 FROM reactions WHERE message_id=? AND user_id=? AND emoji=?',m.id,user.id,b.emoji));if(c.kind==='group')groups.canReact(c.id,user.id,b.emoji,!!one('SELECT 1 FROM reactions WHERE message_id=? AND user_id=? AND emoji=?',m.id,user.id,b.emoji));if (!require('./public/group-model.js').reactions.includes(b.emoji)) fail(400, 'Неизвестная реакция'); if (one('SELECT 1 FROM reactions WHERE message_id=? AND user_id=? AND emoji=?', m.id, user.id, b.emoji)) run('DELETE FROM reactions WHERE message_id=? AND user_id=? AND emoji=?', m.id, user.id, b.emoji); else run('INSERT INTO reactions VALUES(?,?,?)', m.id, user.id, b.emoji); }
    else if (action === 'vote' && method === 'POST') { if (!m.poll || !Number.isInteger(b.option) || !JSON.parse(m.poll).options[b.option]) fail(400, 'Нет такого варианта'); const voteId=JSON.parse(m.poll).vote_message||m.id;db.exec('BEGIN');try{if(!JSON.parse(m.poll).multiple)run('DELETE FROM votes WHERE message_id=? AND user_id=?',voteId,user.id);if(JSON.parse(m.poll).multiple&&one('SELECT 1 FROM votes WHERE message_id=? AND user_id=? AND option_idx=?',voteId,user.id,b.option))run('DELETE FROM votes WHERE message_id=? AND user_id=? AND option_idx=?',voteId,user.id,b.option);else run('INSERT INTO votes VALUES(?,?,?)',voteId,user.id,b.option);db.exec('COMMIT');for(const c of q("SELECT DISTINCT chat_id FROM messages WHERE deleted=0 AND (id=? OR json_extract(poll,'$.vote_message')=?)",voteId,voteId))changed(c.chat_id);}catch(e){db.exec('ROLLBACK');throw e;} }
    else if (action === 'pin' && method === 'POST') { if(c.kind==='group')groups.requireRight(c.id,user.id,'pin_messages');else if(c.kind==='channel')channels.requireRight(c.id,user.id,'edit_messages'); run('UPDATE messages SET pinned=? WHERE id=?', m.pinned ? 0 : 1, m.id); }
    else fail(405, 'Действие не поддерживается');
    if(c.kind==='channel'&&['PATCH','DELETE'].includes(method))channels.published(m.id,user.id,method==='PATCH'?'post-edit':'post-delete');if (!m.scheduled) changed(m.chat_id); return json(res, { ok: true });
  }
  if (p === '/api/upload' && method === 'POST') {
    limited('upload:' + user.id, 20);
    const uid = id(); let name; try { name = decodeURIComponent(req.headers['x-file-name'] || 'file'); } catch { fail(400, 'Некорректное имя файла'); }
    name = name.replace(/[\x00-\x1f\\/]/g, '_').slice(0, 200);
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'audio/webm', 'audio/wav', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'video/webm', 'video/mp4'];
    const rawMime = String(req.headers['content-type'] || '').split(';')[0]; const mime = allowed.includes(rawMime) ? rawMime : 'application/octet-stream';
    const filePath=path.join(DATA,'uploads',uid),hash=crypto.createHash('sha256');
    const file=await fs.promises.open(filePath,'wx');
    let size,sha256;
    try {
      try {
        size=await writeChunks(req,file,{limit:MAX_UPLOAD,hash,tooLarge:()=>fail(413,'Слишком большой запрос')});
        if(!size)fail(400,'Пустой файл');
      }finally{await file.close();}
      sha256=hash.digest('hex');
      if(user.agent_key)agentAPI.active(user);
      db.exec('BEGIN');
      try {
        run('INSERT INTO uploads(id,owner,name,mime,size,sha256) VALUES(?,?,?,?,?,?)',uid,user.id,name,mime,size,sha256);
        if(user.agent_key)agentAPI.rememberUpload(user,uid);
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
    } catch (e) {
      await fs.promises.rm(filePath,{force:true});
      throw e;
    }
    const actual=await media.inspect(uid);return json(res,{id:uid,name,mime:actual.mime,size,sha256,kind:actual.kind,width:actual.width,height:actual.height,duration:actual.duration},201);
  }
  fail(404, 'Не найдено');
}
const assets = {'/startup-assets.js':['startup-assets.js','text/javascript'],'/discovery-ui.js':['discovery-ui.js','text/javascript'],'/network-router.js':['network-router.js','text/javascript'],'/network-ui.js':['network-ui.js','text/javascript'],'/music-licenses.json':['music-licenses.json','application/json'],'/music.js':['music.js','text/javascript'],'/music.css':['music.css','text/css'],'/music-worker.js':['music-worker.js','text/javascript'],'/navigation-motion.js':['navigation-motion.js','text/javascript'],'/navigation-transitions.js':['navigation-transitions.js','text/javascript'],'/navigation-motion.css':['navigation-motion.css','text/css'],'/mobile-screens.js':['mobile-screens.js','text/javascript'],'/share-edit.css':['share-edit.css','text/css'], '/mobile-screens.css':['mobile-screens.css','text/css'],'/security-ui.js':['security-ui.js','text/javascript'],'/release-key.js':['release-key.js','text/javascript'],'/updates.js':['updates.js','text/javascript'],'/draft-sync.js':['draft-sync.js','text/javascript'],'/call-diagnostics.js':['call-diagnostics.js','text/javascript'],'/conversation-polish.js':['conversation-polish.js','text/javascript'],'/polish.css':['polish.css','text/css'],'/media-viewer.js':['media-viewer.js','text/javascript'],'/sticker-validation.js':['sticker-validation.js','text/javascript'],'/sticker-packs.js':['sticker-packs.js','text/javascript'],'/sticker-rules.json':['sticker-rules.json','application/json'],'/attachment-gallery.js':['attachment-gallery.js','text/javascript'],'/orbita-media.css':['orbita-media.css','text/css'], '/playback.js':['playback.js','text/javascript'], '/call-ui.js':['call-ui.js','text/javascript'], '/refinements.css':['refinements.css','text/css'], '/message-actions.js':['message-actions.js','text/javascript'], '/media-cache.js':['media-cache.js','text/javascript'], '/account-access.js':['account-access.js','text/javascript'], '/orbita.css':['orbita.css','text/css'],'/orbita.js':['orbita.js','text/javascript'],'/build-info.js':['build-info.js','text/javascript'], '/call-push.js':['call-push.js','text/javascript'], '/transfers.js':['transfers.js','text/javascript'], '/modern.css':['modern.css','text/css'],'/modern.js':['modern.js','text/javascript'], '/user-profile.js':['user-profile.js','text/javascript'], '/call-quality.js':['call-quality.js','text/javascript'], '/media-edit-model.js':['media-edit-model.js','text/javascript'], '/media-editor.js':['media-editor.js','text/javascript'], '/sharing-model.js':['sharing-model.js','text/javascript'], '/sharing.js':['sharing.js','text/javascript'], '/forwarding.js':['forwarding.js','text/javascript'], '/vendor/leaflet/leaflet.js':['vendor/leaflet/leaflet.js','text/javascript'], '/vendor/leaflet/leaflet.css':['vendor/leaflet/leaflet.css','text/css'], '/vendor/leaflet/images/marker-icon.png':['vendor/leaflet/images/marker-icon.png','image/png'], '/vendor/leaflet/images/marker-icon-2x.png':['vendor/leaflet/images/marker-icon-2x.png','image/png'], '/vendor/leaflet/images/marker-shadow.png':['vendor/leaflet/images/marker-shadow.png','image/png'], '/media-compose.js':['media-compose.js','text/javascript'], '/media-flow.js':['media-flow.js','text/javascript'], '/background-ui.js':['background-ui.js','text/javascript'], '/upgrades.css':['upgrades.css','text/css'], '/locales.js':['locales.js','text/javascript'], '/locales-data.js':['locales-data.js','text/javascript'], '/locales-engine.js':['locales-engine.js','text/javascript'], '/locales.css':['locales.css','text/css'], '/ux-ui.js':['ux-ui.js','text/javascript'], '/composer-ui.js':['composer-ui.js','text/javascript'], '/conversation.css':['conversation.css','text/css'], '/emoji-groups.json':['data/emoji-groups.json','application/json'], '/fonts/NotoColorEmoji.ttf':['fonts/NotoColorEmoji.ttf','font/ttf'], '/android-bridge.js':['android-bridge.js','text/javascript'], '/media-pack.js':['media-pack.js','text/javascript'], '/media-pack.css':['media-pack.css','text/css'], '/emoji-data.json':['data/emoji.json','application/json'], '/classic.css':['classic.css','text/css'], '/ui-components.js':['ui-components.js','text/javascript'], '/navigation.js':['navigation.js','text/javascript'], '/settings-panel.js':['settings-panel.js','text/javascript'], '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/storage.js':['storage.js','text/javascript'], '/reliable.js':['reliable.js','text/javascript'], '/style.css': ['style.css', 'text/css'], '/logo.svg': ['logo.svg', 'image/svg+xml'] };
for(const name of ['network-features.js','local-network.js','account-network.js','network-files.js','communities.js','community-calls.js','devices-ui.js'])assets['/'+name]=[name,'text/javascript'];
assets['/community-calls.css']=['community-calls.css','text/css'];
assets['/channel-model.js','/channels-ui.js','/channels-ui.css','/channel-live.js','/local-translation.js','/group-model.js']=['group-model.js','text/javascript'];assets['/groups-ui.js']=['groups-ui.js','text/javascript'];assets['/groups-ui.css']=['groups-ui.css','text/css'];assets['/components.css']=['components.css','text/css'];
assets['/community-create.js']=['community-create.js','text/javascript'];assets['/community-create.css']=['community-create.css','text/css'];
for(const file of ['channel-posts.js','channel-model.js', 'channels-ui.js', 'channels-ui.css', 'channel-live.js', 'local-translation.js'])assets['/'+file]=[file,file.endsWith('.css')?'text/css':'text/javascript'];
for(const file of ['support-ui.js','admin-ui.js','support-key.js','ip-transport.js'])assets['/'+file]=[file,'text/javascript'];
assets['/support-ui.css']=['support-ui.css','text/css'];
assets['/agent-ui.js']=['agent-ui.js','text/javascript'];assets['/agent-ui.css']=['agent-ui.css','text/css'];
assets['/tamos-interface.css']=['tamos-interface.css','text/css'];
assets['/tamos-vpn.js']=['tamos-vpn.js','text/javascript'];
assets['/workspace-ui.js']=['workspace-ui.js','text/javascript'];assets['/workspace.css']=['workspace.css','text/css'];
for (const {code} of require('./public/i18n/languages.json')) {
  const file = 'locale-bundle-' + code + '.js';
  assets['/' + file] = [file, 'text/javascript'];
}
const compressedAssets=new Map();
async function serveAsset(req,res,[file,mime]){
  const filename=path.join(__dirname,'public',file);
  const info=await fs.promises.stat(filename).catch(error=>{
    if(error.code==='ENOENT')fail(404,'Не найдено');
    throw error;
  });
  const tag='W/"'+info.size.toString(16)+'-'+Math.trunc(info.mtimeMs).toString(16)+'"';
  const compressible=mime.startsWith('text/')||['application/json','image/svg+xml'].includes(mime);
  const headers={'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-cache',ETag:tag};
  if(compressible)headers.Vary=[res.getHeader('Vary'),'Accept-Encoding'].filter(Boolean).join(', ');
  if(String(req.headers['if-none-match']||'').split(',').some(value=>['*',tag].includes(value.trim()))){
    res.writeHead(304,headers);res.end();return;
  }
  const acceptsGzip=String(req.headers['accept-encoding']||'').split(',').some(part=>{
    const [encoding,...params]=part.trim().toLowerCase().split(';');
    return encoding.trim()==='gzip'&&!params.some(value=>/^\s*q=0(?:\.0*)?\s*$/.test(value));
  });
  if(compressible&&acceptsGzip){
    let entry=compressedAssets.get(file);
    if(entry?.tag!==tag){
      entry={tag,bytes:fs.promises.readFile(filename).then(bytes=>gzip(bytes,{level:4}))};
      compressedAssets.set(file,entry);
      entry.bytes.catch(()=>{if(compressedAssets.get(file)===entry)compressedAssets.delete(file);});
    }
    const bytes=await entry.bytes;
    res.writeHead(200,{...headers,'Content-Encoding':'gzip','Content-Length':bytes.length});
    res.end(req.method==='HEAD'?undefined:bytes);return;
  }
  res.writeHead(200,{...headers,'Content-Length':info.size});
  if(req.method==='HEAD'){res.end();return;}
  const stream=fs.createReadStream(filename);
  stream.on('error',()=>res.destroy());
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://tile.openstreetmap.org; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  try { internet.checkOrigin(req);internet.cors(req,res);if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}const url = new URL(req.url, 'http://localhost'); if (url.pathname.startsWith('/api/')) await api(req, res, url); else if (process.env.SFERA_APP_ONLY==='1') fail(404,'TAMOS доступен только в приложении'); else if (Object.hasOwn(assets,url.pathname) && ['GET','HEAD'].includes(req.method)) await serveAsset(req,res,assets[url.pathname]); else fail(404, 'Не найдено'); }
  catch (e) { if (!res.headersSent && !res.destroyed) json(res, { error: e.status ? e.message : 'Внутренняя ошибка сервера' }, e.status || 500); if (!e.status) console.error(JSON.stringify({level:'error',event:'request_failed',name:e.name,code:e.code||'INTERNAL',time:new Date().toISOString()})); }
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536 });
wss.on('connection', (ws, req) => {
  try{internet.checkOrigin(req);}catch{ws.close(1008,'Origin rejected');return;}
  let uid = null; const authTimer = setTimeout(() => ws.close(4001, 'Authentication required'), 5000);
  ws.on('message', data => {
    try { const b = JSON.parse(data.toString());
      if (!uid) { if (b.type !== 'auth') return ws.close(4001); const u = getSession(b.token); if (!u) return ws.close(4001); uid = u.id; ws.sessionHash = u.session_hash; clearTimeout(authTimer); if (!online.has(uid)) online.set(uid, new Set()); online.get(uid).add(ws); ws.send(JSON.stringify({ type: 'ready' })); for (const c of q('SELECT chat_id FROM members WHERE user_id=?', uid)) notifyChat(c.chat_id, { type: 'presence', user: uid, online: true }); return; }
      if (!one('SELECT 1 FROM sessions WHERE hash=? AND expires>?', ws.sessionHash, now())) return ws.close(4001);
      limited('ws:' + uid, 600);
      if (b.type === 'typing') { if(!preferences.get(uid).typing)return; canPost(b.chat, uid); notifyChat(b.chat, { type: 'typing', chat: b.chat, user: uid, name: one('SELECT name FROM users WHERE id=?', uid).name }); }
      if (b.type === 'signal' && calls.signal(b,{id:uid,session_hash:ws.sessionHash}))return;
      if (b.type === 'signal') { const c = canPost(b.chat, uid); if (c.kind !== 'direct') fail(400, 'Звонки доступны в личных чатах'); if (b.to === uid) fail(400, 'Неверный адресат'); member(b.chat, b.to); if(b.action==='offer'){const rule=preferences.get(b.to).calls;if(rule==='nobody'||(rule==='contacts'&&!one('SELECT 1 FROM contacts WHERE user_id=? AND contact_id=?',b.to,uid)))fail(403,'Собеседник ограничил входящие звонки');} if (!['offer', 'answer', 'ice', 'hangup', 'busy', 'restart', 'restart-answer', 'presentation'].includes(b.action)) fail(400, 'Неизвестный сигнал'); if (!online.get(b.to)?.size) { ws.send(JSON.stringify({ type: 'signal', chat: b.chat, from: b.to, action: 'offline' })); return; } notifyUser(b.to, { type: 'signal', chat: b.chat, from: uid, action: b.action, payload: b.payload, video: !!b.video, name: one('SELECT name FROM users WHERE id=?', uid).name }); }
    } catch (e) { ws.send(JSON.stringify({ type: 'error', error: e.status ? e.message : 'Некорректный запрос' })); }
  });
  ws.on('error', () => {});
  ws.on('close', () => { clearTimeout(authTimer); if (!uid) return; online.get(uid)?.delete(ws); if (!online.get(uid)?.size) { online.delete(uid); for (const c of q('SELECT chat_id FROM members WHERE user_id=?', uid)) notifyChat(c.chat_id, { type: 'presence', user: uid, online: false }); } });
});
const timer = setInterval(() => {
  for (const m of q('SELECT * FROM messages WHERE scheduled>0 AND scheduled<=? AND deleted=0', now())) { try { canPost(m.chat_id, m.sender);groups.checkMessage(m.chat_id,m.sender,{text:m.text,attachment:m.attachment?JSON.parse(m.attachment):null,poll:m.poll?JSON.parse(m.poll):null,topicId:groups.metadata(m.id)?.topicId}); run('UPDATE messages SET scheduled=0,created=?,seq=(SELECT COALESCE(max(seq),0)+1 FROM messages) WHERE id=?', now(), m.id); notifyChat(m.chat_id, { type: 'message', chat: m.chat_id, message: presentMessage(one('SELECT * FROM messages WHERE id=?', m.id)) }); } catch { run('UPDATE messages SET deleted=1 WHERE id=?', m.id); } }
  if(now()%3600000<1000)agentAPI.prune();
  for(const s of q('SELECT hash FROM sessions WHERE expires<=?',now()))reliability.revoke(s.hash);
  for (const [key, v] of rate) if (v.until < now()) rate.delete(key);
}, 1000);
const port = Number(process.env.PORT || 4310); const host = process.env.HOST || '127.0.0.1';
server.listen(port,host,()=>{fs.writeFileSync(path.join(DATA,'server.pid.json'),JSON.stringify({pid:process.pid,executable:process.execPath,script:__filename,port:server.address().port}));console.log(`SFERA_READY http://${host}:${server.address().port}`);console.log(JSON.stringify({level:'info',event:'server_ready',version:VERSION,port:server.address().port,time:new Date().toISOString()}));});
function shutdown() { agentAPI.close();clearInterval(timer); for (const clients of online.values()) for (const ws of clients) ws.close(); wss.close(); server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);

