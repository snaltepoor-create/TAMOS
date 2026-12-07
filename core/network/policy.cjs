'use strict';
// Retry and dedup share the same authenticated lifetime. Live ratchets have no TTL.
const POLICY=Object.freeze({invitationMs:86400000,messageMs:30*86400000,skewMs:300000,prekeys:128,privatePrekeys:256,peers:64,sessionsPerPeer:8,receipts:4096,wires:12288,history:2000,bodies:4096,bodyBytes:4*1024*1024,totalBodyBytes:64*1024*1024,inboundPerHour:120});
module.exports={POLICY};
