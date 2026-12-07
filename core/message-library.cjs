// JavaScript, core/message-library.cjs, membership-scoped search/materials with the existing hidden-history boundary.
'use strict';
function attach({db,q,one,run,json,fail,limited,member,chatInfo,presentMessages,historySQL}){
 const fold=value=>String(value||'').normalize('NFKC').toLowerCase();
 db.function('library_fold',{deterministic:true},fold);
 function indexMessage(messageId){
  const previous=one('SELECT id FROM library_documents WHERE message_id=?',messageId);
  if(previous)run('DELETE FROM library_search WHERE rowid=?',previous.id);
  const current=one("SELECT text,json_extract(attachment,'$.name') filename FROM messages WHERE id=? AND deleted=0 AND scheduled=0",messageId);
  if(current){
   const id=previous?.id??run('INSERT INTO library_documents(message_id) VALUES(?)',messageId).lastInsertRowid;
   run('INSERT INTO library_search(rowid,body,filename) VALUES(?,?,?)',id,
    fold(current.text).replaceAll('\0',' '),fold(current.filename).replaceAll('\0',' '));
  }else if(previous)run('DELETE FROM library_documents WHERE id=?',previous.id);
  run('DELETE FROM library_search_pending WHERE message_id=?',messageId);
 }
 function indexBatch(){
  if(db.isTransaction)return;
  const state=one('SELECT after_id,complete FROM library_search_progress WHERE singleton=1');
  if(state.complete&&!one('SELECT 1 FROM library_search_pending LIMIT 1'))return;
  db.exec('BEGIN IMMEDIATE');
  try{
   if(!state.complete){
    const rows=q('SELECT id FROM messages WHERE id>? ORDER BY id LIMIT 128',state.after_id);
    for(const {id} of rows)indexMessage(id);
    run('UPDATE library_search_progress SET after_id=?,complete=? WHERE singleton=1',rows.at(-1)?.id||state.after_id,Number(rows.length<128));
   }
   for(const row of q('SELECT message_id FROM library_search_pending ORDER BY message_id LIMIT 128'))indexMessage(row.message_id);
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 const timer=setInterval(()=>{
  try{indexBatch();}catch(error){if(!String(error.message).includes('database is locked'))console.error('Library indexing:',error.code||error.name);}
 },250);
 timer.unref();
 function usableIndex(term){
  return Array.from(term).length>=3&&!term.includes('\0')&&
   !!one('SELECT 1 FROM library_search_progress WHERE singleton=1 AND complete=1');
 }
 const mime="COALESCE(json_extract(m.attachment,'$.mime'),'')",doc="COALESCE(json_extract(m.attachment,'$.presentation'),'')='document'",sticker="COALESCE(json_extract(m.attachment,'$.sticker'),0)=1",voice="COALESCE(json_extract(m.attachment,'$.voice'),0)=1";
 const kinds={all:'1',media:`NOT (${doc}) AND NOT (${sticker}) AND (${mime} LIKE 'image/%' OR ${mime} LIKE 'video/%')`,photo:`NOT (${doc}) AND NOT (${sticker}) AND ${mime} LIKE 'image/%'`,video:`NOT (${doc}) AND ${mime} LIKE 'video/%'`,audio:`NOT (${doc}) AND ${mime} LIKE 'audio/%' AND NOT (${voice})`,voice:`NOT (${doc}) AND ${voice}`,files:`m.attachment IS NOT NULL AND (${doc} OR (${mime} NOT LIKE 'image/%' AND ${mime} NOT LIKE 'video/%' AND ${mime} NOT LIKE 'audio/%'))`,links:"(instr(m.text,'https://')>0 OR instr(m.text,'http://')>0)"};
 function route(req,res,url,user){
  if(url.pathname!=='/api/library/messages')return false;if(req.method!=='GET')fail(405,'Метод не поддерживается');limited('library:'+user.id,120);
  const a=url.searchParams,kind=a.get('kind')||'all',term=(a.get('q')||'').trim().normalize('NFKC').toLowerCase(),chat=a.get('chat'),peer=a.get('peer'),sender=(a.get('sender')||'').trim().replace(/^@/,'');
  if(!Object.hasOwn(kinds,kind)||term.length>200||sender.length>80||chat&&chat.length>80||peer&&peer.length>80||(a.get('cursor')||'').length>240)fail(400,'Неверный фильтр поиска');if(chat)member(chat,user.id);
  const date=(name,fallback)=>{if(!a.has(name))return fallback;const n=Number(a.get(name));if(!Number.isSafeInteger(n)||n<0)fail(400,'Неверный фильтр даты');return n;},from=date('from',0),until=date('until',Number.MAX_SAFE_INTEGER);if(from>until)fail(400,'Начало периода позже окончания');
  let cursor={at:Number.MAX_SAFE_INTEGER,id:'\uffff'};if(a.has('cursor')){try{cursor=JSON.parse(Buffer.from(a.get('cursor'),'base64url'));}catch{fail(400,'Неверный курсор');}if(!cursor||!Number.isSafeInteger(cursor.at)||cursor.at<0||typeof cursor.id!=='string'||cursor.id.length>80)fail(400,'Неверный курсор');}
  const where=[historySQL('m','viewer.user_id'),'m.deleted=0','m.scheduled=0',`(${kinds[kind]})`,'m.created>=?','m.created<=?','(m.created<? OR (m.created=? AND m.id<?))'],args=[user.id,from,until,cursor.at,cursor.at,cursor.id];
  if(term){
   if(usableIndex(term)){
    where.push(`m.id IN (SELECT d.message_id FROM library_search JOIN library_documents d ON d.id=library_search.rowid
     WHERE library_search MATCH ? UNION ALL SELECT message_id FROM library_search_pending)`);
    args.push('"'+term.replaceAll('"','""')+'"');
   }
   where.push("(instr(library_fold(m.text),?)>0 OR instr(library_fold(COALESCE(json_extract(m.attachment,'$.name'),'')),?)>0)");args.push(term,term);
  }
  if(chat){where.push('m.chat_id=?');args.push(chat);}if(peer){where.push('EXISTS(SELECT 1 FROM members other WHERE other.chat_id=m.chat_id AND other.user_id=?)');args.push(peer);}
  if(sender){where.push('(m.sender=? OR EXISTS(SELECT 1 FROM users author WHERE author.id=m.sender AND author.public_username=? COLLATE NOCASE))');args.push(sender,sender);}
  const rows=q('SELECT m.* FROM messages m JOIN members viewer ON viewer.chat_id=m.chat_id AND viewer.user_id=? WHERE '+where.join(' AND ')+' ORDER BY m.created DESC,m.id DESC LIMIT 51',...args),page=rows.slice(0,50),chats=new Map();
  const items=presentMessages(page,user.id).map(m=>{if(!chats.has(m.chat_id)){const c=chatInfo(member(m.chat_id,user.id),user.id);chats.set(c.id,{id:c.id,title:c.title,kind:c.kind});}return {...m,chat:chats.get(m.chat_id)};});const last=page.at(-1);
  json(res,{items,next:rows.length>50?Buffer.from(JSON.stringify({at:last.created,id:last.id})).toString('base64url'):null});return true;
 }
 return {route};
}
module.exports={attach};
