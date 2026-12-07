// JavaScript, core/localization.cjs, local desktop catalogue and validated per-profile language preference.
'use strict';
const fs=require('node:fs'),path=require('node:path');
function createLocale(profile){const directory=path.join(__dirname,'../public/i18n'),languages=new Set(JSON.parse(fs.readFileSync(path.join(directory,'languages.json'))).map(l=>l.code)),file=path.join(profile,'ui-language.json'),cache=new Map();let code='ru';try{const saved=JSON.parse(fs.readFileSync(file));if(languages.has(saved.code))code=saved.code;}catch{}
 const catalogue=()=>{if(!cache.has(code)){try{cache.set(code,JSON.parse(fs.readFileSync(path.join(directory,code+'.json'))));}catch{cache.set(code,{});}}return cache.get(code);};
 const text=(source,...args)=>String(code==='ru'?source:catalogue()[source]??source).replace(/SFERIUM|Sferium|Сферой|Сферы|Сферу|Сфере|Сфера|СФЕРА|сферы|сферу|сфере|сфера|\bSfera\b|\bSphere\b/g,'TAMOS').replace(/\{p(\d+)\}/g,(_m,n)=>String(args[Number(n)]??''));
 const error=value=>{if(typeof value!=='string')return value;if(catalogue()[value]!==undefined)return text(value);if(code==='ru')return value;for(const source of Object.keys(catalogue()).filter(s=>s.includes('{p')&&!s.includes('<'))){const args=[],parts=source.split(/(\{p\d+\})/g),indexes=[];const pattern=parts.map(part=>{if(/^\{p\d+\}$/.test(part)){indexes.push(Number(part.slice(2,-1)));return '([\\s\\S]*?)';}return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('');const match=new RegExp('^'+pattern+'$').exec(value);if(match){indexes.forEach((n,i)=>args[n]=match[i+1]);return text(source,...args);}}return value;};
 return {text,error,get code(){return code;},set(value){if(!languages.has(value))throw Error('Unknown language');if(value!==code){const next=file+'.next';fs.writeFileSync(next,JSON.stringify({code:value}),{mode:0o600});fs.renameSync(next,file);code=value;}return code;}};
}
module.exports={createLocale};
