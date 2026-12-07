'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MAX=512*1024*1024;
function newer(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i];}return false;}
function verify(envelope,key=require('./release-key.json').publicKey){
  if(!envelope||typeof envelope.payload!=='string'||envelope.payload.length>65536||typeof envelope.signature!=='string')throw Error('Некорректное описание обновления');
  const bytes=Buffer.from(envelope.payload,'base64');
  if(!crypto.verify('RSA-SHA256',bytes,key,Buffer.from(envelope.signature,'base64')))throw Error('Подпись обновления не подтверждена');
  const release=JSON.parse(bytes.toString('utf8'));
  if(!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(release.version)||!Array.isArray(release.notes)||release.notes.some(n=>typeof n!=='string'||n.length>1000))throw Error('Некорректная версия обновления');
  for(const [platform,item]of Object.entries(release.files||{})){
    const extension=platform==='windows'?'zip':platform==='android'?'apk':null;
    if(!extension||!new RegExp('^(?:TAMOS|Sfera)-[A-Za-z0-9.-]+\\.'+extension+'$').test(item.name)||!Number.isSafeInteger(item.size)||item.size<1||item.size>MAX||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Некорректный файл обновления');
  }
  return release;
}
function attach({json,fail,verificationKey}){
  const dir=process.env.SFERA_RELEASE_DIR||path.resolve(__dirname,'../releases');
  function route(req,res,url){
    if(url.pathname!=='/api/releases/latest'&&!url.pathname.startsWith('/api/releases/files/'))return false;
    if(!['GET','HEAD'].includes(req.method))fail(405,'Нужен GET');
    const feed=url.searchParams.get('package')==='app.tamos.messenger'?path.join(dir,'store'):dir;
    const latest=path.join(feed,'latest.json');if(!fs.existsSync(latest)){if(url.pathname==='/api/releases/latest'){json(res,{available:false});return true;}fail(404,'Выпуск ещё не опубликован');}
    const envelope=JSON.parse(fs.readFileSync(latest,'utf8')),release=verify(envelope,verificationKey);
    if(url.pathname==='/api/releases/latest'){json(res,{available:true,...envelope});return true;}
    const name=url.pathname.slice('/api/releases/files/'.length),item=Object.values(release.files).find(f=>f.name===name);if(!item)fail(404,'Файл выпуска не найден');
    const file=path.join(feed,item.name);if(!fs.existsSync(file)||fs.statSync(file).size!==item.size)fail(503,'Файл обновления готовится');
    res.writeHead(200,{'Content-Type':name.endsWith('.apk')?'application/vnd.android.package-archive':'application/zip','Content-Length':item.size,'Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'public, max-age=3600','X-Content-SHA256':item.sha256});
    if(req.method==='HEAD')res.end();else {const stream=fs.createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);}return true;
  }
  return {route};
}
module.exports={verify,newer,attach};
