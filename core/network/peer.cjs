'use strict';
const tls=require('node:tls'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {eligible,failure}=require('../../public/network-router.js');
const ID={test:value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(value)};
const pin=cert=>crypto.createHash('sha256').update(new crypto.X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('hex');
function framed(socket,receive){
  let buffer=Buffer.alloc(0);socket.on('data',chunk=>{
    buffer=Buffer.concat([buffer,chunk]);
    while(buffer.length>=4){const n=buffer.readUInt32BE(0);if(n>100000||!n){socket.destroy();return;}if(buffer.length<n+4)return;
      const body=buffer.subarray(4,4+n);buffer=buffer.subarray(4+n);
      try{receive(JSON.parse(body.toString('utf8')));}catch{socket.destroy();return;}
    }
  });
  return value=>{const body=Buffer.from(JSON.stringify(value)),head=Buffer.alloc(4);head.writeUInt32BE(body.length);socket.write(Buffer.concat([head,body]));};
}
class Peer {
  constructor(config,directory){
    if(config.testOnly!==true||!ID.test(config.user)||!ID.test(config.device))throw Error('Explicit test identity required');
    if(!Array.isArray(config.peers)||config.peers.length>16||!Number.isInteger(config.listen)||config.listen<0||config.listen>65535)throw Error('Invalid local peer configuration');
    for(const p of config.peers){if(!ID.test(p.user)||!ID.test(p.device)||!/^[a-f0-9]{64}$/.test(p.pin)||!Number.isInteger(p.port)||p.port<1||p.port>65535||!Array.isArray(p.chats)||!p.chats.length||!p.chats.every(c=>ID.test(c)))throw Error('Invalid pinned peer');}
    if(new Set(config.peers.map(p=>p.pin)).size!==config.peers.length)throw Error('A key must identify exactly one test device');
    this.config=config;this.sockets=new Set();this.connections=new Map();this.pending=new Map();this.closed=false;
    this.options={key:fs.readFileSync(config.key),cert:fs.readFileSync(config.cert),ca:fs.readFileSync(config.ca),minVersion:'TLSv1.3',maxVersion:'TLSv1.3',rejectUnauthorized:true};
    fs.mkdirSync(directory,{recursive:true});this.db=new DatabaseSync(path.join(directory,'peer-inbox.sqlite'));
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS messages(sender TEXT, client_id TEXT, chat TEXT, text TEXT, created INTEGER, PRIMARY KEY(sender,client_id));');
    this.server=tls.createServer({...this.options,requestCert:true,handshakeTimeout:5000},socket=>{
      const p=config.peers.find(p=>p.pin===pin(socket.getPeerCertificate().raw));
      if(!socket.authorized||!p){socket.destroy();return;}
      const write=this.track(socket);
      framed(socket,packet=>{
        if(packet.v!==1||packet.type!=='text'||packet.from!==p.user||packet.device!==p.device||packet.to!==config.user||!p.chats.includes(packet.chat)||!ID.test(packet.id)||packet.id.length<16||typeof packet.text!=='string'||!packet.text.trim()||packet.text.length>16000||!Number.isSafeInteger(packet.created)||packet.created<0){socket.destroy();return;}
        const old=this.db.prepare('SELECT * FROM messages WHERE sender=? AND client_id=?').get(p.user,packet.id);
        if(old&&(old.chat!==packet.chat||old.text!==packet.text)){write({v:1,type:'error',id:packet.id,code:'ID_CONFLICT'});return;}
        if(!old)this.db.prepare('INSERT INTO messages VALUES(?,?,?,?,?)').run(p.user,packet.id,packet.chat,packet.text,packet.created);
        // Only the recipient commits/ACKs. The relay never acknowledges delivery.
        write({v:1,type:'delivered',id:packet.id,chat:packet.chat,from:config.user,device:config.device,to:p.user});
      });
    });
    this.server.on('connection',s=>{this.sockets.add(s);s.on('close',()=>this.sockets.delete(s));s.on('error',()=>{});});
    this.server.on('tlsClientError',()=>{});
  }
  track(socket){this.sockets.add(socket);socket.on('close',()=>this.sockets.delete(socket));socket.on('error',()=>{});socket.setTimeout(30000,()=>socket.destroy());socket.setNoDelay(true);return value=>{const body=Buffer.from(JSON.stringify(value)),head=Buffer.alloc(4);head.writeUInt32BE(body.length);socket.write(Buffer.concat([head,body]));};}
  async start(){await new Promise((resolve,reject)=>{this.server.once('error',reject);this.server.listen(this.config.listen||0,'127.0.0.1',resolve);});return this.server.address().port;}
  async connection(p){
    if(this.closed)throw failure('NETWORK_UNAVAILABLE','P2P остановлен',true);
    if(this.connections.has(p.user))return this.connections.get(p.user);
    const promise=new Promise((resolve,reject)=>{
      const socket=tls.connect({...this.options,host:'127.0.0.1',port:p.port,checkServerIdentity:(_host,cert)=>pin(cert.raw)===p.pin?undefined:failure('PEER_KEY_MISMATCH','Ключ собеседника не совпадает')});
      const write=this.track(socket),timer=setTimeout(()=>socket.destroy(failure('NETWORK_UNAVAILABLE','Нет связи с P2P-участником',true)),5000);
      socket.once('error',e=>{clearTimeout(timer);const trust=/(?:TLS|CERT|SELF_SIGNED|UNABLE_TO_VERIFY)/.test(e.code||'');reject(e.code==='PEER_KEY_MISMATCH'?e:failure(trust?'PEER_TRUST_FAILED':'NETWORK_UNAVAILABLE','P2P-соединение не установлено',!trust));});
      socket.once('secureConnect',()=>{clearTimeout(timer);if(!socket.authorized||pin(socket.getPeerCertificate().raw)!==p.pin){socket.destroy();reject(failure('PEER_KEY_MISMATCH','Ключ собеседника не совпадает'));return;}resolve({socket,write});});
      framed(socket,packet=>{
        const waiter=this.pending.get(p.user+':'+packet.id);if(!waiter)return;
        if(packet.type==='error'&&packet.code==='ID_CONFLICT'){waiter.reject(failure('ID_CONFLICT','Идентификатор занят другим сообщением'));return;}
        if(packet.v===1&&packet.type==='delivered'&&packet.from===p.user&&packet.device===p.device&&packet.to===this.config.user&&packet.chat===waiter.chat)waiter.resolve();
      });
      socket.on('close',()=>{clearTimeout(timer);if(this.connections.get(p.user)===promise)this.connections.delete(p.user);reject(failure('NETWORK_UNAVAILABLE','P2P-соединение закрыто',true));for(const [key,w] of this.pending)if(key.startsWith(p.user+':'))w.reject(failure('NETWORK_UNAVAILABLE','Подтверждение доставки не получено',true));});
    });
    this.connections.set(p.user,promise);try{return await promise;}catch(e){if(this.connections.get(p.user)===promise)this.connections.delete(p.user);throw e;}
  }
  async send(row,emit=async()=>{}){
    if(row.user!==this.config.user||row.id!==row.payload?.client_id||!eligible(row)||!ID.test(row.id)||row.id.length<16||row.payload.text.length>16000)throw failure('INVALID_MESSAGE','Недопустимое P2P-сообщение');
    const p=this.config.peers.find(p=>p.user===row.peer&&p.chats.includes(row.chat));if(!p)throw failure('UNKNOWN_PEER','Для этого чата не настроен проверенный тестовый ключ');
    const key=p.user+':'+row.id;if(this.pending.has(key))throw failure('BUSY','Отправка уже выполняется',true);
    const {socket,write}=await this.connection(p);if(socket.destroyed)throw failure('NETWORK_UNAVAILABLE','P2P-соединение закрыто',true);
    await emit('accepted','p2p');
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>done(failure('NETWORK_UNAVAILABLE','Получатель не подтвердил сохранение',true)),5000);const done=e=>{clearTimeout(timer);this.pending.delete(key);e?reject(e):resolve();};this.pending.set(key,{chat:row.chat,resolve:()=>done(),reject:done});write({v:1,type:'text',id:row.id,chat:row.chat,from:row.user,to:p.user,device:this.config.device,text:row.payload.text,created:row.created});});
    return {state:'delivered',transport:'p2p',message:this.present({sender:row.user,client_id:row.id,chat:row.chat,text:row.payload.text,created:row.created})};
  }
  present(m){return {id:'p2p-'+m.sender+'-'+m.client_id,client_id:m.client_id,chat_id:m.chat,sender:m.sender,sender_name:m.sender===this.config.user?this.config.name:this.config.peers.find(p=>p.user===m.sender)?.name||'Собеседник',text:m.text,created:m.created,seq:0,reactions:[],votes:[],transport:'p2p',delivery:'delivered'};}
  history(chat){return this.db.prepare('SELECT * FROM messages WHERE chat=? ORDER BY created,client_id').all(chat).map(m=>this.present(m));}
  async close(){this.closed=true;for(const w of this.pending.values())w.reject(failure('NETWORK_UNAVAILABLE','P2P остановлен',true));for(const s of this.sockets)s.destroy();await new Promise(r=>this.server.close(r));this.db.close();}
}
module.exports={Peer,pin};
