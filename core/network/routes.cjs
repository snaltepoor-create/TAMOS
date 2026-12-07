'use strict';
const {WebSocket}=require('ws'),crypto=require('node:crypto');
const tls=require('node:tls'),R=require('./route-policy.cjs');
const {pin}=require('./peer.cjs');
const {authText}=require('./relay-v2.cjs');
const {failure}=require('../../public/network-router.js');
class RelayPool {
  constructor({nodes,peer,singleNodeTest=false,storage=false,timeout=2500,connectTimeout=timeout,random=()=>crypto.randomInt(0,0x100000000)/0x100000000,lookup=require('node:dns').lookup,onChange=()=>{}}){
    if(!Array.isArray(nodes)||nodes.length<(singleNodeTest===true?1:2)||nodes.length>8)throw Error('Нужно от 2 до 8 независимых relay');
    this.nodes=nodes.map(n=>{const u=new URL(n.url);if(u.protocol!=='wss:'||u.username||u.password||u.search||u.hash||typeof n.cert!=='string'||n.cert.length>32768||n.id!==pin(n.cert))throw Error('Неверный адрес или отпечаток relay');return {...n,ws:null,promise:null,rtt:100,errors:0,last:0,error:null,next:0,phase:'idle',diagnostics:{}};});
    if(new Set(nodes.map(n=>n.id)).size!==nodes.length||new Set(nodes.map(n=>n.url)).size!==nodes.length)throw Error('Узлы должны иметь разные адреса и ключи');
    Object.assign(this,{peer,timeout,connectTimeout,random,lookup,onChange});this.waiters=new Map();this.sending=new Set();this.closed=false;if(storage)this.storage=new (require('./storage-client.cjs').StorageClient)(this);
    peer.reputation=new (require('./reputation.cjs').Reputation)(peer,this.nodes);for(const n of this.nodes)n.observe=(ok,reason)=>peer.reputation.local(n.id,ok,reason);
  }
  status(){return this.nodes.map(n=>({id:n.id,url:n.url,available:R.eligible(n),connected:n.ready===true,inFlight:n.inFlight||0,localFailures:n.rpcFailures||0,quarantineIn:Math.max(0,(n.quarantineUntil||0)-Date.now()),rpc:n.rpcMetrics||{},latency:Math.round(n.rtt),errors:n.errors,error:n.error,phase:n.phase,diagnostics:n.diagnostics,retryIn:Math.max(0,n.next-Date.now())}));}
  async start(){await this.connectAll();if(this.closed)return;this.lastTick=Date.now();this.timer=setInterval(()=>{const now=Date.now();if(now-this.lastTick>30000)this.resume().catch(()=>{});this.lastTick=now;for(const n of this.nodes)if(n.ready){if(now-n.seen>45000)n.ws?.terminate();else if(now-(n.pingAt||0)>(n.mailboxVersions?5000:15000)){n.pingAt=now;if(n.mailboxVersions)n.ws.send(JSON.stringify({type:'ping',at:now}));else n.ws.ping();}}if(this.storage)for(const n of this.nodes)if(now>=(n.nextSync||0))this.storage.sync(n);this.connectAll().catch(()=>{});this.peer.accountDelivery?.pump(this).catch(e=>{this.lastError=e.code||"DEVICE_ERROR";});this.peer.communities?.pump(this).catch(e=>{this.lastError=e.code||'COMMUNITY_ERROR';});},1000);this.timer.unref();this.communityTimer=setInterval(()=>{try{this.setup();}catch(e){this.lastError=e.code||"SETUP_ERROR";}this.peer.accountDelivery?.pump(this).catch(e=>{this.lastError=e.code||"DEVICE_ERROR";});this.peer.communities?.pump(this).catch(e=>{this.lastError=e.code||'COMMUNITY_ERROR';});},20);this.communityTimer.unref();}
  async resume(){if(this.closed||this.resuming)return this.resuming;this.resuming=(async()=>{await Promise.all(this.nodes.map(n=>new Promise(r=>{if(!n.ws)return r();n.ws.once('close',r);n.ws.terminate();})));for(const n of this.nodes)n.next=0;await this.connectAll();})().finally(()=>this.resuming=null);return this.resuming;}
  connectAll(){return Promise.allSettled(this.nodes.map(n=>this.connect(n)));}
  connect(n){
    if(this.closed)return Promise.reject(failure('NETWORK_UNAVAILABLE','Сеть остановлена',true));
    if(n.ready&&n.ws?.readyState===WebSocket.OPEN)return Promise.resolve(n);
    if(n.promise)return n.promise;
    if(n.next>Date.now())return Promise.reject(failure('NETWORK_UNAVAILABLE','Ожидание повторного подключения к relay',true));
    n.promise=new Promise((resolve,reject)=>{
      const started=Date.now(),pub=this.peer.identity.public();n.phase='DNS';n.diagnostics={};n.error=null;
      const ws=new WebSocket(n.url,{ca:n.cert,rejectUnauthorized:true,minVersion:'TLSv1.3',handshakeTimeout:this.connectTimeout,perMessageDeflate:false,maxPayload:128000,lookup:this.lookup,
        checkServerIdentity:(host,c)=>{if(pin(c.raw)!==n.id)return Error('Relay key mismatch');return ['127.0.0.1','::1','localhost'].includes(host)?undefined:tls.checkServerIdentity(host,c);},
        createConnection:options=>{const net=require('node:net');options.path=undefined;if(!options.servername&&options.servername!=='')options.servername=net.isIP(options.host)?'':options.host;const socket=tls.connect(options);if(net.isIP(options.host)){n.diagnostics.dns='literal IP';n.phase='TCP';}socket.on('lookup',err=>{n.diagnostics.dns=err?err.code:'ok';if(!err)n.phase='TCP';});socket.on('connect',()=>{n.diagnostics.tcp='ok';n.phase='TLS';});socket.on('secureConnect',()=>{n.diagnostics.tls=socket.authorized?'ok':'rejected';n.phase='WSS';});return socket;}
      });n.ws=ws;n.ready=false;let frames=0,frameEpoch=Date.now();n.seen=Date.now();
      const deadline=setTimeout(()=>ws.terminate(),this.connectTimeout);let challenged=false;
      ws.on('open',()=>{if(pin(ws._socket.getPeerCertificate().raw)!==n.id)ws.terminate();});
      ws.on('pong',()=>{n.seen=Date.now();n.rtt=n.rtt*.7+Math.max(0,n.seen-(n.pingAt||n.seen))*.3;});
      ws.on('message',raw=>{if(n.ws!==ws||this.closed)return;try{
        const now=Date.now();if(now-frameEpoch>10000){frameEpoch=now;frames=0;}if(++frames>160||raw.length>128000){ws.terminate();throw Error('Relay frame rate');}n.seen=now;
        const p=JSON.parse(raw);
        if(!n.ready){
          if(p.type==='challenge'&&!challenged&&p.v===2&&p.node===n.id&&/^[a-f0-9]{64}$/.test(p.nonce)){
            challenged=true;ws.send(JSON.stringify({type:'register',v:2,...pub,signature:this.peer.identity.sign(authText(n.id,p.nonce,pub.device))}));return;
          }
          if(p.type!=='ready'||!challenged||p.node!==n.id)throw Error('Relay authentication');
          // Backoff counts consecutive failures. A successfully authenticated
          // reconnect must not retain penalties from earlier outages.
          n.storage=p.storage===true;n.notifications=p.notifications===true;n.mailboxVersions=p.mailboxVersions===true;n.mailboxVersion=0;n.syncedVersion=-1;n.pingAt=0;n.ready=true;n.phase='ready';n.diagnostics.wss='authenticated';n.rtt=Date.now()-started;n.error=null;n.errors=0;n.next=0;R.success(n);clearTimeout(deadline);resolve(n);this.storage?.sync(n);return;
        }
        if(p.type==='storage-result'){this.storage?.reply(n,p);return;}
        if(p.type==='mailbox-changed'&&p.node===n.id){if(n.mailboxVersions)this.storage?.version(n,p.version);else this.storage?.hint(n);return;}
        if(p.type==='pong'){R.probe(n,p.storageOk,p.at);if(Number.isSafeInteger(p.at))n.rtt=n.rtt*.7+(Date.now()-p.at)*.3;this.storage?.version(n,p.mailboxVersion);return;}
        if(p.type==='offline'){const w=this.waiters.get(p.id);if(w?.node===n)w.fail(failure('NETWORK_UNAVAILABLE','Получатель офлайн. Сообщение остаётся у отправителя.',true));return;}
        if(p.type!=='data')return;
        const result=this.peer.receive(p.envelope);this.onChange();
        if(this.storage&&(result.ack&&p.envelope.body.type===0||result.delivered&&this.peer.store.get('out:'+p.envelope.id)?.storage))for(const target of this.nodes)this.storage.hint(target);
        if(result.ack&&ws.readyState===WebSocket.OPEN){if(ws.bufferedAmount>512000)ws.terminate();else ws.send(JSON.stringify({type:'data',envelope:result.ack}));}
        if(result.delivered)this.waiters.get(result.delivered)?.done();
      }catch(e){this.lastError=e.code||'ENVELOPE_REJECTED';/* Never ACK unverified/failed commits. */}});
      ws.on('error',e=>{n.diagnostics[n.phase.toLowerCase()]=e.code||'FAILED';n.error=/CERT|TLS|SELF_SIGNED/.test(e.code||'')?'Не пройдена проверка TLS/ключа узла':n.phase+': '+(e.code||'соединение отклонено');});
      ws.on('close',()=>{clearTimeout(deadline);if(n.ws===ws){n.ready=false;n.promise=null;n.ws=null;this.storage?.disconnected(n);n.errors=Math.min(20,n.errors+1);n.next=Date.now()+Math.round(Math.min(60000,500*2**Math.min(7,n.errors-1))*(.75+this.random()*.5));}reject(failure('NETWORK_UNAVAILABLE',n.error||'Соединение с узлом закрыто',true));for(const w of this.waiters.values())if(w.node===n)w.fail(failure('NETWORK_UNAVAILABLE','Узел отключился; пробуем другой',true));});
    });return n.promise;
  }
  setup(){if(this.closed||!this.nodes.some(n=>n.ready))return;for(const envelope of [...this.peer.communities.sessions.requests(),...this.peer.links.frames(),...this.peer.reputation.frames()])for(const n of this.nodes.filter(n=>n.ready&&n.ws?.readyState===WebSocket.OPEN&&n.ws.bufferedAmount<128000))n.ws.send(JSON.stringify({type:'data',envelope}));}
  choose(excluded){
    const choices=this.nodes.filter(n=>R.eligible(n)&&!excluded.has(n.id)).map(n=>{n.remoteFactor=this.peer.reputation.factor(n.id);return {n,w:R.weight(n)};});
    if(!choices.length)return null;let at=this.random()*choices.reduce((s,c)=>s+c.w,0);for(const c of choices){at-=c.w;if(at<=0)return c.n;}return choices.at(-1).n;
  }
  async send(row){if(this.peer.accountDelivery.enabled(row))return this.peer.accountDelivery.send(this,row);
    if(row.community===true)return this.peer.communities.send(this,row);if(row.kind==='group')return this.peer.groups.send(this,row);
    const record=this.peer.prepare(row);if(record.delivered)return {state:'delivered',transport:'p2p',message:this.peer.present(row)};
    if(this.sending.has(row.id))throw failure('BUSY','Сообщение уже отправляется',true);
    if(this.sending.size>=64)throw failure('BUSY','Слишком много параллельных отправок',true);
    this.sending.add(row.id);try{
    if(this.storage&&record.envelope.body.type===1&&this.peer.storageState(row.id,this.nodes).copies>=2)return await this.storage.send(row,record);
    await this.connectAll();const tried=new Set();let last;
    while(!this.closed){const n=this.choose(tried);if(!n)break;tried.add(n.id);n.last=Date.now();const started=Date.now();
      try{await new Promise((resolve,reject)=>{
        let settled=false;const finish=e=>{if(settled)return;settled=true;clearTimeout(timer);this.waiters.delete(row.id);e?reject(e):resolve();};
        const timer=setTimeout(()=>finish(failure('NETWORK_UNAVAILABLE','Нет подтверждения устройства; сообщение сохранено в очереди',true)),this.timeout);
        this.waiters.set(row.id,{node:n,done:()=>finish(),fail:finish});
        // Identical committed Olm bytes, including ID, survive every failover.
        if(n.ws.bufferedAmount>512000){finish(failure('NETWORK_UNAVAILABLE','Очередь узла заполнена',true));return;}
        n.ws.send(JSON.stringify({type:'data',envelope:record.envelope}),e=>{if(e)finish(failure('NETWORK_UNAVAILABLE','Не удалось отправить через узел',true));});
      });n.rtt=n.rtt*.7+(Date.now()-started)*.3;n.errors=Math.max(0,n.errors-1);return {state:'delivered',transport:'p2p',message:this.peer.present(row)};
      }catch(e){last=e;n.errors=Math.min(20,n.errors+1);if(this.peer.receipt(row.id))return {state:'delivered',transport:'p2p',message:this.peer.present(row)};}
    }
    if(this.storage&&record.envelope.body.type===1)return await this.storage.send(row,record);
    throw last||failure('NETWORK_UNAVAILABLE','Нет доступного узла. Сообщение сохранено в очереди.',true);
    }finally{this.sending.delete(row.id);}
  }
  async iceConfig(policy){if(!this.storage)throw failure('TURN_UNAVAILABLE','Узел не выдаёт TURN credentials');await this.connectAll();for(const n of this.nodes.filter(n=>n.ready)){try{const value=require('./ice.cjs').validate(await this.storage.rpc(n,{op:'ice'}));return {...value,iceTransportPolicy:policy};}catch(e){this.lastError=e.code||'TURN_UNAVAILABLE';}}throw failure('TURN_UNAVAILABLE','Не удалось получить временный доступ TURN',true);}
  async sendSignal(value){const record=this.peer.signaling.prepare(value);await this.connectAll();let sent=0;for(const n of this.nodes.filter(n=>n.ready)){if(n.ws?.readyState!==WebSocket.OPEN||n.ws.bufferedAmount>512000)continue;try{await new Promise((resolve,reject)=>n.ws.send(JSON.stringify({type:'data',envelope:record.envelope}),e=>e?reject(e):resolve()));sent++;}catch{}}if(!sent)throw failure('NETWORK_UNAVAILABLE','Нет доступного маршрута звонка. Проверьте узлы и ICE/TURN.',true);return {sent,expires:record.expires};}
  async close(){this.closed=true;clearInterval(this.timer);clearInterval(this.communityTimer);this.storage?.close();for(const w of this.waiters.values())w.fail(failure('NETWORK_UNAVAILABLE','Сеть остановлена',true));await Promise.all(this.nodes.map(n=>new Promise(r=>{if(!n.ws)return r();n.ws.once('close',r);n.ws.terminate();})));}
}
module.exports={RelayPool};
