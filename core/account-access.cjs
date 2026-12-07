'use strict';
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const words=fs.readFileSync(path.join(__dirname,'data/recovery-words.txt'),'utf8').trim().split(/\s+/);if(words.length!==2048||new Set(words).size!==2048)throw Error('Recovery dictionary invalid');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),normalize=x=>String(x||'').trim().toLowerCase().split(/\s+/).join(' ');
function phrase(){return Array.from({length:24},()=>words[crypto.randomInt(words.length)]).join(' ');}
function attach({db,q,one,run,fail,json,body,scrypt,limited,issue,revoke,clientIP,securityEvents}){
 function device(req,res){if(req.sferaDevice)return req.sferaDevice;const nativeToken=req.headers['x-tamos-device'];if(typeof nativeToken==='string'&&/^[a-f0-9]{64}$/.test(nativeToken)){const nativeId=hash(nativeToken);run('INSERT OR IGNORE INTO recognized_devices VALUES(?,?)',nativeId,Date.now());req.sferaDevice=nativeId;return nativeId;}const token=typeof nativeToken==='string'&&/^[a-f0-9]{64}$/.test(nativeToken)?nativeToken:String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('sfera_device='))?.slice(13);let id=token&&/^[a-f0-9]{64}$/.test(token)?hash(token):null;if(!id||!one('SELECT 1 FROM recognized_devices WHERE hash=?',id)){const raw=crypto.randomBytes(32).toString('hex');id=hash(raw);run('INSERT INTO recognized_devices VALUES(?,?)',id,Date.now());res.setHeader('Set-Cookie','sfera_device='+raw+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000'+(req.socket.encrypted||req.headers['x-forwarded-proto']==='https'?'; Secure':''));}req.sferaDevice=id;return id;}
 function registrationStatus(d){const registered=one('SELECT count(*) n FROM device_registrations WHERE device_hash=?',d).n;return {limit:3,registered,remaining:Math.max(0,3-registered),deviceScope:'recognized-installation',recoveryWords:24};}
 function requireRegistrationSlot(d){if(!registrationStatus(d).remaining)fail(403,'На этом распознанном устройстве уже создано три аккаунта');}
 function registration(uid,d){requireRegistrationSlot(d);run('INSERT INTO device_registrations VALUES(?,?)',d,uid);trust(uid,d);}
 function trust(uid,d){run('INSERT OR IGNORE INTO trusted_devices VALUES(?,?)',uid,d);}
 function login(user,d,req){
  const trusted=!!one('SELECT 1 FROM trusted_devices WHERE user_id=? AND device_hash=?',user.id,d),recovery=!!one('SELECT 1 FROM recovery_keys WHERE user_id=? AND active_hash IS NOT NULL',user.id);
  if(!recovery||trusted){req.newDevice=!trusted;const known=one("SELECT os FROM sessions WHERE user_id=? AND device_hash=? AND os!='' ORDER BY created DESC LIMIT 1",user.id,d);req.unusualDevice=trusted&&known&&known.os!==securityEvents.describe(req).os;trust(user.id,d);return null;}
  limited('device-login:'+user.id,6,600000);run('DELETE FROM login_challenges WHERE expires<?',Date.now());
  const existing=one("SELECT id,expires FROM login_challenges WHERE user_id=? AND device_hash=? AND status IN ('pending','approved') AND attempts<5 ORDER BY expires DESC LIMIT 1",user.id,d);if(existing)return {pending:true,challenge:existing.id,expires:existing.expires};
  const id=crypto.randomUUID(),code=String(crypto.randomInt(100000000)).padStart(8,'0'),expires=Date.now()+300000,meta=securityEvents.describe(req);
  run('INSERT INTO login_challenges(id,user_id,device_hash,code,expires,device_name) VALUES(?,?,?,?,?,?)',id,user.id,d,code,expires,meta.device+' · '+meta.os);
  securityEvents.event(user.id,'login_request',id,meta);return {pending:true,challenge:id,expires};
 }
 async function password(user,value){limited('password-check:'+user.id,10,600000);const [salt,saved]=user.password.split(':');if(typeof value!=='string'||value.length>128)fail(400,'Введите пароль');const check=await scrypt(value,salt,64);if(!crypto.timingSafeEqual(check,Buffer.from(saved,'hex')))fail(403,'Неверный текущий пароль');if(!one('SELECT 1 FROM sessions WHERE hash=? AND user_id=? AND expires>?',user.session_hash,user.id,Date.now())||one('SELECT password FROM users WHERE id=?',user.id)?.password!==user.password)fail(401,'Сеанс изменился. Повторите вход');}
 function consume(c,d,req){
  db.exec('BEGIN IMMEDIATE');let result;try{
   if(!run("UPDATE login_challenges SET status='consumed',decided_at=COALESCE(decided_at,?) WHERE id=? AND device_hash=? AND status=? AND expires>? AND attempts<=5",Date.now(),c.id,d,c.status,Date.now()).changes)fail(403,'Запрос уже использован или истёк');
   trust(c.user_id,d);req.newDevice=true;req.securityRequest=c.id;result=issue(one('SELECT * FROM users WHERE id=?',c.user_id),req);db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}return result;
 }
 async function publicRoute(req,res,url){
  if(!['/api/access/verify','/api/access/recover','/api/access/status'].includes(url.pathname))return false;
  if(req.method!=='POST')fail(405,'Нужен POST');const d=device(req,res),poll=url.pathname.endsWith('/status');limited((poll?'access-status:':'access:')+(poll?d:clientIP(req)),poll?240:20,600000);
  let b;try{b=JSON.parse((await body(req,8192)).toString());}catch(e){if(e.status)throw e;fail(400,'Некорректный запрос');}if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Нужен объект JSON');
  if(poll||url.pathname.endsWith('/verify')){
   if(typeof b.challenge!=='string'||!/^[a-f0-9-]{36}$/.test(b.challenge))fail(400,'Неверный запрос входа');
   const c=one('SELECT * FROM login_challenges WHERE id=? AND device_hash=?',b.challenge,d);
   if(poll){if(!c||c.expires<=Date.now()||c.attempts>=5||c.status==='consumed'){json(res,{status:'expired'});return true;}if(c.status!=='approved'){json(res,{status:c.status});return true;}json(res,{status:'approved',...consume(c,d,req)});return true;}
   if(!c||c.expires<=Date.now()||c.attempts>=5||!['pending','approved'].includes(c.status))fail(403,'Код истёк. Повторите вход');
   run('UPDATE login_challenges SET attempts=attempts+1 WHERE id=?',c.id);
   if(typeof b.code!=='string'||!/^\d{8}$/.test(b.code)||!crypto.timingSafeEqual(Buffer.from(c.code),Buffer.from(b.code)))fail(403,'Неверный код');
   json(res,consume(c,d,req));return true;
  }
  const user=one('SELECT * FROM users WHERE username=?',String(b.username||'').toLowerCase()),recovery=one('SELECT active_hash FROM recovery_keys WHERE user_id=?',user?.id||''),provided=normalize(b.phrase);
  if(!user||!recovery?.active_hash||provided.split(' ').length!==24||!crypto.timingSafeEqual(Buffer.from(hash(provided)),Buffer.from(recovery.active_hash)))fail(403,'Не удалось восстановить аккаунт. Проверьте логин и фразу');
  if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail(400,'Новый пароль: 8–128 символов');
  const salt=crypto.randomBytes(16).toString('hex'),key=await scrypt(b.password,salt,64);db.exec('BEGIN');let result;
  try{if(one('SELECT active_hash FROM recovery_keys WHERE user_id=?',user.id)?.active_hash!==recovery.active_hash)fail(403,'Фраза была изменена. Повторите восстановление');run('UPDATE users SET password=? WHERE id=?',salt+':'+key.toString('hex'),user.id);run('DELETE FROM trusted_devices WHERE user_id=?',user.id);run('DELETE FROM login_challenges WHERE user_id=?',user.id);for(const s of q('SELECT hash FROM sessions WHERE user_id=?',user.id))revoke(s.hash);trust(user.id,d);result=issue(user,req);securityEvents.event(user.id,'recovery_completed',crypto.randomUUID(),securityEvents.describe(req));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}json(res,result);return true;
 }
 async function route(req,res,url,user,b){
  if(!url.pathname.startsWith('/api/security/'))return false;const d=device(req,res),p=url.pathname;
  if(p==='/api/security/status'&&req.method==='GET'){json(res,{recovery:!!one('SELECT 1 FROM recovery_keys WHERE user_id=? AND active_hash IS NOT NULL',user.id)});return true;}
  if(p==='/api/security/recovery'&&req.method==='POST'){limited('recovery:'+user.id,5,3600000);await password(user,b.password);const value=phrase();run('INSERT INTO recovery_keys(user_id,pending_hash) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET pending_hash=excluded.pending_hash',user.id,hash(value));json(res,{phrase:value});return true;}
  if(p==='/api/security/recovery/confirm'&&req.method==='POST'){const row=one('SELECT pending_hash FROM recovery_keys WHERE user_id=?',user.id);if(!row?.pending_hash||hash(normalize(b.phrase))!==row.pending_hash)fail(400,'Повторите создание фразы');run('UPDATE recovery_keys SET active_hash=pending_hash,pending_hash=NULL WHERE user_id=?',user.id);trust(user.id,d);securityEvents.event(user.id,'recovery_enabled',crypto.randomUUID(),securityEvents.describe(req));json(res,{ok:true});return true;}
  if(p==='/api/security/password'&&req.method==='POST'){
   await password(user,b.current);if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail(400,'Новый пароль: 8–128 символов');const salt=crypto.randomBytes(16).toString('hex'),key=await scrypt(b.password,salt,64);
   if(one('SELECT password FROM users WHERE id=?',user.id)?.password!==user.password||!one('SELECT 1 FROM sessions WHERE hash=? AND expires>?',user.session_hash,Date.now()))fail(401,'Сеанс изменился. Повторите вход');
   db.exec('BEGIN');try{run('UPDATE users SET password=? WHERE id=?',salt+':'+key.toString('hex'),user.id);for(const s of q('SELECT hash FROM sessions WHERE user_id=? AND hash!=?',user.id,user.session_hash))revoke(s.hash);run('DELETE FROM login_challenges WHERE user_id=?',user.id);run('DELETE FROM trusted_devices WHERE user_id=? AND device_hash!=?',user.id,d);trust(user.id,d);securityEvents.event(user.id,'password_changed',crypto.randomUUID(),securityEvents.describe(req));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}json(res,{ok:true});return true;
  }
  fail(404,'Действие не найдено');
 }
 return {device,registration,registrationStatus,requireRegistrationSlot,login,publicRoute,route};
}
module.exports={attach,phrase};
