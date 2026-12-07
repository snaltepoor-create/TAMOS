// JavaScript, public/ip-transport.js, preserve origin-scoped history while moving actual HTTP/WS traffic to the IP endpoint.
'use strict';
(() => {
 let enabled=false;try{enabled=!!window.SferaAndroid?.ipOnly?.();}catch{}
 enabled=enabled||!!window.sfera?.ipOnly;
 if(!enabled)return;
 const endpoint='https://2.27.106.110',legacy=new Set(['https://2.27.106.220:8443','https://zerpro.online','https://sfera-178-255-127-35.sslip.io','https://178.255.127.35']);
 function target(value){const url=new URL(String(value),location.href);if(['data:','blob:'].includes(url.protocol))return url.href;const origin=url.origin.replace(/^ws/,'http');if(legacy.has(origin)){const ingress=new URL(endpoint);url.hostname=ingress.hostname;url.port=ingress.port;}if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)&&!/^\[[a-f0-9:]+\]$/i.test(url.hostname)||!['https:','wss:'].includes(url.protocol))throw Error('В этой версии TAMOS сетевые обращения к доменам отключены');return url.href;}
 const originalFetch=window.fetch.bind(window),OriginalWS=window.WebSocket,OriginalXHR=window.XMLHttpRequest;
 const vpnBlocked=()=>!!window.TamosVpnRead?.blocked();
 const sockets=new Set();
 const requests=new Set();
 window.addEventListener('tamos-vpn-change',()=>{if(vpnBlocked()){for(const socket of sockets)socket.close();for(const request of requests)request.abort();}});
 let installation='';try{installation=window.SferaAndroid?.installationId?.()||window.sfera?.installationId?.()||'';}catch{}
 window.fetch=function(input,init={}){try{const url=target(input instanceof Request?input.url:input),headers=new Headers(init.headers||(input instanceof Request?input.headers:undefined));if(new URL(url).origin===endpoint&&/^[a-f0-9]{64}$/.test(installation))headers.set('X-Tamos-Device',installation);
  if(!window.TamosVpnRead||!url.startsWith('https:'))return originalFetch(input instanceof Request?new Request(url,input):url,{...init,headers,credentials:'omit',redirect:'manual'});
  if(vpnBlocked())throw new TypeError('TAMOS ожидает подключения VPN');
  const request=new AbortController(), up=init.signal||(input instanceof Request?input.signal:null);
  const abort=()=>request.abort(up.reason);
  if(up?.aborted)abort();else up?.addEventListener('abort',abort,{once:true});
  requests.add(request);
  return originalFetch(input instanceof Request?new Request(url,input):url,{...init,headers,credentials:'omit',redirect:'manual',signal:request.signal})
   .finally(()=>{requests.delete(request);up?.removeEventListener('abort',abort);});
 }catch(error){return Promise.reject(error);}};
 class IpWebSocket extends OriginalWS{constructor(url,protocols){if(vpnBlocked())throw new TypeError('TAMOS ожидает подключения VPN');if(protocols===undefined)super(target(url));else super(target(url),protocols);if(window.TamosVpnRead){sockets.add(this);this.addEventListener('close',()=>sockets.delete(this),{once:true});}}}
 window.WebSocket=IpWebSocket;
 class IpXHR extends OriginalXHR{
  open(method,url,...rest){this.tamosTarget=target(url);return super.open(method,this.tamosTarget,...rest);}
  send(body){
   const guarded=window.TamosVpnRead&&this.tamosTarget.startsWith('https:');
   if(guarded&&vpnBlocked())throw new TypeError('TAMOS ожидает подключения VPN');
   if(new URL(this.tamosTarget).origin===endpoint&&/^[a-f0-9]{64}$/.test(installation))super.setRequestHeader('X-Tamos-Device',installation);
   if(!guarded)return super.send(body);
   const done=()=>requests.delete(this);
   this.addEventListener('loadend',done,{once:true});
   requests.add(this);
   try{return super.send(body);}catch(error){this.removeEventListener('loadend',done);done();throw error;}
  }
 }
 window.XMLHttpRequest=IpXHR;
 if (window.RTCPeerConnection) {
  const RTC = window.RTCPeerConnection;
  const host = '2.27.106.220';
  const iceAddress = /^(stun|stuns|turn|turns):([0-9.]+|\[[a-f0-9:]+\])(?::\d+)?(?:\?transport=(?:udp|tcp))?$/i;
  function valid(config) {
   const servers = config?.iceServers || [];
   const managed = window.TamosVpnRead?.managed?.();
   const safe = [];
   for (const server of servers) {
    const urls = [].concat(server.urls || []).filter(url => {
     const address = iceAddress.exec(url);
     if (!address) throw Error('TAMOS: TURN/STUN требует IP-адрес');
     return !managed || (address[1].toLowerCase().startsWith('turn') && address[2] === host);
    });
    if (urls.length) safe.push({ ...server, urls });
   }
   if (managed) return { ...config, iceTransportPolicy: 'relay', iceServers: safe };
   return config;
  }
  window.RTCPeerConnection = class extends RTC {
   constructor(config, ...rest) {
    if (vpnBlocked()) throw Error('TAMOS ожидает подключения VPN');
    super(valid(config), ...rest);
   }
   setConfiguration(config) { return super.setConfiguration(valid(config)); }
  };
 }
 window.TamosTransport=Object.freeze({ipOnly:true,endpoint,target});
})();
