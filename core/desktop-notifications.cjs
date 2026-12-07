'use strict';
const fs=require('node:fs'),path=require('node:path');
const {WebSocket}=require('ws');
const {notificationText}=require('./notification-localization.cjs');
const APP_ID='Sfera.Messenger.Internet';
function attach({app,win,ipcMain,Notification,shell,powerSaveBlocker,profile,trusted,vault,getOrigin,centralAllowed=()=>true,locale={text:s=>s}}){
 let statusCache;
 function systemStatus(){if(process.platform!=='win32')return Promise.resolve({enabled:Notification.isSupported()});if(statusCache?.until>Date.now())return statusCache.promise;
  const promise=new Promise(resolve=>{const command="[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null; [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Sfera.Messenger.Internet').Setting.ToString()";require('node:child_process').execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,timeout:5000},(error,out)=>{const setting=error?'Unknown':out.trim();resolve({enabled:setting==='Unknown'?null:setting==='Enabled',setting});});});statusCache={until:Date.now()+5000,promise};return promise;
 }
 const sockets=new Map(),shown=new Map(),sending=new Set(),checking=new Set(),file=path.join(profile,'notification-state.json');let visible={account:'',chat:''},pending=null,blocker=null,stopped=false,saved={seen:{},log:[]};
 try{saved={...saved,...JSON.parse(fs.readFileSync(file,'utf8'))};}catch{}
 function log(id,stage,error){saved.log.push({id,stage,at:Date.now(),...(error?{error:String(error).slice(0,200)}:{})});saved.log=saved.log.slice(-100);saved.seen=Object.fromEntries(Object.entries(saved.seen).filter(([,at])=>at>Date.now()-7*86400000).slice(-2000));fs.writeFileSync(file,JSON.stringify(saved));}
 function open(data){pending=data;if(win.isMinimized())win.restore();win.show();win.focus();win.webContents.send('sfera:notification-open');}
 function fromProtocol(args){const raw=args.find(s=>typeof s==='string'&&s.startsWith('sfera://notification/'));if(!raw)return;try{const u=new URL(raw),[account,chat,callId]=u.pathname.split('/').filter(Boolean);if(![account,chat].every(x=>/^[\w-]{1,64}$/.test(x))||callId&&!/^[a-f0-9-]{36}$/.test(callId))return;if(vault.entries(getOrigin()).some(a=>a.userId===account))open({account,chat,callId,answer:u.searchParams.get('answer')==='true'});}catch{}}
 function show(data){const key=data.account+':'+(data.message||data.callId||data.securityId||data.eventId);if(saved.seen[key]||sending.has(key)||data.callId&&saved.seen[data.account+':ended:'+data.callId])return;if(data.type==='message'&&win.isVisible()&&win.isFocused()&&visible.account===data.account&&visible.chat===data.chat){saved.seen[key]=Date.now();log(key,'suppressed');return;}if(!Notification.isSupported()){log(key,'unsupported');return;}
  const tag=data.account+':'+(data.chat||'test');shown.get(tag)?.close();const route={account:data.account,chat:data.type==='security'?'security':data.chat||'',callId:data.callId||'',answer:false};
  const options={...notificationText(data,locale),icon:path.join(__dirname,'../public/tray.png'),timeoutType:data.type==='call'?'never':'default'};
  // Protocol activation also opens the registered packaged application after a full quit.
  if(process.platform==='win32'&&app.isPackaged&&route.chat){const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));const launch='sfera://notification/'+route.account+'/'+route.chat+(route.callId?'/'+route.callId:'');options.toastXml=`<toast activationType="protocol" launch="${esc(launch)}"><visual><binding template="ToastGeneric"><text>${esc(options.title)}</text><text>${esc(options.body)}</text></binding></visual></toast>`;}
  const n=new Notification(options);n.sferaSeq=Number(data.seq)||0;n.sferaCall=data.callId;sending.add(key);shown.set(tag,n);n.on('show',()=>{sending.delete(key);saved.seen[key]=Date.now();log(key,'posted');});n.on('failed',(_event,error)=>{sending.delete(key);log(key,'failed',error);});n.on('click',()=>{log(key,'acted');open(route);});n.on('close',()=>{if(shown.get(tag)===n)shown.delete(tag);});n.show();
 }
 async function request(entry,route){if(!centralAllowed())throw Error('Central transport disabled');const r=await fetch((require('../package.json').tamosIpOnly?require('./connection-policy.cjs').endpoint:entry.origin)+'/api'+route,{headers:{Authorization:'Bearer '+entry.token},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('Request failed');return r.json();}
 async function event(entry,data){try{
  if(data.type==='security'){const payload=await request(entry,'/push/security/'+data.eventId);if(payload.visible&&entry.origin===getOrigin()&&vault.entries(entry.origin).some(a=>a.token===entry.token))show(payload);}
  if(data.type==='message'){
   const key=entry.userId+':'+data.message.id;
   if(saved.seen[key]||sending.has(key)||checking.has(key))return;
   checking.add(key);
   try{
    const payload=await request(entry,'/push/message/'+data.message.id);
    if(payload.visible&&entry.origin===getOrigin()&&vault.entries(entry.origin).some(a=>a.token===entry.token))show(payload);
   }finally{checking.delete(key);}
  }
  if(data.type==='receipt'&&data.receipt.user_id===entry.userId){const n=shown.get(entry.userId+':'+data.chat);if(n&&!n.sferaCall&&n.sferaSeq<=data.receipt.read_seq)n.close();}
  if(data.type==='signal'&&data.action==='offer'&&data.callId){const c=await request(entry,'/calls/'+data.callId);if(c.state==='ringing'&&c.expires>Date.now()&&entry.origin===getOrigin())show({type:'call',account:entry.userId,chat:c.chat,callId:c.id,title:c.name,body:locale.text(c.video?'Входящий видеозвонок':'Входящий звонок')});}
  if(data.type==='call-status'){saved.seen[entry.userId+':ended:'+data.callId]=Date.now();const n=shown.get(entry.userId+':'+data.chat);if(n?.sferaCall===data.callId)n.close();}
 }catch{log(data.callId||data.message?.id||'sync','fetch-failed');}}
 function sync(){if(stopped)return;if(!centralAllowed()){for(const s of sockets.values())s.ws.close();sockets.clear();return;}const origin=getOrigin(),entries=vault.entries(origin).map(e=>({...e,origin}));for(const [id,s]of sockets)if(!entries.some(e=>e.userId===id&&e.token===s.token&&s.origin===origin)&&sockets.delete(id))s.ws.close();
  for(const entry of entries){if(sockets.has(entry.userId))continue;const ws=new WebSocket(origin.replace(/^http/,'ws')+'/ws'),session={ws,token:entry.token,origin};sockets.set(entry.userId,session);ws.on('open',()=>{if(!centralAllowed()){ws.close();return;}ws.send(JSON.stringify({type:'auth',token:entry.token}));});ws.on('message',async raw=>{try{const data=JSON.parse(raw);if(data.type==='ready'){const result=await request(entry,'/push/pending');if(entry.origin===getOrigin())for(const payload of [...result.messages,...(result.security||[])])show(payload);}else await event(entry,data);}catch{log('sync','failed');}});ws.on('error',()=>{});ws.on('close',()=>{if(sockets.get(entry.userId)===session)sockets.delete(entry.userId);});}
 }
 ipcMain.handle('sfera:notifications',(_event,action,value)=>{trusted(_event);if(action==='visible'){visible={account:String(value?.account||''),chat:String(value?.chat||'')};return true;}if(action==='pending')return pending;if(action==='clear'){pending=null;return true;}if(action==='status')return systemStatus().then(status=>({...status,log:saved.log}));if(action==='settings'){shell.openExternal('ms-settings:notifications');return true;}if(action==='test'){show({type:'test',eventId:require('node:crypto').randomUUID(),title:'Проверка уведомления Сферы',body:'Локальная проверка отображения Windows',account:''});return true;}throw Error('Неизвестное действие');});
 ipcMain.handle('sfera:call-state',(event,active)=>{trusted(event);if(active&&blocker==null)blocker=powerSaveBlocker.start('prevent-app-suspension');if(!active&&blocker!=null){powerSaveBlocker.stop(blocker);blocker=null;}return true;});
 app.on('second-instance',(_event,args)=>fromProtocol(args));win.webContents.once('did-finish-load',()=>fromProtocol(process.argv));
 if(process.platform==='win32'&&app.isPackaged&&process.env.SFERA_SKIP_REGISTRATION!=='1'){app.setAsDefaultProtocolClient('sfera');const shortcut=path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','TAMOS.lnk');shell.writeShortcutLink(shortcut,'create',{target:process.execPath,cwd:path.dirname(process.execPath),appUserModelId:APP_ID,description:'TAMOS — мессенджер'});}
 const timer=setInterval(sync,5000);timer.unref();sync();app.on('before-quit',()=>{stopped=true;clearInterval(timer);for(const s of sockets.values())s.ws.close();if(blocker!=null)powerSaveBlocker.stop(blocker);});return {sync};
}
module.exports={attach,APP_ID};
