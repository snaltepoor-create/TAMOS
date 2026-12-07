'use strict';
const {spawn}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
function harness(name,{appRoot=root}={}){const workspace=process.env.TAMOS_TEST_WORKSPACE||path.join(root,'work');fs.mkdirSync(workspace,{recursive:true});const folder=fs.mkdtempSync(path.join(workspace,name+'-'));let proc,base,port=0;
  async function boot(){proc=spawn(process.execPath,[path.join(appRoot,'server.cjs')],{env:{...process.env,SFERA_DATA:folder,PORT:String(port),HOST:'127.0.0.1'},windowsHide:true,stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timeout')),10000);let out='';proc.stdout.on('data',chunk=>{out+=chunk;const m=out.match(/SFERA_READY (http:\/\/[^\s]+)/);if(m){base=m[1];port=Number(new URL(base).port);clearTimeout(timer);resolve();}});proc.on('error',reject);proc.once('exit',code=>{if(code){clearTimeout(timer);reject(Error('Server exited '+code));}});});return base;}
  async function stop(){if(!proc)return;const old=proc;proc=null;await new Promise(resolve=>{old.once('exit',resolve);old.kill();});}
  async function request(route,token,body,method=body?'POST':'GET'){const res=await fetch(base+'/api'+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return {status:res.status,data:await res.json()};}
  return {boot,stop,request,folder,get base(){return base;}};
}
async function eventually(check, timeout=15000) {
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline){if(await check())return;await new Promise(resolve=>setTimeout(resolve,100));}
  throw Error('Timed out waiting for asynchronous condition');
}
module.exports={harness,root,eventually};
