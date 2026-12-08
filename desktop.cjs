'use strict';
const { app, BrowserWindow, ipcMain, shell, session, desktopCapturer, dialog, safeStorage, Menu, Tray, nativeImage, powerMonitor,Notification,powerSaveBlocker } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const metadata = require('./package.json');
const publicOrigin = app.isPackaged && metadata.tamosServerOrigin;
if(metadata.tamosIpOnly===true)require('./core/connection-policy.cjs').install();
const explicitlyIsolatedProfile=!!process.env.SFERA_PROFILE;
require('./core/desktop-pilot.cjs').applyPilotDefaults(metadata,process.env,__dirname,app.getPath('appData'));
const bundledHome = process.platform==='win32'?path.resolve(process.resourcesPath, '..', '..'):path.join(app.getPath('appData'),'Sfera');
const publicHome = path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'TAMOS');
const root = process.env.SFERA_HOME || (publicOrigin ? publicHome : app.isPackaged ? bundledHome : __dirname);
const profile = process.env.SFERA_PROFILE || path.join(root, 'desktop-data');
fs.mkdirSync(profile, { recursive: true });
const locale=require('./core/localization.cjs').createLocale(profile);
app.setPath('userData', profile);
app.setPath('sessionData', path.join(profile, 'session'));
app.setAppUserModelId('Sfera.Messenger.Internet');app.setName('TAMOS');
const localPort=Number(process.env.SFERA_LOCAL_PORT||4310);
const localOrigin='http://127.0.0.1:'+localPort;
let localTranslation;
let win, child, origin = process.env.SFERA_SERVER_URL || publicOrigin || localOrigin;
const vault=require('./core/vault.cjs').createVault(profile,safeStorage);
const configPath = path.join(profile, 'connection.json');
try { origin = JSON.parse(fs.readFileSync(configPath, 'utf8')).origin || origin; } catch {}
function validOrigin(value) { const u = new URL(value); if(u.username || u.password || !(u.protocol==='https:' || (u.protocol==='http:' && ['127.0.0.1','localhost','[::1]'].includes(u.hostname)))) throw Error('Для удалённого сервера требуется HTTPS'); return u.origin; }
try { origin=validOrigin(origin); } catch { origin=localOrigin; }
let pendingGroupInvite=process.argv.find(v=>/^tamos:\/\/invite\/[a-f0-9-]{36}\.[A-Za-z0-9_-]{43}$/.test(v))||null;
function acceptGroupInvite(value){if(typeof value!=='string'||!/^tamos:\/\/invite\/[a-f0-9-]{36}\.[A-Za-z0-9_-]{43}$/.test(value))return;pendingGroupInvite=value;win?.webContents.send('tamos:group-invite-ready');}
let network;
const delay = ms => new Promise(r=>setTimeout(r,ms));
async function ensureLocal() {
  if (origin!==localOrigin||network.strict()) return;
  try { const res=await fetch(origin+'/api/health',{signal:AbortSignal.timeout(1000)});const info=await res.json();if(info.app==='sfera'&&info.version===require('./package.json').version)return;if(info.app==='sfera')throw Error('Работает старый сервер Сферы. Остановите его перед запуском обновления.');throw Error('Порт 4310 занят другой программой'); } catch(e) { if(e.message.includes('занят')||e.message.includes('старый'))throw e; }
  const node = path.join(app.isPackaged&&process.platform!=='win32'?process.resourcesPath:root,'runtime',process.platform==='win32'?'node.exe':'node');
  const log = fs.openSync(path.join(profile,'server.log'),'a');
  child=spawn(fs.existsSync(node)?node:'node',[path.join(__dirname,'server.cjs')],{cwd:__dirname,env:{...process.env,HOST:'127.0.0.1',PORT:String(localPort),SFERA_DATA:process.env.SFERA_DATA||path.join(root,'data')},windowsHide:true,detached:process.env.SFERA_MANAGED_SERVER!=='1',stdio:['ignore',log,log]});
  let startupError=null;child.on('error',e=>startupError=e);child.on('exit',code=>{if(code)startupError=Error('Сервер завершился с кодом '+code);});
  for(let i=0;i<60;i++){if(startupError&&i===59)throw startupError;await delay(200);try{const res=await fetch(origin+'/api/health',{signal:AbortSignal.timeout(500)});if((await res.json()).app==='sfera'){if(process.env.SFERA_MANAGED_SERVER!=='1')child.unref();return;}}catch{}}
  throw Error('Не удалось запустить сервер. Подробности в desktop-data/server.log');
}
function trusted(event) { require('./core/network/ipc-source.cjs').requireMainFrame(event,win,origin); }
if(!app.requestSingleInstanceLock()){app.quit();}else{
  app.on('open-url',(event,url)=>{event.preventDefault();acceptGroupInvite(url);});
  app.on('second-instance',(_event,argv)=>{for(const value of argv)acceptGroupInvite(value);if(win){if(win.isMinimized())win.restore();win.show();win.focus();}});
  app.whenReady().then(async()=>{
    if(app.isPackaged&&!explicitlyIsolatedProfile)app.setAsDefaultProtocolClient('tamos');
    // Keep the exact protected storage scope when the endpoint moves to IP; no token or history is copied to a different account.
    if(require('./package.json').tamosIpOnly&&origin==='https://178.255.127.35'&&!vault.entries(origin).length){for(const previous of ['https://sfera-178-255-127-35.sslip.io','https://zerpro.online'])if(vault.entries(previous).length){origin=previous;break;}}
    network=require('./core/network/desktop.cjs').createNetwork({profile,origin,safeStorage});
    require('./core/desktop-shell.cjs').installDesktopShell(session.defaultSession,()=>origin,path.join(__dirname,'public'),network.strict,network.media);
    // Block WebSocket handshakes too; HTTP/static filtering is in the shell.
    session.defaultSession.webRequest.onBeforeRequest({urls:['ws://*/*','wss://*/*']},(_details,callback)=>callback({cancel:network.strict()}));
    await network.start();
    // A backend startup failure must not prevent access to the cached client.
    try { await ensureLocal(); } catch(e) { fs.appendFileSync(path.join(profile,'server.log'),JSON.stringify({event:'local_start_failed',message:e.message,time:new Date().toISOString()})+'\n'); }
    session.defaultSession.setPermissionRequestHandler((contents,permission,callback,details)=>{let same=false;try{same=new URL(details.requestingUrl||contents.getURL()).origin===origin;}catch{}if(permission==='geolocation'&&same&&contents===win?.webContents){dialog.showMessageBox(win,{type:'question',message:locale.text('Разрешить Сфере определить ваше местоположение?'),detail:locale.text('Координаты будут использованы для отправки в выбранный чат.'),buttons:[locale.text('Не разрешать'),locale.text('Разрешить')],defaultId:0,cancelId:0}).then(r=>callback(r.response===1)).catch(()=>callback(false));return;}callback(same && contents===win?.webContents && ['media','notifications','fullscreen','display-capture'].includes(permission));});
    session.defaultSession.setPermissionCheckHandler((contents,permission,requestingOrigin)=>{let same=false;try{same=new URL(requestingOrigin).origin===origin;}catch{}return same && contents===win?.webContents && ['geolocation','media','notifications','fullscreen','display-capture'].includes(permission);});
    session.defaultSession.setDisplayMediaRequestHandler(async(request,callback)=>{try{if(new URL(request.frame.url).origin!==origin)return callback({});const sources=await desktopCapturer.getSources({types:['screen','window']});if(!sources.length)return callback({});const result=await dialog.showMessageBox(win,{type:'question',title:locale.text('Показ экрана'),message:locale.text('Выберите экран или окно для трансляции'),buttons:[...sources.map(s=>s.name),locale.text('Отмена')],cancelId:sources.length,noLink:true});callback(result.response<sources.length?{video:sources[result.response]}:{});}catch{callback({});}},{useSystemPicker:true});
    const installation=await require('./core/installation-id.cjs').installationId(profile,safeStorage,session.defaultSession,origin);
    ipcMain.on('tamos:installation',event=>{try{trusted(event);event.returnValue=installation;}catch{event.returnValue='';}});
    win=new BrowserWindow({width:1320,height:860,minWidth:620,minHeight:540,title:'TAMOS',backgroundColor:'#101719',show:false,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,additionalArguments:require('./package.json').tamosIpOnly?['--tamos-ip-only']:[],webSecurity:true,backgroundThrottling:false}});
    win.removeMenu();
    localTranslation=require('./core/local-translation.cjs').create({profile,defaultPack:path.resolve(process.resourcesPath,'../../runtime/translation')});
    ipcMain.handle('tamos:local-translation',async(event,action,value)=>{trusted(event);if(action==='select'){const result=await dialog.showOpenDialog(win,{title:'Локальный языковой пакет',properties:['openDirectory']});return result.canceled?localTranslation.status():localTranslation.select(result.filePaths[0]);}return localTranslation.request(action,value);});
    require('./core/desktop-updater.cjs').attach({app,ipcMain,win,trusted,getOrigin:()=>origin,profile,centralAllowed:()=>!network.strict()});
    const notifications=require('./core/desktop-notifications.cjs').attach({app,win,ipcMain,Notification,shell,powerSaveBlocker,profile,trusted,vault,getOrigin:()=>origin,centralAllowed:()=>!network.strict(),locale});
    network.attach({ipcMain,trusted,getAccount:()=>vault.act(origin,'load'),getMediaOwner:()=>vault.selected(origin),getWindow:()=>win});
    ipcMain.handle('sfera:recovery-save',(event,value)=>{trusted(event);const file=require('./core/recovery-file.cjs').saveRecovery(profile,value);shell.showItemInFolder(file);return {saved:true,path:file};});
    powerMonitor.on('resume',()=>network.resume());
    const background=require('./core/desktop-background.cjs').attach({app,win,ipcMain,Menu,Tray,nativeImage,powerMonitor,profile,trusted,locale});
    ipcMain.handle('sfera:language',(event,value)=>{trusted(event);const code=locale.set(value);background.relabel();return code;});
    ipcMain.on('sfera:language-current',event=>{try{trusted(event);event.returnValue=locale.code;}catch{event.returnValue='ru';}});
    win.webContents.setWindowOpenHandler(({url})=>{try{if(['https:','http:'].includes(new URL(url).protocol))shell.openExternal(url);}catch{}return {action:'deny'};});
    win.webContents.on('will-navigate',(event,url)=>{try{if(new URL(url).origin!==origin){event.preventDefault();if(['https:','http:'].includes(new URL(url).protocol))shell.openExternal(url);}}catch{event.preventDefault();}});
    win.webContents.session.on('will-download',(_event,item)=>{try{const u=new URL(item.getURL());if(u.origin===origin&&u.pathname==='/_music/file'){item.setSaveDialogOptions({title:'Скачать музыкальный файл',defaultPath:path.basename(item.getFilename()),properties:['showOverwriteConfirmation','createDirectory']});return;}}catch{}const downloads=path.join(root,'downloads');fs.mkdirSync(downloads,{recursive:true});const safe=path.basename(item.getFilename()).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');const target=path.join(downloads,safe);item.setSavePath(fs.existsSync(target)?path.join(downloads,Date.now()+'-'+safe):target);});
    ipcMain.handle('tamos:group-invite',event=>{trusted(event);const value=pendingGroupInvite;pendingGroupInvite=null;return value;});
    ipcMain.handle('sfera:credentials',(event,action,value)=>{trusted(event);return vault.act(origin,action,value);});
    ipcMain.handle('sfera:zoom',(event,value)=>{trusted(event);const factor=Number(value);if(!Number.isFinite(factor)||factor<0.8||factor>1.5)throw Error('Неверный масштаб');win.webContents.setZoomFactor(factor);});
    ipcMain.handle('sfera:connect',async(event,value)=>{trusted(event);if(network.enabled)throw Error('Смена backend недоступна в тестовой P2P-лаборатории');const next=validOrigin(value);const response=await fetch(next+'/api/health',{signal:AbortSignal.timeout(6000)});if((await response.json()).app!=='sfera')throw Error('По этому адресу нет сервера Сферы');fs.writeFileSync(configPath,JSON.stringify({origin:next},null,2));origin=next;await win.loadURL(origin);});
    win.once('ready-to-show',()=>{if(!background.shouldStartHidden())win.show();});
    await win.loadURL(origin);
  }).catch(async e=>{await dialog.showMessageBox({type:'error',title:locale.text('Сфера: ошибка запуска'),message:locale.error(e.message)});app.quit();});
}
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>{localTranslation?.close();network?.close()?.catch(()=>{});if(child&&process.env.SFERA_MANAGED_SERVER==='1'){child.kill();child=null;}});


