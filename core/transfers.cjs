'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function writeChunks(req,file,{limit,offset=0,hash,tooLarge}){
 let size=0;
 for await(const chunk of req.iterator({destroyOnReturn:false})){
  if(size+chunk.length>limit)tooLarge();
  let start=0;
  while(start<chunk.length){
   const {bytesWritten}=await file.write(chunk,start,chunk.length-start,offset+size+start);
   if(!bytesWritten)throw Error('Upload write made no progress');
   start+=bytesWritten;
  }
  size+=chunk.length;
  hash?.update(chunk);
 }
 return size;
}
function attachTransfers({q,one,run,json,fail,DATA,media}){
 const directory=path.join(DATA,'uploads','.partial');fs.mkdirSync(directory,{recursive:true});const locks=new Set(),limit=256*1024*1024,chunkSize=2*1024*1024;
 async function route(req,res,url,user){const m=url.pathname.match(/^\/api\/transfers\/([a-f0-9-]{36})(?:\/(complete))?$/);if(!m)return false;const id=m[1];if(locks.has(id))fail(409,'Загрузка занята, повторите запрос');locks.add(id);
  try{let row=one('SELECT * FROM upload_transfers WHERE id=? AND user_id=?',id,user.id);if(!row&&req.method==='POST'&&!m[2]){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)fail(413,'Слишком большой запрос');}let b;try{b=JSON.parse(raw);}catch{fail(400,'Некорректный JSON');}if(!Number.isSafeInteger(b.size)||b.size<1||b.size>limit||typeof b.name!=='string'||!b.name.trim()||b.name.length>255||typeof b.mime!=='string'||b.mime.length>120||!/^[-\w.+]+\/[-\w.+]+(?:;[^\r\n]*)?$/.test(b.mime))fail(400,'Допустимы файлы до 256 МБ');if(one('SELECT count(*) n FROM upload_transfers WHERE user_id=? AND finished=0',user.id).n>=4)fail(429,'Сначала завершите текущие загрузки');if(one('SELECT COALESCE(sum(size),0) n FROM upload_transfers WHERE finished=0').n+b.size>2*1024*1024*1024)fail(507,'Временное хранилище заполнено');if(one('SELECT 1 FROM uploads WHERE id=?',id)||one('SELECT 1 FROM upload_transfers WHERE id=?',id))fail(409,'Идентификатор занят');run('INSERT INTO upload_transfers(id,user_id,name,mime,size,updated) VALUES(?,?,?,?,?,?)',id,user.id,b.name,b.mime,b.size,Date.now());row=one('SELECT * FROM upload_transfers WHERE id=?',id);}
   if(!row)fail(404,'Загрузка не найдена');const partial=path.join(directory,id),destination=path.join(DATA,'uploads',id);
   if(req.method==='DELETE'){if(row.finished)fail(409,'Файл уже загружен');fs.rmSync(partial,{force:true});run('DELETE FROM upload_transfers WHERE id=? AND user_id=?',id,user.id);json(res,{ok:true});return true;}
   if(m[2]&&req.method==='POST'){
    if(row.offset!==row.size)fail(409,'Файл загружен не полностью');let saved=one('SELECT * FROM uploads WHERE id=? AND owner=?',id,user.id);
    if(!saved){const source=fs.existsSync(partial)?partial:destination;if(!fs.existsSync(source))fail(409,'Повторите загрузку');const hash=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(source))hash.update(chunk);const sha=hash.digest('hex');if(source!==destination)fs.renameSync(source,destination);run('INSERT INTO uploads(id,owner,name,mime,size,sha256) VALUES(?,?,?,?,?,?)',id,user.id,row.name,row.mime,row.size,sha);saved=one('SELECT * FROM uploads WHERE id=?',id);}run('UPDATE upload_transfers SET finished=1,updated=? WHERE id=?',Date.now(),id);saved=await media.inspect(saved.id);json(res,{id:saved.id,name:saved.name,mime:saved.mime,size:saved.size,sha256:saved.sha256,kind:saved.kind,width:saved.width,height:saved.height,duration:saved.duration});return true;
   }
   if(req.method==='PUT'){
    if(row.finished)fail(409,'Загрузка завершена');
    const offset=Number(req.headers['upload-offset']);
    if(!Number.isSafeInteger(offset)||offset!==row.offset)fail(409,'Позиция загрузки изменилась');
    const file=await fs.promises.open(partial,'r+').catch(e=>{
     if(e.code==='ENOENT'&&offset===0)return fs.promises.open(partial,'wx+');
     throw e;
    });
    let size;
    try{
     if((await file.stat()).size<offset)fail(409,'Повторите загрузку');
     size=await writeChunks(req,file,{limit:Math.min(chunkSize,row.size-offset),offset,tooLarge:()=>fail(413,'Слишком большой фрагмент')});
     if(!size)fail(400,'Пустой фрагмент');
     // A retry may overwrite bytes from an interrupted request. Commit only its durable end.
     await file.truncate(offset+size);
     await file.sync();
    }finally{await file.close();}
    row.offset+=size;
    run('UPDATE upload_transfers SET offset=?,updated=? WHERE id=?',row.offset,Date.now(),id);
   }else if(!['GET','POST'].includes(req.method))fail(405,'Метод не поддерживается');json(res,{id,offset:row.offset,size:row.size,finished:!!row.finished,chunkSize});return true;
  }finally{locks.delete(id);}
 }
 const cleanup=setInterval(()=>{for(const row of q('SELECT id,finished FROM upload_transfers WHERE updated<?',Date.now()-86400000)){if(locks.has(row.id))continue;if(!row.finished)fs.rmSync(path.join(directory,row.id),{force:true});run('DELETE FROM upload_transfers WHERE id=?',row.id);}},3600000);cleanup.unref();return {route};
}
module.exports={attachTransfers,writeChunks};
