'use strict';
// Locked Android Cargo metadata; ship notices inside the APK, never registry paths or secrets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const meta=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
const packages=meta.packages.filter(p=>p.name!=='sfera-olm').sort((a,b)=>a.name.localeCompare(b.name));
const apache=fs.readFileSync(path.join(path.dirname(packages.find(p=>p.name==='vodozemac').manifest_path),'LICENSE'),'utf8');
let text='Sfera Android experimental network — third-party notices\n\n';
for(const p of packages){
 if(!p.license||!/^(?:MIT|Apache-2\.0|BSD-3-Clause|Unicode-3\.0|Unlicense|\s|AND|OR|\(|\)|\/)+$/.test(p.license))throw Error('Review license: '+p.name);
 const dir=path.dirname(p.manifest_path),files=fs.readdirSync(dir).filter(f=>/^(LICENSE|COPYING|NOTICE|COPYRIGHT)/i.test(f)&&fs.statSync(path.join(dir,f)).isFile());
 text+='\n===== '+p.name+' '+p.version+' — '+p.license+' =====\n';
 if(!files.length){if(!['matrix-pickle','matrix-pickle-derive'].includes(p.name))throw Error('Missing license: '+p.name);text+=fs.readFileSync(path.join(dir,'src/lib.rs'),'utf8').split('\n').slice(0,13).join('\n')+'\n'+apache;}
 for(const f of files)text+='\n--- '+f+' ---\n'+fs.readFileSync(path.join(dir,f),'utf8');
}
for(const [file,title]of [['Java-WebSocket-1.6.0.txt','Java-WebSocket 1.6.0 — MIT'],['SLF4J-2.0.13.txt','SLF4J API 2.0.13 / no-op adapter 2.0.6 — MIT']])text+='\n===== '+title+' =====\n'+fs.readFileSync('android/app/src/main/licenses/'+file,'utf8');
text+='\n===== AndroidX WebKit 1.15.0 and AndroidX dependencies — Apache-2.0 =====\nCopyright The Android Open Source Project\n'+apache;
fs.mkdirSync('android/app/src/main/assets',{recursive:true});fs.writeFileSync('android/app/src/main/assets/network-licenses.txt',text);
fs.mkdirSync('output/network-stage4',{recursive:true});fs.writeFileSync('output/network-stage4/android-cargo-dependencies.json',JSON.stringify({target:'Android native; four packaged ABIs',cargoLockSHA256:crypto.createHash('sha256').update(fs.readFileSync('core/network/olm/Cargo.lock')).digest('hex'),packages:packages.map(p=>({name:p.name,version:p.version,license:p.license,repository:p.repository}))},null,2));
console.log('Packaged notices: '+packages.length+' Cargo crates + WebSocket, SLF4J, AndroidX');
