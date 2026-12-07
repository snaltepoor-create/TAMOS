"use strict";
const crypto=require('node:crypto');
const PREFIX='@sfera-attachment-v1:',CHUNK=65536,MAX=32*1024*1024,TTL=7*86400000;
const fail=code=>Object.assign(Error(code),{code}),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function validate(d){
 const fields=['v','id','name','mime','size','chunks','chunk','nonce','key','token','sha256','caption','presentation','voice','duration','created','expires'];
 if(!d||Object.keys(d).some(k=>!fields.includes(k))||d.v!==1||!/^b-[a-f0-9]{64}$/.test(d.id)||!Number.isInteger(d.size)||d.size<0||d.size>MAX||d.chunk!==CHUNK||d.chunks!==Math.max(1,Math.ceil(d.size/CHUNK))||!Number.isSafeInteger(d.created)||d.expires!==d.created+TTL||typeof d.name!=='string'||d.name.length>200||!d.name||typeof d.mime!=='string'||d.mime.length>100||typeof d.caption!=='string'||d.caption.length>8000||typeof d.voice!=='boolean'||!['media','document'].includes(d.presentation)||d.duration!==null&&(!Number.isFinite(d.duration)||d.duration<0||d.duration>86400))throw fail('BLOB_FORMAT');
 if(typeof d.id!=='string')throw fail('BLOB_FORMAT');for(const k of['key','token','sha256'])if(typeof d[k]!=='string'||!/^[a-f0-9]{64}$/.test(d[k]))throw fail('BLOB_FORMAT');if(typeof d.nonce!=='string'||!/^[a-f0-9]{16}$/.test(d.nonce))throw fail('BLOB_FORMAT');return d;
}
function create(v){if(!v||!Number.isInteger(v.size)||v.size<0||v.size>MAX)throw fail('BLOB_SIZE');const created=Date.now();return validate({v:1,id:'b-'+crypto.randomBytes(32).toString('hex'),name:v.name,mime:v.mime||'application/octet-stream',size:v.size,chunks:Math.max(1,Math.ceil(v.size/CHUNK)),chunk:CHUNK,nonce:crypto.randomBytes(8).toString('hex'),key:crypto.randomBytes(32).toString('hex'),token:crypto.randomBytes(32).toString('hex'),sha256:'0'.repeat(64),caption:v.caption||'',presentation:v.presentation||'media',voice:v.voice===true,duration:v.duration??null,created,expires:created+TTL});}
function length(d,i){if(!Number.isInteger(i)||i<0||i>=d.chunks)throw fail('BLOB_INDEX');return Math.min(CHUNK,Math.max(0,d.size-i*CHUNK));}
function nonce(d,i){length(d,i);const n=Buffer.alloc(12);Buffer.from(d.nonce,'hex').copy(n);n.writeUInt32BE(i,8);return n;}
const aad=(d,i)=>Buffer.from(JSON.stringify(['sfera-attachment-v1',d.id,i,d.chunks,d.size,d.chunk]));
function encrypt(d,i,b){if(b.length!==length(d,i))throw fail('BLOB_SIZE');const c=crypto.createCipheriv('aes-256-gcm',Buffer.from(d.key,'hex'),nonce(d,i));c.setAAD(aad(d,i));return Buffer.concat([c.update(b),c.final(),c.getAuthTag()]);}
function decrypt(d,i,b){if(b.length!==length(d,i)+16)throw fail('BLOB_INTEGRITY');try{const c=crypto.createDecipheriv('aes-256-gcm',Buffer.from(d.key,'hex'),nonce(d,i));c.setAAD(aad(d,i));c.setAuthTag(b.subarray(-16));return Buffer.concat([c.update(b.subarray(0,-16)),c.final()]);}catch{throw fail('BLOB_INTEGRITY');}}
function parse(text){if(typeof text!=='string'||!text.startsWith(PREFIX))return null;try{return validate(JSON.parse(text.slice(PREFIX.length)));}catch{throw fail('BLOB_FORMAT');}}
function publicFile(d){return {id:d.id,name:d.name,mime:d.mime,size:d.size,sha256:d.sha256,presentation:d.presentation,voice:d.voice,duration:d.duration,kind:d.presentation==='document'?'document':d.voice?'voice':d.mime.startsWith('audio/')?'music':d.mime.split('/')[0],p2p:true};}
module.exports={PREFIX,CHUNK,MAX,TTL,fail,sha,validate,create,length,encrypt,decrypt,parse,publicFile};
