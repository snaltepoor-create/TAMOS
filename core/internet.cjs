'use strict';
const crypto=require('node:crypto'),net=require('node:net');
const origin=process.env.SFERA_PUBLIC_ORIGIN||'';
const originAliases=(process.env.SFERA_PUBLIC_ORIGIN_ALIASES||'').split(',').map(value=>value.trim()).filter(Boolean);
if(process.env.SFERA_INTERNET==='1'&&!origin)throw Error('SFERA_PUBLIC_ORIGIN is required in the internet container');
if(origin){const u=new URL(origin);if(u.protocol!=='https:'||u.origin!==origin)throw Error('SFERA_PUBLIC_ORIGIN must be an HTTPS origin without trailing slash');for(const key of ['SFERA_ADMIN_KEY','SFERA_PROXY_KEY'])if((process.env[key]||'').length<32)throw Error(key+' must contain at least 32 characters');}
if(originAliases.length&&!origin)throw Error('SFERA_PUBLIC_ORIGIN_ALIASES requires SFERA_PUBLIC_ORIGIN');
if(originAliases.length>8)throw Error('SFERA_PUBLIC_ORIGIN_ALIASES supports at most 8 exact origins');
for(const alias of originAliases){const u=new URL(alias);if(u.protocol!=='https:'||u.origin!==alias||u.hostname.includes('*'))throw Error('SFERA_PUBLIC_ORIGIN_ALIASES must contain exact HTTPS origins without trailing slash');}
const trustedOrigins=new Set([origin,...originAliases]);
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function checkOrigin(req){if(origin&&req.headers.origin&&!trustedOrigins.has(req.headers.origin))throw Object.assign(Error('Недоверенный источник запроса'),{status:403});}
function cors(req,res){const value=req.headers.origin;if(!value||!trustedOrigins.has(value))return;res.setHeader('Access-Control-Allow-Origin',value);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Methods','GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type,X-Device-Name,X-Sfera-Device,X-Tamos-Device,X-File-Name,Range,X-Upload-Offset,X-Upload-Id');res.setHeader('Access-Control-Expose-Headers','Content-Length,Content-Range,X-Content-SHA256');}
function clientIP(req){const ip=req.headers['x-sfera-client-ip'];return equal(req.headers['x-sfera-proxy-key'],process.env.SFERA_PROXY_KEY)&&typeof ip==='string'&&net.isIP(ip)?ip:req.socket.remoteAddress;}
function registrationOpen(){return !origin||process.env.SFERA_SELF_REGISTRATION==='1';}
function authorizeRegistration(req){if(!registrationOpen()&&!equal(req.headers['x-sfera-admin-key'],process.env.SFERA_ADMIN_KEY))throw Object.assign(Error('Регистрация закрыта. Получите аккаунт у администратора сервера.'),{status:403});}
function iceServers(uid){const secret=process.env.SFERA_TURN_SECRET,host=process.env.SFERA_TURN_HOST;if(!secret||!host)return JSON.parse(process.env.SFERA_ICE_SERVERS||'[]');const port=Number(process.env.SFERA_TURN_PORT||3478);if(secret.length<32||!/^[a-zA-Z0-9.-]+$/.test(host)||!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid TURN configuration');const username=Math.floor(Date.now()/1000+3600)+':'+uid;return [{urls:['stun:'+host+':'+port]},{urls:['turn:'+host+':'+port+'?transport=udp','turn:'+host+':'+port+'?transport=tcp'],username,credential:crypto.createHmac('sha1',secret).update(username).digest('base64')}];}
module.exports={cors,checkOrigin,clientIP,authorizeRegistration,registrationOpen,iceServers};
