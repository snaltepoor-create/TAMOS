'use strict';
function attach({q,one,run,member,json,fail,notifyUser}) {
  function route(req,res,url,user,b) {
    if(url.pathname==='/api/drafts'&&req.method==='GET') {
      json(res,q('SELECT d.chat_id,d.text,d.revision,d.updated FROM chat_drafts d JOIN members m ON m.chat_id=d.chat_id AND m.user_id=d.user_id WHERE d.user_id=?',user.id));return true;
    }
    const match=url.pathname.match(/^\/api\/drafts\/([a-f0-9-]{36})$/);
    if(!match||req.method!=='PUT')return false;
    const cid=match[1];member(cid,user.id);
    if(typeof b.text!=='string'||b.text.length>10000||!Number.isSafeInteger(b.revision)||b.revision<0)fail(400,'Некорректный черновик');
    const old=one('SELECT chat_id,text,revision,updated FROM chat_drafts WHERE user_id=? AND chat_id=?',user.id,cid)||{chat_id:cid,text:'',revision:0,updated:0};
    if(old.revision!==b.revision){json(res,{error:'Черновик изменён на другом устройстве',current:old},409);return true;}
    if(old.text===b.text){json(res,old);return true;}
    const next={chat_id:cid,text:b.text,revision:old.revision+1,updated:Date.now()};
    run('INSERT INTO chat_drafts(user_id,chat_id,text,revision,updated) VALUES(?,?,?,?,?) ON CONFLICT(user_id,chat_id) DO UPDATE SET text=excluded.text,revision=excluded.revision,updated=excluded.updated',user.id,cid,next.text,next.revision,next.updated);
    notifyUser(user.id,{type:'draft',draft:next});json(res,next);return true;
  }
  return {route};
}
module.exports={attach};
