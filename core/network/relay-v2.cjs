'use strict';
const https=require('node:https'),crypto=require('node:crypto'),{WebSocketServer,WebSocket}=require('ws');
const {pin}=require('./peer.cjs');
const {deviceId}=require('./identity.cjs');
const authText=(node,nonce,device)=>JSON.stringify(['sfera-relay-auth-v2',node,nonce,device]);
// TLS terminates HERE. Only routing metadata/public keys/Olm ciphertext are
// available here. Optional storage owns its local DB; no endpoint keys or shared DB.
async function relayV2({key,cert,host='127.0.0.1',port=0,observe=()=>{},storageDirectory,storageOptions={},allowedDevices,notifications=true,iceCredentials}){
  const id=pin(cert),clients=new Map(),sockets=new Set();
  const storage=storageDirectory?new (require('./relay-storage.cjs').RelayStorage)({directory:storageDirectory,node:id,key,...storageOptions}):null;
  let draining=false;
  // A hint only, emitted AFTER storage.handle returned from its FULL COMMIT.
  // Coalescing avoids one notification/frame per write burst. No mailbox data.
  function changed(device){if(!notifications||draining)return;const target=clients.get(device);if(!target)return;target.mailboxVersion++;if(target.mailboxHint)return;target.mailboxHint=setTimeout(()=>{target.mailboxHint=null;if(target.readyState===WebSocket.OPEN&&target.bufferedAmount<=512000)target.send(JSON.stringify({type:'mailbox-changed',node:id,version:target.mailboxVersion}));},10);target.mailboxHint.unref();}
  const server=https.createServer({key,cert,minVersion:'TLSv1.3',handshakeTimeout:5000,maxHeaderSize:8192},(req,res)=>{if(req.url==='/_sfera/health'&&req.method==='GET'){let ok=!draining;try{if(storage)storage.db.prepare('SELECT 1').get();}catch{ok=false;}res.writeHead(ok?200:503,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify({ok,node:id,storage:!!storage,protocol:2}));return;}res.writeHead(404);res.end();});server.headersTimeout=5000;server.requestTimeout=5000;server.maxConnections=128;
  const wss=new WebSocketServer({server,maxPayload:128000,perMessageDeflate:false});
  wss.on('connection',ws=>{
    if(sockets.size>=128){ws.close(1013);return;}sockets.add(ws);
    const nonce=crypto.randomBytes(32).toString('hex');let device=null,actor,count=0,epoch=Date.now(),alive=true;
    const deadline=setTimeout(()=>{if(!device)ws.terminate();},5000);
    ws.send(JSON.stringify({type:'challenge',v:2,node:id,nonce}));
    ws.on('pong',()=>alive=true);
    ws.on('message',raw=>{try{
      if(Date.now()-epoch>10000){epoch=Date.now();count=0;}if(++count>160)throw Error('rate');
      const p=JSON.parse(raw);
      if(!device){
        if(p.type!=='register'||p.v!==2||![p.ed,p.curve].every(x=>typeof x==='string'&&/^[A-Za-z0-9+/]{43}$/.test(x))||p.device!==deviceId(p)||typeof p.signature!=='string')throw Error('identity');
        const pub=crypto.createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),Buffer.from(p.ed,'base64')]),format:'der',type:'spki'});
        if(!crypto.verify(null,Buffer.from(authText(id,nonce,p.device)),pub,Buffer.from(p.signature,'base64')))throw Error('proof');
        if(allowedDevices&&!allowedDevices.has(p.device))throw Error('device admission');
        // A single authenticated session per device per relay. Another process
        // with the same protected profile must not silently displace this one.
        if(clients.has(p.device))throw Error('duplicate device');
        device=p.device;actor={device,ed:p.ed};ws.mailboxVersion=0;clients.set(device,ws);clearTimeout(deadline);ws.send(JSON.stringify({type:'ready',node:id,storage:!!storage,notifications:!!storage&&notifications,mailboxVersions:!!storage&&notifications}));return;
      }
      if(ws.bufferedAmount>512000)throw Error('backpressure');
      if(allowedDevices&&!allowedDevices.has(device))throw Error('device revoked');
      // Only this authenticated connection's mailbox version. A heartbeat does
      // not fetch contents; lost hints are repaired without busy empty polling.
      if(p.type==='ping'){if(!Number.isSafeInteger(p.at))throw Error('ping');let storageOk=false;try{if(storage){storage.db.prepare('SELECT 1').get();storageOk=true;}}catch{}ws.send(JSON.stringify({type:'pong',at:p.at,storageOk,...(storage&&notifications?{mailboxVersion:ws.mailboxVersion}:{})}));return;}
      if(p.type==='storage'){
        if(typeof p.request!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(p.request))throw Error('request');
        try{if(!storage)throw Object.assign(Error('Live-only relay'),{code:'STORAGE_UNSUPPORTED'});if(p.op==='ice'&&(!iceCredentials||Object.keys(p).some(k=>!['type','request','op'].includes(k))))throw Object.assign(Error('TURN unavailable'),{code:'TURN_UNAVAILABLE'});const result=p.op==='ice'?iceCredentials(actor):storage.handle(actor,p);if(p.op==='put'||p.op==='commit'){observe(p.envelope);changed(p.envelope.to);}ws.send(JSON.stringify({type:'storage-result',request:p.request,result}));}
        catch(e){ws.send(JSON.stringify({type:'storage-result',request:p.request,error:{code:e.code||'STORAGE_DISK',retryable:!!e.retryable}}));}return;
      }
      if(p.type!=='data'||p.envelope?.from!==device||!/^d-[a-f0-9]{64}$/.test(p.envelope?.to||''))throw Error('route');
      observe(p.envelope);
      const target=clients.get(p.envelope.to);if(target?.readyState===WebSocket.OPEN&&target.bufferedAmount<=512000)target.send(JSON.stringify(p));
      else ws.send(JSON.stringify({type:'offline',id:p.envelope.id}));
    }catch{ws.close(1008);}});
    ws.on('error',()=>{});ws.on('close',()=>{clearTimeout(deadline);clearTimeout(ws.mailboxHint);sockets.delete(ws);if(clients.get(device)===ws)clients.delete(device);});
    ws.checkAlive=()=>{if(!alive){ws.terminate();return;}alive=false;ws.ping();};
  });
  const heartbeat=setInterval(()=>{for(const ws of sockets)ws.checkAlive?.();if(storage)try{storage.clean();storage.blobs?.clean();}catch{/* No success receipts on I/O failure. */}},15000);heartbeat.unref();
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve);});}catch(e){clearInterval(heartbeat);wss.close();storage?.close();throw e;}
  let closing;
  return {id,port:server.address().port,clients,storage,setAllowedDevices(devices){if(!(devices instanceof Set)||devices.size>128||[...devices].some(d=>!/^d-[a-f0-9]{64}$/.test(d)))throw Error('Invalid admission list');allowedDevices=new Set(devices);for(const [device,ws]of clients)if(!allowedDevices.has(device))ws.close(1008,'admission revoked');},disconnect(){for(const s of sockets)s.terminate();},close(){if(closing)return closing;draining=true;closing=(async()=>{clearInterval(heartbeat);for(const s of sockets)s.terminate();await new Promise(r=>wss.close(r));server.closeIdleConnections();await new Promise(r=>server.close(r));storage?.close();})();return closing;}};
}
module.exports={relayV2,authText};
