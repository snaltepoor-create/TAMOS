'use strict';
const {SecureStore}=require('./secure-store.cjs');
const {Identity,olm,hash,validId}=require('./identity.cjs');
const {eligible,failure}=require('../../public/network-router.js');
const {POLICY}=require('./policy.cjs');
const SP=require('./storage-protocol.cjs');
const header=e=>({v:e.v,sid:e.sid,from:e.from,to:e.to,id:e.id,kind:e.kind});
// IndexedDB remains the only user Outbox. Signed community publications derive
// resumable native relay/control jobs; retries reuse exact ciphertext.
class EncryptedPeer {
  constructor({directory,safeStorage,fault=()=>{},now=Date.now}){Object.assign(this,{fault,now});this.store=new SecureStore(directory,safeStorage);try{this.identity=new Identity(this.store,{now,fault});this.devices=new (require('./account-devices.cjs').AccountDevices)(this);this.links=new (require('./device-links.cjs').DeviceLinks)(this);this.accountDelivery=new (require('./account-delivery.cjs').AccountDelivery)(this);this.groups=new (require('./groups.cjs').Groups)(this);this.communities=new (require('./communities.cjs').Communities)(this);this.signaling=new (require('./signaling.cjs').Signaling)(this);this.collect();}catch(e){this.store.close();throw e;}}
  bind(user,name){return this.identity.bind(user,name);}
  key(p,sid){return 'session:'+p.device+':'+sid;}
  session(p){const sid=this.store.get('active:'+p.device);if(sid)return {id:sid,session:this.store.get(this.key(p,sid))};
    if(p.scope&&(!p.key||p.expires<this.now()))throw failure('SESSION_REQUIRED','Ожидаем ключ Olm участника сообщества',true);if(p.v!==3||p.expires<this.now())throw failure('INVITATION_EXPIRED','Для новой сессии нужна действующая карточка версии 3');
    const r=olm({op:'outbound',account:this.store.get('identity').account,curve:p.curve,key:p.key});return {id:r.id,session:r.session};}
  saveSession(p,r){const existing=!!this.store.get(this.key(p,r.id));this.store.put(this.key(p,r.id),r.session);this.store.put('active:'+p.device,r.id);this.store.put('session-meta:'+p.device+':'+r.id,{used:this.now()});this.trimSessions(p.device,existing);}
  trimSessions(device,allowExistingOverflow=false){const rows=this.store.entries('session:'+device+':');if(rows.length<=POLICY.sessionsPerPeer)return;const active=this.store.get('active:'+device),pending=new Set(this.store.list('pending:').filter(r=>r.peer===device&&r.created+POLICY.messageMs>=this.now()).map(r=>r.sid));
    let size=rows.length;for(const r of rows.sort((a,b)=>(this.store.get('session-meta:'+device+':'+a.key.split(':').at(-1))?.used||0)-(this.store.get('session-meta:'+device+':'+b.key.split(':').at(-1))?.used||0))){if(size<=POLICY.sessionsPerPeer)break;const sid=r.key.split(':').at(-1);if(sid===active||pending.has(sid)||(this.store.get('storage-session:'+device+':'+sid)?.expires||0)>this.now())continue;this.store.remove(r.key);this.store.remove('session-meta:'+device+':'+sid);size--;}
    if(size>POLICY.sessionsPerPeer&&!allowExistingOverflow)throw failure('SESSION_QUOTA','Слишком много сессий с ожидающими сообщениями. Подтвердите или отмените их прежде, чем создавать новые.');
  }
  collect(){return this.store.transaction(()=>{this.identity.cleanup();this.communities.collect();const cutoff=this.now()-POLICY.messageMs;
    for(const r of this.store.entries('in:')){if(r.value.message)this.store.put('history:'+r.value.message.id,r.value.message);if((r.value.created??r.value.message?.created??this.now())<cutoff)this.store.remove(r.key);}
    for(const r of this.store.entries('out:')){if(r.value.delivered&&!r.value.row._account&&!r.value.row._group&&!r.value.row.payload.text.startsWith(require('./communities.cjs').PREFIX))this.store.put('history:'+this.present(r.value.row).id,this.present(r.value.row));if(r.value.row.created<cutoff){this.store.remove(r.key);this.store.remove('receipt:'+r.value.row.id);this.store.remove('pending:'+r.value.row.id);}else if(!r.value.delivered&&!r.value.cancelled)this.store.put('pending:'+r.value.row.id,{peer:r.value.peer,sid:r.value.envelope.sid,created:r.value.row.created});}
    for(const r of this.store.entries('wire:')){if(r.value.expires&&r.value.expires<this.now())this.store.remove(r.key);else if(!r.value.expires){const result=r.value,receipt=result.delivered?this.store.get('out:'+result.delivered):this.store.get('in:'+result.ack?.to+':'+result.ack?.id);this.store.put(r.key,{result,expires:(receipt?.row?.created??receipt?.message?.created??this.now())+POLICY.messageMs});}}
    for(const r of this.store.entries('history:'))if(!r.value.community&&r.value.text?.startsWith(require('./communities.cjs').PREFIX))this.store.remove(r.key);const history=this.store.entries('history:').sort((a,b)=>a.value.created-b.value.created);for(const r of history.slice(0,Math.max(0,history.length-POLICY.history)))this.store.remove(r.key);
    // Migration must not prevent draining a finite legacy profile already above
    // the new cap. Only existing ratchets can progress; new creation still fails.
    for(const prefix of ['storage-session:','storage-ack:'])for(const r of this.store.entries(prefix))if(r.value.expires<=this.now())this.store.remove(r.key);
    for(const r of this.store.entries('group-out:'))if(r.value.row.created<cutoff)this.store.remove(r.key);
    for(const r of this.store.entries('history:'))if(r.value.community){const key='community-last:'+r.value.community,old=this.store.get(key);if(!old||old.created<=r.value.created)this.store.put(key,r.value);}this.signaling.clean();for(const p of this.store.list('trust:'))this.trimSessions(p.device,true);this.fault('before-gc-commit');this.lastGc=this.now();
  });}
  quota(prefix,max){if(this.store.count(prefix)>=max)throw failure('STATE_QUOTA','Защитный журнал заполнен. Непросроченные подтверждения не удаляются; дождитесь очистки.');}
  saveHistory(message){if(!message.community&&message.text?.startsWith(require('./communities.cjs').PREFIX))return;const old=this.store.get('history:'+message.id),local=this.store.get('local-profile');if(old?._localArrival)message={...message,_localArrival:old._localArrival};else if(!old&&local&&message.sender!==local.id){const key='local-read:'+message.chat_id,read=this.store.get(key)||{received:0,read:0};read.received++;message={...message,_localArrival:read.received};this.store.put(key,read);}this.store.put('history:'+message.id,message);if(this.store.count('history:')>POLICY.history){const rows=this.store.entries('history:').sort((a,b)=>a.value.created-b.value.created||a.key.localeCompare(b.key));for(const r of rows.slice(0,rows.length-POLICY.history))this.store.remove(r.key);}}
  lifetime(created){if(!Number.isSafeInteger(created)||created>this.now()+POLICY.skewMs||created+POLICY.messageMs<this.now())throw failure('MESSAGE_EXPIRED','Сообщение вне 30-дневного срока доставки. Отмените его или явно отправьте заново с новым ID.');}
  encrypt(p,session,payload){const envelope={...payload.header};const r=olm({op:'encrypt',session:session.session,text:JSON.stringify(payload)});this.saveSession(p,r);return {...envelope,body:r.message};}
  prepare(row){
    this.devices.requireActive();
    if(this.now()-this.lastGc>60000)this.collect();
    const binding=this.store.get('binding'),me=this.identity.public();
    if(row.user!==binding?.user||row.kind!=='direct'||!eligible(row)||row.id!==row.payload.client_id||!validId(row.id)||row.id.length<16||row.payload.text.length>(require('./account-files.cjs').fileControl(row)?96000:16000)||!validId(row.chat)||!Number.isSafeInteger(row.created)||row.created<0)throw failure('INVALID_MESSAGE','Недопустимое личное сообщение');
    this.lifetime(row.created);const p=row._device?this.links.route(row.peer,row.chat,row._device):row._community?this.communities.sessions.route(row.peer,row._community,row._communityDevice):this.identity.peer(row.peer,row.chat),request=hash([row.id,row.user,row.peer,row.chat,row.payload.text,row.created,...(row._group?[row._group]:[]),...(row._account?[row._account,row._device]:[])]);
    if(row._device&&!this.links.ensure(row.peer,row.chat,row._device))throw failure('SESSION_REQUIRED','Готовим независимую сессию устройства',true);
    if(row._community&&!this.store.has('out:'+row.id)&&!this.communities.sessions.ensure(row.peer,row._community,row._communityDevice))throw failure('SESSION_REQUIRED','Готовим проверенную сессию участника',true);
    return this.store.transaction(()=>{
      const old=this.store.get('out:'+row.id);if(old){if(old.cancelled)throw failure('MESSAGE_CANCELLED','Отправка старому ключу отменена');if(old.request!==request||old.peer!==p.device)throw failure('ID_CONFLICT','ID уже связан с другим сообщением');return old;}
      this.quota('out:',POLICY.receipts);const s=this.session(p),payload={header:{v:2,sid:s.id,from:me.device,to:p.device,id:row.id,kind:'text'},from:binding.user,to:p.user,identity:me.identity,recipientIdentity:p.identity,chat:row.chat,text:row.payload.text,created:row.created,invitation:p.nonce||''};
      if(row._group)payload.group=row._group;if(row._account)payload.account=row._account;
      const envelope=this.encrypt(p,s,payload),record={request,peer:p.device,digest:hash(payload),envelope,delivered:false,row};
      this.store.put('out:'+row.id,record);if(require('./account-files.cjs').fileControl(row))this.store.put('account-file-out:'+row.id,{created:row.created,delivered:false});this.store.put('pending:'+row.id,{peer:p.device,sid:s.id,created:row.created});this.fault('before-send-commit');return record;
    });
  }
  receive(envelope,storage=null){
    if(!storage&&envelope?.kind==='device-link')return this.links.receive(envelope);
    if(!storage&&envelope?.kind==='setup')return this.communities.sessions.receiveSetup(envelope);
    if(!storage&&envelope?.kind==='reputation')return this.reputation?.receive(envelope)||{observation:false};
    if(this.now()-this.lastGc>60000)this.collect();
    const me=this.identity.public(),binding=this.store.get('binding');
    if(!binding||!envelope||envelope.v!==2||envelope.to!==me.device||!validId(envelope.id)||envelope.id.length<16||typeof envelope.sid!=='string'||!/^[A-Za-z0-9+/]{43}$/.test(envelope.sid)||!['text','ack','signal'].includes(envelope.kind)||storage&&envelope.kind==='signal')throw failure('INVALID_ENVELOPE','Неверный зашифрованный конверт');
    const p=this.communities.sessions.sender(envelope.from,this.links.sender(envelope.from)||this.store.list('trust:').find(p=>p.device===envelope.from));
    if(!p?.verified||p.blocked)throw failure('UNVERIFIED_PEER','Сообщение от непроверенного устройства отклонено');
    const wire=hash(envelope);
    const result=this.store.transaction(()=>{
      const duplicate=this.store.get('wire:'+wire);if(duplicate&&(!duplicate.expires||duplicate.expires>=this.now())){const result=duplicate.result||duplicate;this.storageObligation(envelope,result,storage);return result;}
      this.quota('wire:',POLICY.wires);const existing=this.store.get(this.key(p,envelope.sid));let lease;
      if(!existing){const pre=olm({op:'message_info',message:envelope.body});lease=this.store.get('issued:'+pre.key);if(!lease||lease.expires<this.now()||lease.target!==p.user||lease.targetDevice&&lease.targetDevice!==p.device||pre.curve!==p.curve||pre.id!==envelope.sid)throw failure('INVITATION_UNAVAILABLE','Приглашение использовано, просрочено или не предназначено этому устройству');
        const key='inbound-rate:'+p.device,rate=this.store.get(key)||{at:this.now(),count:0};if(this.now()-rate.at>=3600000){rate.at=this.now();rate.count=0;}if(++rate.count>POLICY.inboundPerHour)throw failure('SESSION_RATE','Превышен предел новых сессий');this.store.put(key,rate);
      }
      const i=this.store.get('identity'),r=olm({op:'decrypt',account:i.account,session:existing,curve:p.curve,message:envelope.body});
      let payload;try{payload=JSON.parse(r.text);}catch{throw failure('INVALID_ENVELOPE','Неверное содержимое конверта');}
      if(r.id!==envelope.sid||JSON.stringify(payload.header)!==JSON.stringify(header(envelope))||payload.from!==p.user||payload.to!==binding.user||payload.identity!==p.identity||payload.recipientIdentity!==me.identity||!p.chats.includes(payload.chat))throw failure('ENVELOPE_BINDING','Поля сообщения не соответствуют проверенным участникам');
      if(lease&&(payload.invitation!==lease.nonce||payload.chat!==lease.chat))throw failure('ENVELOPE_BINDING','Сообщение не связано с приглашением');
      if(p.accountScope&&payload.chat===require('./device-links.cjs').selfChat(p.user))this.links.authorize(p,payload,envelope.kind);else this.communities.sessions.authorize(p,payload,envelope.kind);if(payload.account)this.accountDelivery.validate(p,payload,envelope);
      // No key mutation is durable until all authenticated fields are checked.
      if(r.account){i.account=r.account;this.store.put('identity',i);if(lease)this.store.remove('issued:'+lease.key);}this.saveSession(p,r);
      let result;
      if(envelope.kind==='signal'){
        result=this.signaling.receive(p,payload,envelope);
      }else if(envelope.kind==='text'){
        this.devices.requireActive();
        if(typeof payload.text!=='string'||!payload.text.trim()||payload.text.length>(require('./account-files.cjs').fileControl(payload)?96000:16000)||!Number.isSafeInteger(payload.created)||payload.created<0)throw failure('INVALID_MESSAGE','Недопустимый текст');
        this.lifetime(payload.created);if(storage&&storage.created!==payload.created)throw failure('ENVELOPE_BINDING','Время хранения не связано с шифротекстом');
        if(payload.group)this.groups.incoming(payload.group,p,envelope);
        const inboxKey='in:'+p.device+':'+envelope.id,old=this.store.get(inboxKey),digest=hash(payload);
        if(old&&old.digest!==digest)throw failure('ID_CONFLICT','Повтор ID с другим содержимым отклонён');
        let ack=old?.ack;
        if(!ack){
          this.quota('in:',POLICY.receipts);
          const ackPayload={header:{...header(envelope),from:me.device,to:p.device,kind:'ack'},from:binding.user,to:p.user,identity:me.identity,recipientIdentity:p.identity,chat:payload.chat,digest};
          ack=this.encrypt(p,{id:r.id,session:r.session},ackPayload);
          const message=payload.account?this.accountDelivery.incoming(p,payload,envelope):this.present({id:envelope.id,user:p.user,peer:binding.user,chat:payload.chat,created:payload.created,payload:{text:payload.text},_group:payload.group},p.name);if(message)this.saveHistory(message);this.store.put(inboxKey,{digest,ack,created:payload.created,fileControl:require('./account-files.cjs').fileControl(payload)});
        }
        if(!payload.account||payload.account.purpose==='message')this.communities.incoming(payload.text,p);result={ack};
      }else{
        const out=this.store.get('out:'+envelope.id);
        if(!out||out.peer!==p.device||out.digest!==payload.digest||out.row.chat!==payload.chat)throw failure('INVALID_ACK','Подтверждение не соответствует отправленному сообщению');
        this.lifetime(out.row.created);if(out.cancelled)throw failure('MESSAGE_CANCELLED','Подтверждение отменённой отправки');out.delivered=true;this.store.put('out:'+envelope.id,out);this.store.remove('pending:'+envelope.id);if(!out.row._group&&!out.row._account)this.saveHistory(this.present(out.row));result={delivered:envelope.id};
      }
      const expires=envelope.kind==='signal'?payload.signal.expires:(envelope.kind==='text'?payload.created:this.store.get('out:'+envelope.id).row.created)+POLICY.messageMs;this.store.put('wire:'+wire,{result,expires,fileControl:require('./account-files.cjs').fileControl(envelope.kind==='text'?payload:this.store.get('out:'+envelope.id)?.row)});this.storageObligation(envelope,result,storage);this.fault('before-receive-commit');return result;
    });
    this.fault('after-receive-commit');return result;
  }
  storageGrants(node,known=new Set()){return this.store.transaction(()=>{
    const owner=this.identity.public().device,grants=[],devices=new Set();
    const candidates=[...this.store.list('trust:'),...this.communities.sessions.peers(),...this.links.storagePeers()];
    // Invitation cards are not trust records. Resolve them through the verified
    // root and its current certificate before granting offline storage access.
    for(const card of this.store.list('device-peer:')){
      try{candidates.push(this.links.route(card.user,card.chat,card.device));}
      catch(e){if(!['DEVICE_REVOKED','DEVICE_CERTIFICATE','UNVERIFIED_PEER','PEER_KEY_MISMATCH'].includes(e.code))throw e;}
    }
    for(const p of candidates){
      if(!p.verified||p.blocked||devices.has(p.device))continue;
      const registry=this.links.registry(p.user);
      if(registry&&!registry.devices.some(d=>d.device===p.device&&d.status==='active'))continue;
      devices.add(p.device);const active=this.store.get('active:'+p.device);
      for(const r of this.store.entries('session:'+p.device+':')){
        const sid=r.key.split(':').at(-1),key='storage-session:'+p.device+':'+sid;let lease=this.store.get(key);
        if(sid===active&&(!lease||lease.expires<this.now()+SP.TTL+POLICY.skewMs)){lease={expires:this.now()+POLICY.messageMs};this.store.put(key,lease);}
        if(!lease||lease.expires<=this.now()||known.has(p.device+':'+sid+':'+lease.expires))continue;
        const grant={owner,peer:p.device,sid,expires:lease.expires};grants.push({op:'grant',grant,signature:this.identity.sign(SP.grantText(node,grant))});
      }
    }
    return grants;
  });}
  storageObligation(e,result,item){if(!item)return;if(item.digest!==SP.digest(e)||item.expires!==item.created+SP.TTL||item.expires<=this.now())throw failure('STORAGE_EXPIRED','Неверный срок или хеш записи узла');if(result.delivered&&this.store.get('out:'+e.id)?.row.created!==item.created)throw failure('ENVELOPE_BINDING','Время ACK не соответствует сообщению');if(result.ack){const incoming=this.store.get('in:'+e.from+':'+e.id);if(incoming?.created!==item.created)throw failure('ENVELOPE_BINDING','Время хранения не соответствует сообщению');this.store.put('storage-ack:'+item.node+':'+e.from+':'+e.id,{node:item.node,envelope:result.ack,textDigest:item.digest,created:item.created,expires:item.expires});}}
  receiveStored(node,item){return this.receive(SP.wire(item.envelope),{...item,node});}
  storeReceipt(node,receipt){const crypto=require('node:crypto');return this.store.transaction(()=>{const out=this.store.get('out:'+receipt.id),e=out?.envelope;if(!e||receipt.v!==1||receipt.node!==node.id||receipt.from!==e.from||receipt.to!==e.to||receipt.sid!==e.sid||receipt.kind!=='text'||receipt.digest!==SP.digest(e)||receipt.created!==out.row.created||receipt.expires!==out.row.created+SP.TTL||receipt.expires<=this.now()||!crypto.verify('sha256',Buffer.from(SP.receiptText(receipt)),new crypto.X509Certificate(node.cert).publicKey,Buffer.from(receipt.signature||'','base64')))throw failure('STORAGE_RECEIPT','Подтверждение хранения не прошло проверку');out.storage={...(out.storage||{}),[node.id]:receipt};this.store.put('out:'+e.id,out);return out;});}
  storageState(id,nodes){const out=this.store.get('out:'+id);return {copies:Object.values(out?.storage||{}).filter(r=>nodes.some(n=>n.id===r.node)&&r.expires>this.now()).length,expires:out?.row.created+SP.TTL};}
  receipt(id){return this.store.get('out:'+id)?.delivered===true;}
  present(row,name){const id=row._group?.logicalId||row.id;return {id:'p2p-'+row.user+'-'+id,client_id:id,chat_id:row._group?.chat||row.chat,sender:row.user,sender_name:name||this.store.get('binding')?.name||'Собеседник',text:row.payload.text,...(require('./attachment-transfers.cjs').AttachmentTransfers.import(this,row.payload.text)||{}),created:row.created,seq:0,reactions:[],votes:[],transport:'p2p',delivery:'delivered',e2ee:'olm-v1',...(row._group?{group:row._group}:{})};}
  history(chat){const rows=this.store.entries('history:').sort((a,b)=>a.value.created-b.value.created);if(rows.length>POLICY.history)this.store.transaction(()=>{for(const r of rows.slice(0,rows.length-POLICY.history))this.store.remove(r.key);});return rows.slice(-POLICY.history).map(r=>r.value).filter(m=>m.chat_id===chat);}
  close(){this.store.close();}
}
module.exports={EncryptedPeer,header};
