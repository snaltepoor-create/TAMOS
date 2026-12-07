'use strict';
const {DatabaseSync,backup}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
async function createBackup(source,destination){
  source=path.resolve(source);destination=path.resolve(destination);
  if(fs.existsSync(destination))throw Error('Каталог резервной копии уже существует');
  fs.mkdirSync(path.join(destination,'uploads'),{recursive:true});
  fs.chmodSync(destination,0o700);
  const live=new DatabaseSync(path.join(source,'sfera.sqlite'),{readOnly:true});
  try{await backup(live,path.join(destination,'sfera.sqlite'));}finally{live.close();}
  const snap=new DatabaseSync(path.join(destination,'sfera.sqlite'));const manifest={version:1,created:new Date().toISOString(),files:[]};
  try{
    if(snap.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('База не прошла integrity_check');
    const groupInvites=snap.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='group_invites'").get()&&snap.prepare('SELECT count(*) n FROM group_invites').get().n;
    const signingKey=path.join(source,'group-invites.key');
    if(groupInvites&&!fs.existsSync(signingKey))throw Error('Нет ключа подписания приглашений; неполная резервная копия запрещена');
    if(fs.existsSync(signingKey)){
      const bytes=fs.readFileSync(signingKey);if(bytes.length!==32)throw Error('Неверный ключ приглашений');
      fs.writeFileSync(path.join(destination,'group-invites.key'),bytes,{mode:0o600,flag:'wx'});
      manifest.privateFiles=[{name:'group-invites.key',size:32,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}];
    }
    for(const f of snap.prepare('SELECT id FROM uploads').all()){
      if(!/^[a-f0-9-]{36}$/.test(f.id))throw Error('Неверный идентификатор вложения в базе');
      const from=path.join(source,'uploads',f.id),to=path.join(destination,'uploads',f.id);fs.copyFileSync(from,to);
      const hash=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(to))hash.update(chunk);manifest.files.push({id:f.id,sha256:hash.digest('hex'),size:fs.statSync(to).size});
    }
    // Restores must not revive revoked sessions from the moment of backup.
    snap.exec('DELETE FROM sessions; PRAGMA wal_checkpoint(TRUNCATE);');
  }finally{snap.close();}
  fs.writeFileSync(path.join(destination,'manifest.json'),JSON.stringify(manifest,null,2));return manifest;
}
if(require.main===module){const [, ,source,destination]=process.argv;if(!source||!destination){console.error('Usage: node scripts/backup.cjs <data-directory> <new-backup-directory>');process.exit(1);}createBackup(source,destination).then(m=>console.log(JSON.stringify({ok:true,files:m.files.length,destination:path.resolve(destination)}))).catch(e=>{console.error(e.message);process.exit(1);});}
module.exports={createBackup};
