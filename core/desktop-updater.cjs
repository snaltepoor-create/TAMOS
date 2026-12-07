'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {verify,newer}=require('./releases.cjs');
function attach({app,ipcMain,win,trusted,getOrigin,profile,centralAllowed=()=>true}){
  let progress={phase:'idle'},controller,busy=false,ready;
  function emit(value){progress={...value};if(!win.isDestroyed())win.webContents.send('sfera:update-progress',progress);}
  async function latest(){const origin=new URL(getOrigin());if(origin.protocol!=='https:')throw Error('Обновление доступно только по HTTPS');const response=await fetch(new URL('/api/releases/latest',origin),{redirect:'error',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Сервер обновлений недоступен');const envelope=await response.json();if(!envelope.available)return null;return verify(envelope);}
  ipcMain.handle('sfera:update',async(event,action)=>{
    trusted(event);
    if(action==='status')return progress;
    if(action==='cancel'){controller?.abort();return progress;}
    if(!centralAllowed())throw Error('Сервер обновлений недоступен в режиме Decentralized');
    if(action==='check'){const release=await latest();return {release,current:app.getVersion(),newer:!!release&&newer(release.version,app.getVersion())};}
    if(action==='download'){
      if(busy)return progress;busy=true;controller=new AbortController();let file;
      try{const release=await latest();if(!release||!newer(release.version,app.getVersion())||!release.files.windows)throw Error('Нового обновления для ПК нет');
        const item=release.files.windows,folder=path.join(profile,'updates',release.version);fs.mkdirSync(folder,{recursive:true});file=path.join(folder,item.name+'.part');
        const response=await fetch(new URL('/api/releases/files/'+item.name,getOrigin()),{redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(600000)])});if(!response.ok)throw Error('Не удалось скачать обновление');
        const handle=fs.openSync(file,'w'),hash=crypto.createHash('sha256');let received=0,last=0;
        try{for await(const chunk of response.body){received+=chunk.length;if(received>item.size)throw Error('Размер обновления не совпадает');fs.writeSync(handle,chunk);hash.update(chunk);if(Date.now()-last>150){emit({phase:'downloading',received,total:item.size,version:release.version});last=Date.now();}}}finally{fs.closeSync(handle);}
        if(received!==item.size||hash.digest('hex')!==item.sha256)throw Error('Контрольная сумма обновления не совпадает');
        const archive=path.join(folder,item.name);fs.renameSync(file,archive);file=null;ready={archive,sha256:item.sha256};emit({phase:'ready',version:release.version});return progress;
      }catch(e){if(file)fs.rmSync(file,{force:true});emit({phase:controller.signal.aborted?'cancelled':'error',message:controller.signal.aborted?'Загрузка отменена':e.message});throw e;}finally{busy=false;controller=null;}
    }
    if(action==='install'){
      if(!ready||!app.isPackaged||process.platform!=='win32'||!['TAMOS.exe','Sfera.exe'].includes(path.basename(process.execPath)))throw Error('Установка доступна в собранной Windows-версии');
      const target=path.dirname(process.execPath),script=path.join(profile,'updates','install-update.ps1');fs.copyFileSync(path.join(__dirname,'install-update.ps1'),script);
      const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Archive',ready.archive,'-Target',target,'-ExpectedHash',ready.sha256,'-ProcessId',String(process.pid)];
      const child=spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32/WindowsPowerShell/v1.0/powershell.exe'),args,{detached:true,windowsHide:true,stdio:'ignore'});
      await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();app.quit();return {phase:'installing'};
    }
    throw Error('Неизвестное действие обновления');
  });
}
module.exports={attach};
