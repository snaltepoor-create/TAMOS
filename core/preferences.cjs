'use strict';
const {randomUUID}=require('node:crypto');
const defaults={securityPush:true,notifications:true,preview:true,typing:true,calls:'all',notifyDirect:true,notifyGroup:true,notifyChannel:true,badge:true,photo:'all',presence:'all',forwarding:'all',invites:'all'};
function attachPreferences({db,q,one,run,json,fail,member,changed,notifyUser}) {
  const accountUpdated=uid=>notifyUser?.(uid,{type:"account-updated"});
  function get(uid){return {...defaults,...JSON.parse(one('SELECT data FROM account_preferences WHERE user_id=?',uid)?.data||'{}')};}
  function folders(uid){return q('SELECT * FROM chat_folders WHERE user_id=? ORDER BY position,id',uid).map(r=>({id:r.id,revision:r.revision,...JSON.parse(r.data)}));}
  function validateFolder(b,uid){
    if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>24)fail(400,'Название папки: от 1 до 24 символов');
    if(!Array.isArray(b.types)||b.types.some(x=>!['direct','group','channel','saved'].includes(x)))fail(400,'Неверные категории чатов');
    for(const key of ['include','exclude']){if(!Array.isArray(b[key])||b[key].length>200||b[key].some(x=>typeof x!=='string'))fail(400,'Неверный список чатов');for(const cid of b[key])member(cid,uid);}
    for(const key of ['excludeMuted','unreadOnly'])if(typeof b[key]!=='boolean')fail(400,'Неверное правило папки');
    if(b.icon!==undefined&&!['folder','chat','users','channel','bookmark','bell','globe','file'].includes(b.icon))fail(400,'Неверная иконка');
    return {icon:b.icon||'folder',name:b.name.trim(),types:[...new Set(b.types)],include:[...new Set(b.include)],exclude:[...new Set(b.exclude)],excludeMuted:b.excludeMuted,unreadOnly:b.unreadOnly};
  }
  function route(req,res,url,user,b){
    const p=url.pathname,method=req.method,uid=user.id;
    if(p==='/api/preferences'&&method==='GET'){json(res,get(uid));return true;}
    if(p==='/api/preferences'&&method==='PATCH'){
      for(const [key,value]of Object.entries(b)){if(!(key in defaults)||(['securityPush','notifications','preview','typing','notifyDirect','notifyGroup','notifyChannel','badge'].includes(key)?typeof value!=='boolean':!['all','contacts','nobody'].includes(value)))fail(400,'Недопустимый параметр');}
      const next={...get(uid),...b};run('INSERT INTO account_preferences(user_id,data) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data',uid,JSON.stringify(next));for(const c of q('SELECT chat_id FROM members WHERE user_id=?',uid))changed?.(c.chat_id);accountUpdated(uid);json(res,next);return true;
    }
    if(p==='/api/folders'&&method==='GET'){json(res,folders(uid));return true;}
    if(p==='/api/folders'&&method==='POST'){
      if(folders(uid).length>=20)fail(400,'Можно создать не более 20 папок');const data=validateFolder(b,uid),id=randomUUID();run('INSERT INTO chat_folders(id,user_id,position,data) VALUES(?,?,?,?)',id,uid,(one('SELECT max(position) n FROM chat_folders WHERE user_id=?',uid)?.n??-1)+1,JSON.stringify(data));accountUpdated(uid);json(res,{id,revision:1,...data},201);return true;
    }
    if(p==='/api/folders/order'&&method==='PUT'){
      const ids=folders(uid).map(f=>f.id);if(!Array.isArray(b.ids)||b.ids.length!==ids.length||new Set(b.ids).size!==ids.length||b.ids.some(id=>!ids.includes(id)))fail(409,'Список папок изменился. Обновите его и повторите.');
      db.exec('BEGIN');try{b.ids.forEach((id,index)=>run('UPDATE chat_folders SET position=? WHERE id=? AND user_id=?',index,id,uid));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}accountUpdated(uid);json(res,folders(uid));return true;
    }
    const match=p.match(/^\/api\/folders\/([\w-]+)$/);
    if(match&&['PATCH','DELETE'].includes(method)){
      const old=one('SELECT * FROM chat_folders WHERE id=? AND user_id=?',match[1],uid);if(!old)fail(404,'Папка не найдена');
      if(method==='DELETE'){run('DELETE FROM chat_folders WHERE id=? AND user_id=?',old.id,uid);json(res,{ok:true});}
      else {if(b.revision!==old.revision)fail(409,'Папка изменена на другом устройстве. Откройте её заново.');const data=validateFolder(b,uid);run('UPDATE chat_folders SET data=?,revision=revision+1 WHERE id=? AND user_id=?',JSON.stringify(data),old.id,uid);json(res,{id:old.id,revision:old.revision+1,...data});}accountUpdated(uid);return true;
    }
    return false;
  }
  return {route,get};
}
module.exports={attachPreferences};
