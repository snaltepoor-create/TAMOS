'use strict';
// JavaScript, transfer-diagnostics.cjs, bounded metadata only; never retain descriptors, payloads or capabilities.
const STAGES=new Set(['queued','session','negotiation','request','firstResponse','part','decryptWrite','verify','completed','dispatch','controlAck','blobInit','blobStatus','blobGet','blobPut','retry']);
function record(row,stage,values={}){
 if(!row||!STAGES.has(stage))return;
 const trace=row.diagnostics??={v:1,startedAt:Date.now(),summary:{},events:[],dropped:0};
 const event={stage,at:Date.now()};
 for(const field of ['ms','bytes','part','attempt','protocol','backoffMs'])if(Number.isFinite(values[field])&&values[field]>=0)event[field]=Math.round(values[field]);
 if(typeof values.code==='string'&&/^[A-Z_]{1,40}$/.test(values.code))event.code=values.code;
 const count=trace.summary[stage]??={count:0,totalMs:0,maxMs:0,bytes:0};count.count++;count.totalMs+=event.ms||0;count.maxMs=Math.max(count.maxMs,event.ms||0);count.bytes+=event.bytes||0;
 trace.events.push(event);if(trace.events.length>48){trace.events.splice(16,1);trace.dropped++;}
}
module.exports={record,STAGES};
