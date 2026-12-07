// JavaScript, public/locales-engine.js, bundled UI catalogues; user-authored content is never scanned or translated.
'use strict';
window.sferaLocale=(()=>{
 const data=window.SferaLocaleData||{languages:[{code:'ru',name:'Русский'}],dictionaries:{},contexts:{}},languages=data.languages;
 let nativeCode;try{nativeCode=window.SferaAndroid?.language?.()||window.sfera?.languageCode?.();}catch{}let code=localStorage.getItem('sfera.language')||nativeCode||'ru';if(!languages.some(l=>l.code===code))code='ru';
 if(data.code&&data.code!==code)code=data.code;
 const dictionary=()=>data.dictionary||data.dictionaries?.[code]||{},context=()=>data.context||data.contexts?.[code]||{};
 const rows=languages.map(l=>[l.code,l.name]),sources=new Set(Object.keys(data.dictionaries?.ru||dictionary()).concat(data.missingSources||[]));
 for(const extra of data.extraSources||[])sources.delete(extra);
 function format(value,args){return value.replace(/SFERIUM|Sferium|Сферой|Сферы|Сферу|Сфере|Сфера|СФЕРА|сферы|сферу|сфере|сфера|\bSfera\b|\bSphere\b/g,'TAMOS').replace(/\{p(\d+)\}/g,(_m,n)=>String(args[Number(n)]??''));}
 function translate(source,...args){return format(code==='ru'?source:dictionary()[source]??source,args);}
 function contextual(id,source,...args){return format(context()[id]??(code==='ru'?source:dictionary()[source]??source),args);}
 function contactsCount(count){const category=new Intl.PluralRules(code).select(count),rows=context(),pattern=rows['contacts.count.'+category]||rows['contacts.count.other']||'{p0} контактов';return format(pattern,[new Intl.NumberFormat(code).format(count)]);}
 let templates;const buildTemplates=()=>[...sources].filter(s=>s.includes('{p')&&!s.includes('<')).map(source=>{let cursor=0,pattern='^',indexes=[];for(const match of source.matchAll(/\{p(\d+)\}/g)){pattern+=source.slice(cursor,match.index).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([\\s\\S]*?)';indexes.push(Number(match[1]));cursor=match.index+match[0].length;}pattern+=source.slice(cursor).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$';return {source,pattern:new RegExp(pattern),indexes};});
 function error(value){if(typeof value!=='string')return value;if(sources.has(value))return translate(value);if(code==='ru')return value;if(dictionary()[value]!==undefined)return translate(value);if(value.length<4097)for(const t of (templates??=buildTemplates())){const match=t.pattern.exec(value);if(match){const args=[];t.indexes.forEach((index,i)=>args[index]=match[i+1]);return translate(t.source,...args);}}return value;}
 window.__sferaText=translate;window.__sferaContext=contextual;window.__sferaError=error;window.__sferaLocaleTag=()=>code;
 let initialApplied=false;
 function apply(){
  document.documentElement.lang=code;document.documentElement.dir=languages.find(l=>l.code===code)?.rtl?'rtl':'ltr';
  if(!initialApplied){initialApplied=true;document.title=translate(document.title);const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){if(node.parentElement?.closest('script,style,textarea,pre,code'))continue;const source=node.textContent.trim();if(source&&sources.has(source)){const id=node.parentElement?.dataset.i18nContext;node.textContent=node.textContent.replace(source,id?contextual(id,source):translate(source));}}
   for(const element of document.querySelectorAll('[title],[placeholder],[aria-label]'))for(const attr of ['title','placeholder','aria-label']){const source=element.getAttribute(attr);if(source&&sources.has(source))element.setAttribute(attr,translate(source));}
  }
  window.SferaAndroid?.setLanguage?.(code);window.sfera?.setLanguage?.(code);
 }
 let changing=false;
 async function set(value){
  if((value===code&&value===(localStorage.getItem('sfera.language')||code))||changing||!languages.some(l=>l.code===value))return;
  if(typeof state!=='undefined'&&(state.call||window.sferaCommunityCalls?.current)){window.toast?.(translate('Завершите звонок перед сменой языка'));return;}
  // A browser-only account has no OS credential vault: do not turn a locale change into a logout or persist its bearer token.
  if(typeof state!=='undefined'&&state.user&&!window.sfera?.credentials){localStorage.setItem('sfera.language',value);window.toast?.(contextual('language.browserDeferred','Язык сохранён и применится при следующем входе. Текущий сеанс сохранён.'));return;}
  changing=true;
  try{await window.sferaComposer?.persist?.();if(typeof state!=='undefined'&&state.user&&window.sferaUI&&typeof localStore!=='undefined')await localStore.put(state.user.id+':drafts',{...sferaUI.drafts});const selected=typeof state!=='undefined'?state.active:null;sessionStorage.setItem('sfera.locale-return',JSON.stringify({active:typeof selected==='object'?selected?.id:selected,messageScroll:document.querySelector('#message-list')?.scrollTop||0,settings:document.querySelector('#settings-panel')?.open,settingsPage:document.querySelector('#settings-panel')?.dataset.page||'language'}));localStorage.setItem('sfera.language',value);window.SferaAndroid?.setLanguage?.(value);await window.sfera?.setLanguage?.(value);location.reload();}catch(e){changing=false;window.toast?.(error(e.message));}
 }
 async function restore(){let saved;try{saved=JSON.parse(sessionStorage.getItem('sfera.locale-return'));}catch{}if(!saved)return;const until=Date.now()+20000;while(Date.now()<until){if(typeof state!=='undefined'&&state.user&&Array.isArray(state.chats)&&(!saved.active||state.chats.some(c=>c.id===saved.active))&&window.sferaUI){sessionStorage.removeItem('sfera.locale-return');if(saved.active){await selectChat(saved.active);await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const list=document.querySelector('#message-list');if(list)list.scrollTop=saved.messageScroll||0;}if(saved.settings)await sferaUI.openSettings(saved.settingsPage);break;}await new Promise(r=>setTimeout(r,100));}}
 apply();window.addEventListener('load',()=>restore().catch(()=>{}),{once:true});
 return {rows,translate,context:contextual,error,set,apply,contactsCount,get code(){return code;},get requestedCode(){return localStorage.getItem('sfera.language')||code;}};
})();
