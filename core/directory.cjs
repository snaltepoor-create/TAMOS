// JavaScript, core/directory.cjs, authenticated discovery includes only real accounts and public communities.
'use strict';
function attach({db,q,one,run,json,fail,publicUser,support,changed,chatInfo,member,joinGroup,joinChannel}){
 db.function('tamos_casefold',{deterministic:true},value=>String(value??'').normalize('NFKC').toLowerCase());
 function route(req,res,url,user,b){
  if(url.pathname==='/api/directory'&&req.method==='GET'){
   const term=String(url.searchParams.get('q')||'').trim().replace(/^@/,'').normalize('NFKC').toLowerCase().slice(0,64),filter=url.searchParams.get('type')||'all';
   if(!['all','contacts','people','bots','groups','channels'].includes(filter))fail(400,'Неизвестная категория поиска');
   if(url.searchParams.get('exact')==='1'){
    const claim=one('SELECT kind,owner_id FROM username_claims WHERE username=?',term);
    let item;
    if(claim?.kind==='user'&&!['groups','channels'].includes(filter)){
     const profile=one("SELECT * FROM users WHERE id=? AND account_type!='system' AND public_username=? COLLATE NOCASE",claim.owner_id,term);
     if(profile){
      const contact=!!one('SELECT 1 FROM contacts WHERE user_id=? AND contact_id=?',user.id,profile.id),type=profile.account_type==='bot'?'bot':'user';
      if((profile.id!==user.id||contact)&&(filter==='all'||filter==='contacts'&&contact||filter==='people'&&type==='user'||filter==='bots'&&type==='bot')){
       item={...publicUser(profile,user.id),type,contact};
      }
     }
    }
    if(claim?.kind==='channel'&&['all','groups','channels'].includes(filter)){
     const c=one("SELECT c.id,c.kind,c.title,c.owner,p.avatar,p.description,p.slug FROM chats c JOIN chat_profiles p ON p.chat_id=c.id WHERE c.id=? AND c.kind IN ('group','channel') AND p.visibility='public' AND p.slug=? COLLATE NOCASE AND NOT EXISTS(SELECT 1 FROM group_settings gs WHERE gs.chat_id=c.id AND gs.deleted_at>0)",claim.owner_id,term);
     if(c&&(filter==='all'||c.kind===(filter==='groups'?'group':'channel')))item={...c,type:c.kind,joined:!!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',c.id,user.id),verification:support.verification(c.id)};
    }
    json(res,{query:term,items:item?[item]:[]});return true;
   }
   // SQLite restricts public usernames to ASCII. Names still use the Unicode fold.
   const contacts=q("SELECT u.* FROM contacts c JOIN users u ON u.id=c.contact_id WHERE c.user_id=? AND u.account_type!='system' AND (?='' OR instr(tamos_casefold(u.name),?)>0 OR instr(lower(coalesce(u.public_username,'')),?)>0) ORDER BY u.name LIMIT 50",user.id,term,term,term).map(u=>({...publicUser(u,user.id),type:u.account_type==='bot'?'bot':'user',contact:true}));
   const knownContacts=new Set(contacts.map(c=>c.id));
   const people=term.length>=2&&!['groups','channels','contacts'].includes(filter)?q("SELECT * FROM users WHERE id!=? AND account_type!='system' AND public_username IS NOT NULL AND (instr(lower(public_username),?)>0 OR instr(tamos_casefold(name),?)>0) ORDER BY (public_username=? COLLATE NOCASE) DESC,public_username LIMIT 50",user.id,term,term,term).map(u=>({...publicUser(u,user.id),type:u.account_type==='bot'?'bot':'user',contact:knownContacts.has(u.id)})):[];
   const communities=term.length>=2&&['all','groups','channels'].includes(filter)?q("SELECT c.id,c.kind,c.title,c.owner,p.avatar,p.description,p.slug FROM chats c JOIN chat_profiles p ON p.chat_id=c.id WHERE c.kind IN ('group','channel') AND p.visibility='public' AND p.slug IS NOT NULL AND NOT EXISTS(SELECT 1 FROM group_settings gs WHERE gs.chat_id=c.id AND gs.deleted_at>0) AND (instr(tamos_casefold(p.slug),?)>0 OR instr(tamos_casefold(c.title),?)>0) ORDER BY tamos_casefold(p.slug)=? DESC,c.title LIMIT 50",term,term,term).filter(c=>filter==='all'||c.kind===(filter==='groups'?'group':'channel')).map(c=>({...c,type:c.kind,joined:!!one('SELECT 1 FROM members WHERE chat_id=? AND user_id=?',c.id,user.id),verification:support.verification(c.id)})):[];
   const rows=new Map();for(const item of [...contacts,...people])if(filter==='all'||filter==='contacts'&&item.contact||filter==='people'&&item.type==='user'||filter==='bots'&&item.type==='bot')rows.set(item.id,item);
   json(res,{query:term,items:[...rows.values(),...communities]});return true;
  }
   if(url.pathname==='/api/communities/join'&&req.method==='POST'){
   const c=one("SELECT c.* FROM chats c JOIN chat_profiles p ON p.chat_id=c.id WHERE c.id=? AND c.kind IN ('group','channel') AND p.visibility='public' AND p.slug IS NOT NULL",b.id);if(!c)fail(404,'Открытая группа или канал не найдены');if(c.kind==='group')joinGroup(c.id,user.id);else joinChannel(c.id,user.id);changed(c.id);json(res,chatInfo(member(c.id,user.id),user.id));return true;
  }
  return false;
 }
 return {route};
}
module.exports={attach};
