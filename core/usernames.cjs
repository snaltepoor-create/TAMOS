// JavaScript, core/usernames.cjs, server-authoritative public username registry.
'use strict';
const pattern=/^[a-z][a-z0-9_]{3,30}[a-z0-9]$/i;
const rules='Никнейм: 5–32 латинские буквы, цифры или _. Начните с буквы, закончите буквой или цифрой.';
function normalize(value){return typeof value==='string'?value.trim().replace(/^@/,''):value;}
function valid(value){return typeof value==='string'&&pattern.test(value);}
function attach({one,q,fail}){
 function check(value,owner){const username=normalize(value);if(!valid(username))return {username:typeof username==='string'?username:'',valid:false,available:false,error:rules};const claim=one('SELECT kind,owner_id FROM username_claims WHERE username=?',username);return {username,valid:true,available:!claim||(claim.kind==='user'&&claim.owner_id===owner)};}
 function assign(value,owner){const username=normalize(value);if(username===''||username===null)return null;const result=check(value,owner);if(!result.valid)fail(400,rules);if(!result.available)fail(409,'Этот никнейм уже занят');return username;}
 function search(value){const raw=String(value||'').trim(),search=raw.replace(/^@/,'').trim().slice(0,60).toLowerCase();if(search.length<2)return [];
  return q(`SELECT * FROM users WHERE public_username IS NOT NULL AND
   (instr(lower(public_username),?)>0 OR (?=0 AND instr(lower(name),?)>0))
   ORDER BY CASE WHEN lower(public_username)=? THEN 0 WHEN instr(lower(public_username),?)=1 THEN 1 ELSE 2 END,lower(public_username) LIMIT 30`,search,Number(raw.startsWith('@')),search,search,search);
 }
 return {check,assign,search};
}
module.exports={attach,normalize,valid,rules};
