'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const execute=promisify(execFile);
const ffmpeg=()=>process.env.SFERA_FFMPEG||'ffmpeg',ffprobe=()=>process.env.SFERA_FFPROBE||'ffprobe';
function mediaQueue(){
 let busy=false;
 const waiting=[];
 return async fn=>{
  if(busy){
   if(waiting.length>=16)throw Object.assign(Error('Обработка занята. Повторите чуть позже.'),{status:429});
   await new Promise(resolve=>waiting.push(resolve));
  }else busy=true;
  try{return await fn();}finally{
   const next=waiting.shift();
   if(next)next();else busy=false;
  }
 };
}
const work=mediaQueue(),transcode=mediaQueue();
async function command(binary,args,options={}){try{return await execute(binary,args,{windowsHide:true,timeout:120000,maxBuffer:8*1024*1024,...options});}catch(e){if(e.code==='ENOENT')throw Object.assign(Error('На сервере не установлен FFmpeg для обработки медиа'),{status:503});throw Object.assign(Error('Не удалось декодировать файл. Проверьте формат или выберите другой файл.'),{status:422});}}
function signature(b){if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return'image/png';if(b[0]===255&&b[1]===216&&b[2]===255)return'image/jpeg';if(/^GIF8[79]a/.test(b.toString('ascii',0,6)))return'image/gif';if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return'image/webp';if(b.toString('ascii',4,8)==='ftyp'){const brand=b.toString('ascii',8,12);if(['heic','heix','hevc','hevx','mif1','msf1'].includes(brand))return'image/heic';if(['avif','avis'].includes(brand))return'image/avif';return'video/mp4';}if(['wide','moov','mdat'].includes(b.toString('ascii',4,8)))return'video/quicktime';if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='AVI ')return'video/x-msvideo';if(b.subarray(0,4).equals(Buffer.from([26,69,223,163])))return'video/webm';if(b.toString('ascii',0,4)==='fLaC')return'audio/flac';if(b.toString('ascii',0,4)==='OggS')return'audio/ogg';if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WAVE')return'audio/wav';if(b.toString('ascii',0,3)==='ID3'||b[0]===255&&(b[1]&224)===224)return'audio/mpeg';return'application/octet-stream';}
function webpMetadata(b){let frames=0,ms=0,maxFps=0,width=0,height=0,alpha=false;for(let at=12;at+8<=b.length;){const type=b.toString('ascii',at,at+4),size=b.readUInt32LE(at+4),p=at+8;if(p+size>b.length)throw Error('Повреждённый WebP');if(type==='VP8X'&&size>=10){alpha=!!(b[p]&16);width=b.readUIntLE(p+4,3)+1;height=b.readUIntLE(p+7,3)+1;}if(type==='ANMF'&&size>=16){const duration=b.readUIntLE(p+12,3);frames++;ms+=duration;maxFps=Math.max(maxFps,1000/Math.max(1,duration));}at=p+size+(size%2);}return {width,height,alpha,animated:frames>1,frames,duration:ms/1000,fps:maxFps>=1000?maxFps:frames*1000/ms||0};}
async function probe(file){const fd=fs.openSync(file,'r'),head=Buffer.alloc(64);try{fs.readSync(fd,head);}finally{fs.closeSync(fd);}let mime=signature(head);if(mime==='application/octet-stream')return {mime,kind:'document'};
 if(mime==='image/webp'){if(fs.statSync(file).size>32*1024*1024)throw Error('Слишком большой WebP');const b=fs.readFileSync(file),w=webpMetadata(b);if(w.animated)return {mime,kind:'photo',codec:'webp',...w};}
 const {stdout}=await command(ffprobe(),['-v','error','-protocol_whitelist','file','-show_streams','-show_format','-of','json',file]);const data=JSON.parse(stdout),v=data.streams?.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic),a=data.streams?.find(s=>s.codec_type==='audio');if(!v&&!a)throw Object.assign(Error('Медиа не содержит изображения или звука'),{status:422});
 let music={};if(a&&!v){const tags={...data.format?.tags,...a.tags};const tag=name=>String(Object.entries(tags).find(([k])=>k.toLowerCase()===name)?.[1]||'').trim().slice(0,500);music={title:tag('title'),artist:tag('artist'),albumTitle:tag('album'),musicMetadata:1};if(data.streams?.some(s=>s.disposition?.attached_pic))try{const {stdout:cover}=await command(ffmpeg(),['-v','error','-protocol_whitelist','file','-i',file,'-an','-frames:v','1','-vf','scale=300:300:force_original_aspect_ratio=decrease','-f','image2pipe','-vcodec','mjpeg','pipe:1'],{encoding:'buffer',maxBuffer:150000});if(cover.length<100000)music.cover='data:image/jpeg;base64,'+cover.toString('base64');}catch{}}
 const image=mime.startsWith('image/');if(!v)mime=mime.replace('video/','audio/');const rate=(v?.avg_frame_rate||v?.r_frame_rate||'0/1').split('/').map(Number),duration=Number(data.format?.duration||v?.duration||a?.duration)||0;
 return {...music,mime,needsConversion:!image&&!!v&&!((mime==='video/mp4'&&v.codec_name==='h264')||(mime==='video/webm'&&['vp8','vp9','av1'].includes(v.codec_name))),kind:image?'photo':v?'video':'audio',width:v?.width||0,height:v?.height||0,codec:v?.codec_name||a?.codec_name,duration:image&&mime!=='image/gif'?0:duration,fps:image&&mime!=='image/gif'?0:(rate[0]/rate[1]||0),audio:!!a,audioCodec:a?.codec_name,animated:image&&duration>0&&mime==='image/gif',alpha:/a|pal8/.test(v?.pix_fmt||'')&&image,rotation:Number(v?.tags?.rotate||v?.side_data_list?.find(x=>x.rotation)?.rotation)||0};
}
function attachMedia({one,q,run,json,fail,DATA,historySQL=()=> '1',avatarAccess=()=>false,extraFileAccess=()=>false}){
 const dir=path.join(DATA,'uploads'),jobs=new Map(),tickets=new Map();
 function accessible(id,user){const f=one('SELECT * FROM uploads WHERE id=?',id);if(!f)fail(404,'Файл не найден');if(f.owner!==user.id&&!extraFileAccess(id,user.id)&&!q('SELECT id FROM users WHERE avatar_original=?',id).some(u=>avatarAccess(u.id,user.id))&&!one(`SELECT 1 FROM messages m JOIN members p ON p.chat_id=m.chat_id WHERE p.user_id=? AND ${historySQL('m','p.user_id')} AND m.deleted=0 AND m.scheduled=0 AND json_extract(m.attachment,'$.id')=?`,user.id,id)&&!one('SELECT 1 FROM stickers s JOIN sticker_packs p ON p.id=s.pack_id WHERE s.file_id=? AND (p.published=1 OR p.owner=?)',id,user.id))fail(403,'Нет доступа к файлу');return f;}
 async function inspect(id){let f=one('SELECT * FROM uploads WHERE id=?',id);if(!f)return null;if(f.metadata&&(!f.mime.startsWith('audio/')||JSON.parse(f.metadata).musicMetadata))return {...f,...JSON.parse(f.metadata)};if(jobs.has('probe:'+id))return jobs.get('probe:'+id);const task=work(async()=>{let m;try{m=await probe(path.join(dir,id));}catch(e){if(e.status===503)return {...f,processingError:e.message};m={mime:'application/octet-stream',kind:'document',processingError:e.message};}run('UPDATE uploads SET mime=?,metadata=? WHERE id=?',m.mime,JSON.stringify(m),id);return {...f,...m};}).finally(()=>jobs.delete('probe:'+id));jobs.set('probe:'+id,task);return task;}
 function presentIndexRow({file_mime,file_metadata,...message}) {
  return {...message,attachment:enrich(JSON.parse(message.attachment),{mime:file_mime,metadata:file_metadata})};
 }
 function galleryIndex(req,res,url,user,chat){
  if(req.method!=='GET')fail(405,'Метод не поддерживается');
  if(!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',chat,user.id))fail(403,'Нет доступа к переписке');
  const params=url.searchParams;
  const around=params.has('around');
  const limit=params.has('limit')?Number(params.get('limit')):around?12:100;
  if(!Number.isSafeInteger(limit)||limit<1||limit>(around?50:100))fail(400,'Неверный размер страницы');
  if(['around','before','after'].filter(key=>params.has(key)).length>1)fail(400,'Укажите одну позицию');
  const position=Number(params.get('around')??params.get('after')??(params.get('before')||Number.MAX_SAFE_INTEGER));
  if(!Number.isSafeInteger(position)||position<1)fail(400,'Неверная позиция');
  function page(comparison,order,size){
   const rows=q(`SELECT m.id,m.chat_id,m.text,m.sender,m.created,m.seq,m.attachment,u.name sender_name,
    f.mime file_mime,f.metadata file_metadata
    FROM messages m JOIN users u ON u.id=m.sender JOIN uploads f ON f.id=json_extract(m.attachment,'$.id')
    WHERE m.chat_id=? AND ${historySQL('m','?')} AND m.seq${comparison}?
      AND m.deleted=0 AND m.scheduled=0 AND COALESCE(json_extract(m.attachment,'$.sticker'),0)=0
      AND COALESCE(json_extract(m.attachment,'$.presentation'),'')!='document'
      AND (f.mime LIKE 'image/%' OR f.mime LIKE 'video/%')
    ORDER BY m.seq ${order} LIMIT ?`,chat,user.id,position,size+1);
   return {messages:rows.slice(0,size).map(presentIndexRow),next:rows.length>size?rows[size-1].seq:null};
  }
  if(around){
   const older=page('<=','DESC',limit),newer=page('>','ASC',limit);
   return json(res,{messages:older.messages.reverse().concat(newer.messages),older:older.next,newer:newer.next});
  }
  return json(res,params.has('after')?page('>','ASC',limit):page('<','DESC',limit));
 }
 function enrich(a,file){if(!a)return a;const f=file||one('SELECT mime,metadata FROM uploads WHERE id=?',a.id);if(!f)return a;const m=f.metadata?JSON.parse(f.metadata):{};if(!f.metadata||f.mime.startsWith('audio/')&&!m.musicMetadata)inspect(a.id).catch(()=>{});return {...a,...m,mime:f.mime,kind:a.presentation==='document'?'document':a.sticker?'sticker':a.voice?'voice':m.kind||a.kind,duration:m.duration||a.duration,sticker:a.sticker===true};}
 async function prepare(id,purpose='all'){
  const f=await inspect(id);
  if(!f||!['video','photo'].includes(f.kind))return f;
  const variants={
   preview:{flag:'preview',suffix:'.preview.jpg',args:['-frames:v','1','-vf','scale=640:640:force_original_aspect_ratio=decrease','-q:v','3']},
   display:{flag:'display',suffix:'.display.jpg',args:['-frames:v','1','-q:v','2']},
   compatible:{flag:'compatible',suffix:'.compatible.mp4',args:['-map','0:v:0','-map','0:a:0?','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','128k','-movflags','+faststart'],timeout:600000}
  };
  const steps=purpose==='all'?['preview',...(f.mime==='image/heic'?['display']:[]),...(f.kind==='video'&&(f.mime!=='video/webm'||!['vp8','vp9','av1'].includes(f.codec)||f.audio&&!['opus','vorbis'].includes(f.audioCodec))?['compatible']:[])]:[purpose];
  let processingError;
  for(const variant of steps){
   if((variant==='display'&&f.mime!=='image/heic')||(variant==='compatible'&&f.kind!=='video'))continue;
   try{await prepareVariant(id,variants[variant]);}catch(e){processingError=e.message;break;}
  }
  const metadata=JSON.parse(one('SELECT metadata FROM uploads WHERE id=?',id).metadata||'{}');
  return {...f,...metadata,...(processingError?{processingError}:{})};
 }
 async function prepareVariant(id,{flag,suffix,args,timeout}){
  const output=path.join(dir,id+suffix);
  if(fs.existsSync(output)&&JSON.parse(one('SELECT metadata FROM uploads WHERE id=?',id).metadata||'{}')[flag])return;
  const key=flag+':'+id;
  if(jobs.has(key))return jobs.get(key);
  const queue=flag==='compatible'?transcode:work;
  const task=queue(async()=>{
   if(!fs.existsSync(output)){
    const tmp=path.join(dir,id+'.tmp'+suffix);
    try{
     await command(ffmpeg(),['-v','error','-y','-protocol_whitelist','file','-threads','2','-i',path.join(dir,id),...args,tmp],timeout?{timeout}:{});
     await fs.promises.rename(tmp,output);
    }finally{await fs.promises.rm(tmp,{force:true});}
   }
   const m=JSON.parse(one('SELECT metadata FROM uploads WHERE id=?',id).metadata||'{}');
   m[flag]=true;
   delete m.processingError;
   run('UPDATE uploads SET metadata=? WHERE id=?',JSON.stringify(m),id);
  }).finally(()=>jobs.delete(key));
  jobs.set(key,task);
  return task;
 }
 function stream(req,res,f,variant='original',receiver=false){const suffix=variant==='preview'?'.preview.jpg':variant==='compatible'?'.compatible.mp4':variant==='display'?'.display.jpg':'';const file=path.join(dir,f.id+suffix);if(!fs.existsSync(file))fail(404,'Материал ещё не подготовлен');const size=fs.statSync(file).size,mime=['preview','display'].includes(variant)?'image/jpeg':variant==='compatible'?'video/mp4':f.mime;const h={'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'private, no-store','Content-Disposition':"inline; filename*=UTF-8''"+encodeURIComponent(f.name),'X-Content-SHA256':suffix?'':f.sha256||''};if(receiver){h['Access-Control-Allow-Origin']='*';h['Access-Control-Expose-Headers']='Content-Length, Content-Range, Accept-Ranges, Content-Type';}let start=0,end=size-1,status=200;
  if(req.headers.range){const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!range||!range[1]&&!range[2]){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}if(range[1]){start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));}else start=Math.max(0,size-Number(range[2]));if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}status=206;h['Content-Range']=`bytes ${start}-${end}/${size}`;}
  h['Content-Length']=end-start+1;res.writeHead(status,h);if(req.method==='HEAD'){res.end();return;}const source=fs.createReadStream(file,{start,end});source.on('error',()=>res.destroy());res.on('close',()=>source.destroy());source.pipe(res);
 }
 function ticketRoute(req,res,url){const m=url.pathname.match(/^\/api\/media\/([a-f0-9-]{36})\/(original|preview|compatible|display)$/);if(!m)return false;if(!['GET','HEAD','OPTIONS'].includes(req.method))fail(405,'Метод не поддерживается');const key=url.searchParams.get('key')||'',t=tickets.get(crypto.createHash('sha256').update(key).digest('hex'));if(!t||t.file!==m[1]||t.expires<Date.now()||!one('SELECT 1 FROM sessions WHERE hash=? AND expires>?',t.session,Date.now()))fail(401,'Ссылка истекла. Откройте материал заново.');const file=accessible(m[1],{id:t.user});if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Allow-Headers':'Range','Access-Control-Max-Age':'600'});res.end();return true;}stream(req,res,file,m[2],true);return true;}
 async function route(req,res,url,user){const music=url.pathname.match(/^\/api\/chats\/([a-f0-9-]{36})\/music-index$/);if(music){if(req.method!=='GET')fail(405,'Method not allowed');if(!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',music[1],user.id))fail(403,'Forbidden');const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(before)||before<1)fail(400,'Invalid cursor');const rows=q(`SELECT m.id,m.chat_id,m.created,m.seq,m.attachment,f.mime file_mime,f.metadata file_metadata FROM messages m JOIN uploads f ON f.id=json_extract(m.attachment,'$.id') WHERE m.chat_id=? AND ${historySQL('m','?')} AND m.seq<? AND m.deleted=0 AND m.scheduled=0 AND COALESCE(json_extract(m.attachment,'$.voice'),0)=0 AND f.mime LIKE 'audio/%' ORDER BY m.seq DESC LIMIT 51`,music[1],user.id,before);json(res,{messages:rows.slice(0,50).map(presentIndexRow),next:rows.length>50?rows[49].seq:null});return true;}const gallery=url.pathname.match(/^\/api\/chats\/([a-f0-9-]{36})\/media-index$/);if(gallery){galleryIndex(req,res,url,user,gallery[1]);return true;}const m=url.pathname.match(/^\/api\/files\/([a-f0-9-]{36})(?:\/(access|prepare|info))?$/);if(!m)return false;let f=accessible(m[1],user);
  if(req.method==='POST'&&m[2]==='access'){if(tickets.size>5000)for(const [k,t]of tickets)if(t.expires<Date.now())tickets.delete(k);if(tickets.size>10000)fail(429,'Слишком много открытых материалов');const key=crypto.randomBytes(32).toString('base64url'),expires=Date.now()+7200000;tickets.set(crypto.createHash('sha256').update(key).digest('hex'),{user:user.id,session:user.session_hash,file:f.id,expires});json(res,{base:'/api/media/'+f.id+'/',key,expires});return true;}
  if(req.method==='POST'&&m[2]==='prepare'){const purpose=url.searchParams.get('purpose')||'all';if(!['all','preview','display','compatible'].includes(purpose))fail(400,'Invalid media variant');json(res,await prepare(f.id,purpose));return true;}
  if(req.method==='GET'&&m[2]==='info'){json(res,await inspect(f.id));return true;}
  if(!m[2]&&['GET','HEAD'].includes(req.method)){f=await inspect(f.id);stream(req,res,f);return true;}fail(405,'Метод не поддерживается');
 }
 return {route,ticketRoute,inspect,prepare,enrich,accessible,dir};
}
module.exports={attachMedia,probe,command,work,ffmpeg,ffprobe,webpMetadata};
