// JavaScript, core/installation-id.cjs, preserve the recognized installation across network-address changes using OS-protected storage.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
let current='';
async function installationId(profile,safeStorage,ses,origin){const file=path.join(profile,'installation-id.enc');if(fs.existsSync(file)){const value=safeStorage.decryptString(fs.readFileSync(file));if(!/^[a-f0-9]{64}$/.test(value))throw Error('Invalid protected installation ID');current=value;return value;}if(!safeStorage.isEncryptionAvailable())throw Error('Protected installation storage unavailable');const cookies=await ses.cookies.get({url:origin,name:'sfera_device'});const value=cookies.find(c=>/^[a-f0-9]{64}$/.test(c.value))?.value||crypto.randomBytes(32).toString('hex');fs.writeFileSync(file,safeStorage.encryptString(value),{mode:0o600,flag:'wx'});current=value;return value;}
module.exports={installationId,current:()=>current};
