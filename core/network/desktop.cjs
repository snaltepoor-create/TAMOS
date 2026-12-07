'use strict';
const fs=require('node:fs'),path=require('node:path');
const {EncryptedPeer}=require('./encrypted-peer.cjs');
const {RelayPool}=require('./routes.cjs');
const {initializeStorage}=require('./secure-store.cjs');
const {MODES}=require('../../public/network-router.js');
const {BodyVault}=require('./body-vault.cjs');
const {TrustChange}=require('./trust-change.cjs');
const {validId}=require('./identity.cjs');
const {POLICY}=require('./policy.cjs');
const {LocalProfile,validateLocal}=require('./local-profile.cjs');
const {AccountBinding}=require('./account-binding.cjs');
const actions=new Set(['devices','conference','reputation','community','account','file','local','status','mode','invitation','inspect','accept','restore','history','send','seal','open','reconcile','replace','plans','applied','sign-transition','resume','group-create','group-inspect','group-confirm','signal','signal-events','ice-get','ice-policy','ice-set','call-ready']);
function validateCall(action,value){if(!actions.has(action)||Buffer.byteLength(JSON.stringify(value)??'')>POLICY.bodyBytes+65536)throw Object.assign(Error('Недопустимые аргументы IPC'),{code:'INVALID_ARGUMENT'});
  if(action==='devices')require('./device-api.cjs').validateDevices(value);if(action==='local')validateLocal(value);if(action==='community'&&(!value||typeof value!=='object'||Array.isArray(value)))throw Object.assign(Error('Invalid community action'),{code:'INVALID_ARGUMENT'});
  if(action==='account'&&(!value||Object.keys(value).some(k=>k!=='op')||!['state','bind','probe'].includes(value.op)))throw Object.assign(Error('Invalid account action'),{code:'INVALID_ARGUMENT'});
  if(['invitation','inspect','accept','restore','send','seal','open','reconcile','replace','applied','sign-transition','group-create','group-inspect','group-confirm','signal','ice-set','call-ready'].includes(action)&&(!value||typeof value!=='object'||Array.isArray(value)))throw Object.assign(Error('Ожидается объект IPC'),{code:'INVALID_ARGUMENT'});
  if(action==='send'&&Object.keys(value).some(k=>!['id','user','chat','peer','kind','payload','created','status','transport','error','attachment','storageCopies','storageExpires','storageError','errorCode','members','recipients','community'].includes(k)))throw Object.assign(Error('Недопустимое поле Outbox'),{code:'INVALID_ARGUMENT'});
  if(action==='history'&&!validId(value))throw Object.assign(Error('Недопустимый чат'),{code:'INVALID_ARGUMENT'});
  if(['inspect','accept','restore','sign-transition'].includes(action)&&(typeof value.card!=='string'&&(!value.card||typeof value.card!=='object')||Buffer.byteLength(JSON.stringify(value.card))>16384))throw Object.assign(Error('Неверная карточка'),{code:'INVALID_ARGUMENT'});
}
// Experimental identity and keys are trusted local configuration, never supplied
// by web content. The laboratory cannot be pointed at a production origin.
function createNetwork({profile,origin,safeStorage}){
  const enabled=process.env.SFERA_NETWORK_EXPERIMENT==='1';
  let mediaAccount=()=>null,mediaSelection=()=>null;const media=new (require('./media-stream.cjs').MediaStream)(()=>files,()=>peer?.store.get('local-profile')?.id||mediaSelection());
  const file=path.join(profile,'network-mode.json');let mode=process.env.SFERA_LOCAL_PROFILE==='1'?'decentralized':'centralized',peer,pool,config,error,bodies,trustChange,files,deviceApi,notify=()=>{};
  if(enabled){
    const url=new URL(origin),ipStorageScope=require('../../package.json').tamosIpOnly===true&&require('../connection-policy.cjs').legacy.has(origin);if(!(url.protocol==='http:'&&url.hostname==='127.0.0.1')&&!(process.env.SFERA_ACCOUNT_MODES_TEST==='1'&&(ipStorageScope||['https://178.255.127.35','https://zerpro.online:8445','https://sfera-178-255-127-35.sslip.io'].includes(origin))))throw Error('Для лаборатории нужен стабильный локальный origin оболочки');
    try{const saved=JSON.parse(fs.readFileSync(file,'utf8'));if(!MODES.includes(saved.mode))throw Error('mode');mode=saved.mode;}catch(e){if(e.code!=='ENOENT')throw Error('Не удалось прочитать режим сети; автоматический возврат на сервер запрещён');}
    try{config=require('./configuration.cjs').configuration(JSON.parse(fs.readFileSync(process.env.SFERA_NETWORK_CONFIG,'utf8')));}catch{config=null;error='Проверьте публичную конфигурацию v2, hostname/SAN, ключи и сроки сертификатов узлов';}
  }
  const strict=()=>enabled&&mode==='decentralized';
  const centralRequests=new Set();
  const existing=()=>fs.existsSync(path.join(profile,'p2p-v2','network-v2.sqlite'));
  const status=()=>({available:enabled,enabled,mode,supported:enabled&&!!pool,error,stage:16,accountModes:process.env.SFERA_ACCOUNT_MODES_TEST==='1',scope:config?.scope||'local',restoreOriginalKey:true,offlineStorage:!!pool?.storage,protectedStorage:enabled||existing(),identity:peer?.identity.public(),peers:peer?.identity.peers()||[],nodes:pool?.status()||[],lastError:pool?.lastError,policy:POLICY});
  async function start(){if((!enabled&&!existing())||peer)return;try{const storage=initializeStorage(safeStorage);peer=new EncryptedPeer({directory:path.join(profile,'p2p-v2'),safeStorage:storage});bodies=new BodyVault(peer);deviceApi=new (require('./device-api.cjs').DeviceApi)(peer);trustChange=new TrustChange(peer);files=new (require('./attachment-transfers.cjs').AttachmentTransfers)({peer,directory:path.join(profile,'p2p-v2','file-parts'),pool:()=>pool,onChange:()=>notify()});config=peer.store.get('local-nodes')||config;if(config&&mode!=='centralized'){pool=new RelayPool({nodes:config.nodes,peer,singleNodeTest:config.singleNodeTest===true,storage:config.storage===true,timeout:config.transport.requestTimeoutMs,connectTimeout:config.transport.connectTimeoutMs});pool.start().catch(()=>{});error=null;}}catch(e){await pool?.close();pool=null;error=e.code==='SECURE_STORAGE_UNAVAILABLE'||e.code==='SECURE_STORAGE_LOCKED'?e.message:'Не удалось запустить E2EE. Проверьте сборку WASM и конфигурацию узлов.';}}
  async function setMode(next){if(!enabled||!MODES.includes(next))throw Error('Режим недоступен');if(next!=='centralized'&&!peer?.store.get('local-profile')&&!new AccountBinding(peer,origin).state())throw Object.assign(Error('Сначала подтвердите привязку аккаунта'),{code:'ACCOUNT_MISMATCH'});const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify({mode:next}),{mode:0o600});fs.renameSync(temp,file);mode=next;if(strict())for(const c of centralRequests)c.abort();if(next==='centralized'){await pool?.close();pool=null;}else if(!pool&&config){pool=new RelayPool({nodes:config.nodes,peer,singleNodeTest:config.singleNodeTest===true,storage:config.storage===true,timeout:config.transport.requestTimeoutMs,connectTimeout:config.transport.connectTimeoutMs});pool.onChange=notify;pool.start().catch(()=>{});}return status();}
  function attach({ipcMain,trusted,getAccount,getWindow,getMediaOwner}){
    mediaAccount=getAccount;mediaSelection=getMediaOwner||(()=>mediaAccount()?.userId);notify=()=>{try{const win=getWindow?.();if(win&&!win.isDestroyed()&&win.webContents.mainFrame&&new URL(win.webContents.getURL()).origin===origin)win.webContents.send('sfera:network-change');}catch{}};if(pool)pool.onChange=notify;
    ipcMain.handle('sfera:network',async(event,action,value)=>{
      trusted(event);
      try{
        validateCall(action,value);
        if(action==='status')return status();if(action==='mode'){if(peer?.store.get('account-binding'))new AccountBinding(peer,origin).state(getAccount());return await setMode(value);}
        if(!peer)throw Object.assign(Error(error||'Защищённое хранилище недоступно'),{code:'SECURE_STORAGE_UNAVAILABLE'});
        if(action==='account'){
          const account=getAccount(),binding=new AccountBinding(peer,origin);
          if(value.op==='state')return binding.state(account);
          if(value.op==='probe'){
            const saved=binding.state(account);if(!saved||!account?.token||strict())throw Object.assign(Error('Нет подтверждённого аккаунта'),{code:'ACCOUNT_MISMATCH'});
            const controller=new AbortController();centralRequests.add(controller);
            try{const response=await fetch(origin+'/api/me',{headers:{Authorization:'Bearer '+account.token},redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(2500)])});
              if([401,403].includes(response.status))throw Object.assign(Error('Центр отклонил авторизацию'),{code:'CENTRAL_AUTH_DENIED',status:response.status});
              if([502,503,504].includes(response.status))throw Object.assign(Error('Центр недоступен'),{code:'CENTRAL_UNAVAILABLE',retryable:true});
              if(!response.ok)throw Object.assign(Error('Ответ центра не подтверждён'),{code:'ORIGIN_REJECTED'});
              const result=await response.json();if(getAccount()?.userId!==account.userId||result.user?.id!==saved.user.id)throw Object.assign(Error('Аккаунт изменился'),{code:'ACCOUNT_MISMATCH'});return result;
            }catch(e){if(controller.signal.aborted||strict())throw e;const code=e.cause?.code||e.code||'';if(/CERT|TLS|SSL|EPROTO/.test(code))throw Object.assign(Error('TLS центра не подтверждён'),{code:'CENTRAL_TRUST_FAILED'});if(e instanceof TypeError||e.name==='TimeoutError')throw Object.assign(Error('Сеть центра недоступна'),{code:'CENTRAL_UNAVAILABLE',retryable:true});throw e;}finally{centralRequests.delete(controller);}
          }
          if(process.env.SFERA_ACCOUNT_MODES_TEST!=='1')throw Object.assign(Error('Отдельная тестовая сборка режимов обязательна'),{code:'UNSUPPORTED'});if(strict()||!account?.token)throw Object.assign(Error('Войдите в тестовый аккаунт в Centralized'),{code:'ACCOUNT_MISMATCH'});
          const controller=new AbortController();centralRequests.add(controller);
          try{const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]),health=await fetch(origin+'/api/health',{redirect:'error',signal});const verified=await health.json();if(!verified.testOnly||verified.testStage!==13)throw Object.assign(Error('Нужен изолированный тестовый backend'),{code:'ORIGIN_REJECTED'});if(strict())throw Object.assign(Error('Центральная сеть отключена'),{code:'STRICT_MODE'});const response=await fetch(origin+'/api/me',{headers:{Authorization:'Bearer '+account.token},redirect:'error',signal});
            if(!response.ok)throw Object.assign(Error('Не удалось подтвердить действующий сеанс'),{code:'ACCOUNT_MISMATCH'});
            const {user}=await response.json();if(strict())throw Object.assign(Error('Режим изменился'),{code:'STRICT_MODE'});if(getAccount()?.userId!==account.userId)throw Object.assign(Error('Аккаунт изменился'),{code:'ACCOUNT_MISMATCH'});return binding.commit(account,user);
          }finally{centralRequests.delete(controller);}
        }
        if(action==='devices'){
          if(!enabled||process.env.SFERA_ACCOUNT_MODES_TEST!=='1')throw Object.assign(Error('Нужна отдельная тестовая сборка'),{code:'UNSUPPORTED'});
          if(!['state','request','install','import-begin','import-part','import-finish','export-part','export-close'].includes(value.op)){const local=peer.store.get('local-profile'),account=getAccount();peer.bind(local?.id||account?.userId,local?.name||account?.name||account?.username);}
          const result=deviceApi.execute(value);if(['install','import-finish'].includes(value.op)){await setMode('decentralized');notify();}return result;
        }
        if(action==='local'){
          if(!enabled)throw Object.assign(Error('Локальный запуск доступен в лабораторной сборке'),{code:'UNSUPPORTED'});
          const local=new LocalProfile(peer);
          if(value.op==='create'&&!local.profile()&&getAccount()?.userId)throw Object.assign(Error('Для локального старта используйте отдельный лабораторный профиль. Существующий серверный аккаунт сохранён.'),{code:'ACCOUNT_MISMATCH'});
          if(value.op==='nodes'){
            local.require();const next=require('./configuration.cjs').configuration(value.config);
            peer.store.put('local-nodes',next);await pool?.close();config=next;
            pool=new RelayPool({nodes:config.nodes,peer,singleNodeTest:config.singleNodeTest===true,storage:config.storage===true,timeout:config.transport.requestTimeoutMs,connectTimeout:config.transport.connectTimeoutMs});pool.onChange=notify;await pool.start();error=null;return status();
          }
          const result=local.execute(value);if(value.op==='create'){await setMode('decentralized');if(!peer.store.get('ice-config'))peer.store.put('ice-config',{version:1,testOnly:true,iceServers:[],iceTransportPolicy:'all'});}return result;
        }
        const local=peer.store.get('local-profile'),account=getAccount();peer.bind(local?.id||account?.userId,local?.name||account?.name||account?.username);
        if(action==='file'){if(value?.op==='stream'){if(Object.keys(value).some(k=>!['op','id'].includes(k)))throw Object.assign(Error('Invalid media call'),{code:'INVALID_ARGUMENT'});return media.issue(value.id);}if(mode==='centralized'&&(!['status','list','fetch','read','read-batch','message'].includes(value?.op)||value?.op==='fetch'&&!(await files.execute({op:'status',id:value.id})).received))throw Object.assign(Error('P2P выключен; задания сохранены'),{code:'MODE_WAIT',retryable:true});return files.execute(value);}if(action==='seal')return bodies.seal(value);
        if(action==='open')return bodies.open(value);
        if(action==='reconcile')return bodies.reconcile(value);
        if(!enabled)throw Object.assign(Error('P2P выключен'),{code:'UNSUPPORTED'});
        if(action==='invitation')return peer.identity.invitation(value);
        if(action==='inspect')return peer.identity.inspect(value?.card,value?.context||{});
        if(action==='restore')return peer.identity.restore(value?.card,value?.context||{},value?.fingerprint);
        if(action==='accept')return peer.identity.accept(value?.card,value?.context||{},value?.fingerprint);
        if(action==='sign-transition')return peer.identity.signTransition(value.card,value.context||{});
        if(action==='plans')return trustChange.plans();
        if(action==='applied')return trustChange.applied(value);
        if(action==='replace'){if(pool?.sending.size)throw Object.assign(Error('Дождитесь завершения текущей отправки'),{code:'BUSY',retryable:true});return trustChange.replace(value);}
        if(action==='resume'){pool?.resume();return status();}
        if(action==='call-ready'){if(mode==='centralized'||!pool)throw Object.assign(Error('Включите Decentralized'),{code:'MODE_CONFLICT'});const p=peer.links.personal(value.peer,value.chat),sid=peer.store.get('active:'+p.device);if(!sid||!peer.store.get(peer.key(p,sid)))throw Object.assign(Error('Сначала установите проверенную личную сессию'),{code:'SESSION_REQUIRED'});return require('./ice.cjs').resolve(peer.store,pool);}
        if(action==='signal-events')return peer.signaling.events();
        if(action==='ice-get')return require('./ice.cjs').resolve(peer.store,pool);
        if(action==='ice-policy'){const value=peer.store.get('ice-config')||{version:1,testOnly:true,iceTransportPolicy:'all',iceServers:[]};if(value.iceServers?.some(s=>s.credential))throw Object.assign(Error('Статические TURN credentials не экспортируются'),{code:'UNSUPPORTED'});return value;}
        if(action==='ice-set'){const v=require('./ice.cjs').validate(value);peer.store.put('ice-config',v);return {saved:true};}
        if(action==='signal'){if(mode==='centralized'||!pool)throw Object.assign(Error('Включите Decentralized и настройте узлы'),{code:'MODE_CONFLICT'});return pool.sendSignal(value);}
        if(action==='conference'){if(mode==='centralized'||!pool)throw Object.assign(Error('Включите P2P'),{code:'MODE_WAIT',retryable:true});return new (require('./community-calls.cjs').CommunityCalls)(peer).execute(value);}if(action==='reputation')return peer.reputation?.status()||[];if(action==='community'){if(mode==='centralized'&&value.op!=='list')throw Object.assign(Error('Включите P2P'),{code:'MODE_WAIT',retryable:true});const result=peer.communities.command(value);if(value.op!=='list')notify();return result;}if(action==='group-create')return peer.groups.create(value);
        if(action==='group-inspect')return peer.groups.inspect(value.card);
        if(action==='group-confirm'){const result=peer.groups.confirm(value);for(const n of pool?.nodes||[])pool.storage?.hint(n);return result;}
        if(action==='send'&&Object.keys(value).some(k=>!['id','user','chat','peer','kind','payload','created','status','transport','error','attachment','storageCopies','storageExpires','storageError','errorCode','members','recipients','community'].includes(k)))throw Object.assign(Error('Недопустимое поле Outbox'),{code:'INVALID_ARGUMENT'});
  if(action==='history')return peer.history(String(value));
        if(action==='send'){if(mode==='centralized')throw Object.assign(Error('P2P выключен'),{code:'MODE_CONFLICT'});if(!pool)throw Object.assign(Error(error||'Узлы не настроены'),{code:'NETWORK_UNAVAILABLE',retryable:true});return await pool.send(value);}
        throw Error('Неизвестное действие');
      }catch(e){return {error:{code:e.code||'NETWORK_ERROR',message:e.message,retryable:!!e.retryable}};}
    });
  }
  return {enabled,strict,status,start,attach,setMode,media:request=>media.respond(request),resume(){pool?.resume();},async close(){files?.close();await pool?.close();peer?.close();}};
}
module.exports={createNetwork,validateCall};

