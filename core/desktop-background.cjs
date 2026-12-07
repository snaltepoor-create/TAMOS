'use strict';
const fs=require('node:fs'),path=require('node:path');
function attach({app,win,ipcMain,Menu,Tray,nativeImage,powerMonitor,profile,trusted,locale={text:s=>s}}){
 const file=path.join(profile,'background.json');let prefs={closeToTray:true,autostart:false,startMinimized:false};try{prefs={...prefs,...JSON.parse(fs.readFileSync(file,'utf8'))};}catch{}
 let quitting=false;const image=nativeImage.createFromPath(path.join(__dirname,'../public/tray.png'));const tray=new Tray(image);tray.setToolTip('TAMOS');
 function show(){if(win.isMinimized())win.restore();win.show();win.focus();}
 function relabel(){tray.setContextMenu(Menu.buildFromTemplate([{label:locale.text('Открыть Сферу'),click:show},{type:'separator'},{label:locale.text('Выйти из Сферы'),click:()=>{quitting=true;app.quit();}}]));}relabel();tray.on('double-click',show);tray.on('click',show);
 win.on('close',e=>{if(!quitting&&prefs.closeToTray){e.preventDefault();win.hide();}});app.on('before-quit',()=>{quitting=true;});app.on('will-quit',()=>tray.destroy());
 powerMonitor.on('resume',()=>{if(!win.isDestroyed())win.webContents.send('sfera:resume');});
 ipcMain.handle('sfera:background',(event,value)=>{trusted(event);if(value){for(const key of Object.keys(value)){if(!Object.hasOwn(prefs,key)||typeof value[key]!=='boolean')throw Error('Недопустимая настройка');}const next={...prefs,...value};app.setLoginItemSettings({openAtLogin:next.autostart,path:process.execPath,args:next.startMinimized?['--background']:[]});fs.writeFileSync(file,JSON.stringify(next));prefs=next;}return prefs;});
 return {relabel,shouldStartHidden:()=>prefs.startMinimized&&process.argv.includes('--background')};
}
module.exports={attach};
