// JavaScript, recovery-file.cjs, bounded ciphertext-only export to the caller's fixed private profile folder.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function saveRecovery(profile,value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['v','archive','includesHistory'].includes(k))||value.v!==1||typeof value.includesHistory!=='boolean'||typeof value.archive!=='string'||value.archive.length>12*1024*1024||value.archive.length<40||value.archive.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value.archive))throw Error('Неверный зашифрованный архив восстановления');
 const bytes=Buffer.from(value.archive,'base64');if(bytes.length<29||bytes.toString('base64')!==value.archive)throw Error('Неверный зашифрованный архив восстановления');
 const folder=path.join(path.resolve(profile),'recovery-exports');fs.mkdirSync(folder,{recursive:true});
 const files=fs.readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()),used=files.reduce((sum,f)=>sum+fs.statSync(path.join(folder,f.name)).size,0);
 if(files.length>=32||used+value.archive.length>128*1024*1024)throw Error('Папка архивов заполнена. Перенесите сохранённые архивы перед созданием нового.');
 const file=path.join(folder,'Sfera-recovery-'+Date.now()+'-'+crypto.randomBytes(4).toString('hex')+'.json');
 fs.writeFileSync(file,JSON.stringify({v:1,archive:value.archive,includesHistory:value.includesHistory}),{flag:'wx',mode:0o600});return file;
}
module.exports={saveRecovery};
