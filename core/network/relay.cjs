'use strict';
const net=require('node:net');
// Local laboratory only. This node has NO TLS keys and never terminates TLS.
// Fixed loopback destinations prevent this prototype becoming an open proxy.
async function relay({listen=0,target}){
  if(!Number.isInteger(target)||target<1||target>65535)throw Error('Invalid loopback destination');
  const sockets=new Set();let bytes=0;
  const server=net.createServer(down=>{
    if(sockets.size>=64){down.destroy();return;}
    const up=net.connect({host:'127.0.0.1',port:target});
    for(const s of [down,up]){sockets.add(s);s.on('error',()=>s.destroy());s.on('close',()=>{sockets.delete(s);(s===up?down:up).destroy();});s.setTimeout(60000,()=>s.destroy());s.on('data',b=>{bytes+=b.length;});}
    down.pipe(up);up.pipe(down);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(listen,'127.0.0.1',resolve);});
  return {port:server.address().port,get bytes(){return bytes;},disconnect(){for(const s of sockets)s.destroy();},close(){for(const s of sockets)s.destroy();return new Promise(r=>server.close(r));}};
}
module.exports={relay};
