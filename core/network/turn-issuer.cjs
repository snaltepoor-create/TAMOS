'use strict';
const crypto=require('node:crypto'),{validate}=require('./ice.cjs');
// Infrastructure secret never crosses WSS. Admission is checked by relay-v2
// before every request. Coturn REST credentials expire in ten minutes.
function issuer({secret,urls,ttlSeconds=600},now=Date.now){
 if(typeof secret!=='string'||secret.length<32||secret.length>512||!Number.isInteger(ttlSeconds)||ttlSeconds<120||ttlSeconds>3600)throw Error('Invalid infrastructure TURN configuration');
 validate({version:1,testOnly:true,iceTransportPolicy:'relay',iceServers:[{urls,username:'validation',credential:'validation',expires:now()+ttlSeconds*1000}]},now());
 const cache=new Map();
 return actor=>{if(!/^d-[a-f0-9]{64}$/.test(actor?.device||''))throw Error('TURN admission');const at=now(),previous=cache.get(actor.device);if(previous&&previous.expires>at+60000)return previous.value;for(const [id,v]of cache)if(v.expires<=at)cache.delete(id);if(cache.size>=128)throw Error('TURN quota');const expires=Math.floor(at/1000)+ttlSeconds,username=expires+':'+actor.device,credential=crypto.createHmac('sha1',secret).update(username).digest('base64'),value={version:1,testOnly:true,iceTransportPolicy:'all',iceServers:[{urls,username,credential,expires:expires*1000}]};cache.set(actor.device,{expires:expires*1000,value});return value;};
}
module.exports={issuer};
