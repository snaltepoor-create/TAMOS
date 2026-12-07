'use strict';
// Process-local health only; this is not distributed reputation or a trust decision.
const RETRY_ERRORS=new Set(['NETWORK_UNAVAILABLE','STORAGE_DISK','BLOB_IO','BLOB_INTEGRITY','BLOB_FULL']);
function eligible(n,now=Date.now()){return n.ready===true&&!(n.quarantineUntil>0);}
function weight(n,now=Date.now()){return 1/(Math.max(20,n.rtt||100)*(1+(n.rpcFailures||0))*(1+(n.inFlight||0)))*(now-(n.last||0)<10000?.25:1)*Math.max(.75,Math.min(1.25,n.remoteFactor||1));}
function failed(n,code,now=Date.now()){if(!RETRY_ERRORS.has(code))return;n.observe?.(false,code);n.rpcFailures=Math.min(20,(n.rpcFailures||0)+1);if(n.rpcFailures>=3)n.quarantineUntil=now+Math.min(60000,10000*n.rpcFailures);}
function success(n,now=Date.now()){n.observe?.(true,'local-success');if(!n.quarantineUntil||now>=n.quarantineUntil){n.rpcFailures=0;n.quarantineUntil=0;}}
function probe(n,storageOk,at,now=Date.now()){if(n.quarantineUntil>0&&now>=n.quarantineUntil&&at>=n.quarantineUntil&&storageOk===true)success(n,now);}
module.exports={eligible,weight,failed,success,probe};
