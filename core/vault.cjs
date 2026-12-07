'use strict';
const fs=require('node:fs');
const path=require('node:path');
function createVault(profile,safeStorage){
  const file=path.join(profile,'credentials.enc');let memory={},cachedCipher=null,cachedPlain=null;
  const available=()=>safeStorage.isEncryptionAvailable()&&!(process.platform==='linux'&&safeStorage.getSelectedStorageBackend()==='basic_text');
  function read(){if(!available())return memory;try{const cipher=fs.readFileSync(file);if(cachedCipher?.equals(cipher))return JSON.parse(cachedPlain);cachedCipher=cachedPlain=null;const plain=safeStorage.decryptString(cipher),data=JSON.parse(plain);if(cipher.length<=1048576){cachedCipher=cipher;cachedPlain=plain;}return data;}catch(e){cachedCipher=cachedPlain=null;if(e.code!=='ENOENT')throw Error('Не удалось прочитать защищённое хранилище. Войдите заново.');return {};}}
  function write(data){cachedCipher=cachedPlain=null;memory=data;if(!available())return false;const temp=file+'.tmp';fs.writeFileSync(temp,safeStorage.encryptString(JSON.stringify(data)),{mode:0o600});fs.renameSync(temp,file);return true;}
  function act(origin,action,value){
    if(!['load','save','clear','list','select'].includes(action))throw Error('Неизвестное действие хранилища');
    const data=read();
    const legacy=data[origin];const bucket=legacy?.token?{selected:legacy.userId,accounts:[legacy]}:legacy||{selected:null,accounts:[]};
    if(action==='load')return bucket.accounts.find(a=>a.userId===bucket.selected)||null;
    if(action==='list')return bucket.accounts.map(({userId,name,username})=>({userId,name:name||username||'Аккаунт Сферы',username:username||'',selected:userId===bucket.selected}));
    if(action==='save'){
      if(!value||! /^[a-f0-9]{64}$/.test(value.token)||typeof value.userId!=='string'||value.userId.length>80)throw Error('Неверные данные сеанса');
      const old=bucket.accounts.find(a=>a.userId===value.userId);if(!old&&bucket.accounts.length>=10)throw Error('Можно сохранить не более 10 аккаунтов');
      bucket.accounts=bucket.accounts.filter(a=>a.userId!==value.userId).concat({token:value.token,userId:value.userId,name:String(value.name||old?.name||'').slice(0,60),username:String(value.username||old?.username||'').slice(0,32)});bucket.selected=value.userId;
    }else if(action==='select'){if(value!==null&&!bucket.accounts.some(a=>a.userId===value))throw Error('Аккаунт не найден');bucket.selected=value;}
    else {bucket.accounts=bucket.accounts.filter(a=>a.userId!==bucket.selected);bucket.selected=null;}
    data[origin]=bucket;
    return {persisted:write(data)};
  }
  return {act,selected(origin){try{const cipher=fs.readFileSync(file);if(cachedCipher?.equals(cipher)){const value=JSON.parse(cachedPlain)[origin];if(value?.token)return value.userId;return value?.accounts?.some(a=>a.userId===value.selected)?value.selected:null;}}catch(e){if(e.code!=='ENOENT')throw e;}return act(origin,'load')?.userId||null;},entries(origin){const data=read()[origin];return data?.token?[data]:data?.accounts||[];}};
}
module.exports={createVault};
