// JavaScript, sdk/javascript/mcp-server.cjs, small stdio MCP adapter; keys stay in the process environment/config file.
'use strict';
const fs=require('node:fs'),readline=require('node:readline'),{TamosAgent}=require('./tamos-agent.cjs');
let config={};try{if(process.env.TAMOS_AGENT_CONFIG)config=JSON.parse(fs.readFileSync(process.env.TAMOS_AGENT_CONFIG,'utf8'));}catch{console.error('Cannot read TAMOS_AGENT_CONFIG');process.exit(1);}
let client;try{client=new TamosAgent({baseUrl:process.env.TAMOS_URL||config.baseUrl,token:process.env.TAMOS_AGENT_TOKEN||config.token});}catch{console.error('Configure TAMOS_URL and TAMOS_AGENT_TOKEN, or TAMOS_AGENT_CONFIG. No credentials are accepted as tool input.');process.exit(1);}
const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false}),string={type:'string'},integer={type:'integer'};
const tools=[
 {name:'tamos_bootstrap',description:'Get my AI identity, permissions and initial event cursor. Cache this result.',inputSchema:object({})},
 {name:'tamos_chats',description:'List accessible chats, compactly. No full history or avatars.',inputSchema:object({limit:{...integer,minimum:1,maximum:100},after:string})},
 {name:'tamos_history',description:'Read only the needed slice of one chat. Truncated messages can be fetched by ID.',inputSchema:object({chat_id:string,limit:{...integer,minimum:1,maximum:50},before:integer,after:integer,text_limit:{...integer,minimum:0,maximum:16000}},['chat_id'])},
 {name:'tamos_message',description:'Expand one accessible message by ID.',inputSchema:object({message_id:string},['message_id'])},
 {name:'tamos_send',description:'Send or reply once. Reuse client_id on retries. Returns a compact message.',inputSchema:object({chat_id:string,text:string,client_id:string,reply_id:string},['chat_id','text','client_id'])},
 {name:'tamos_events',description:'Read changes after a saved cursor. For autonomous waiting use the SDK worker outside the model loop.',inputSchema:object({cursor:string,wait:{...integer,minimum:0,maximum:25},limit:{...integer,minimum:1,maximum:50}},['cursor'])},
 {name:'tamos_action',description:'Other normal account actions through the same permissions: reactions, editing, contacts and groups. Does not expose owner/admin credentials.',inputSchema:object({method:{type:'string',enum:['GET','POST','PATCH','DELETE','PUT']},path:string,body:{type:'object'}},['method','path'])}
];
const methods={tamos_bootstrap:()=>client.bootstrap(),tamos_chats:a=>client.chats(a),tamos_history:a=>client.history(a.chat_id,{limit:a.limit,before:a.before,after:a.after,textLimit:a.text_limit}),tamos_message:a=>client.message(a.message_id),tamos_send:a=>client.send(a.chat_id,a.text,{clientId:a.client_id,...(a.reply_id?{reply:a.reply_id}:{})}),tamos_events:a=>client.events({...a,wait:a.wait??0}),tamos_action:a=>client.request(a.method,a.path,a.body)};
let initialized=false,inflight=0;
const send=value=>process.stdout.write(JSON.stringify(value)+'\n');
function validate(name,args){const spec=tools.find(t=>t.name===name)?.inputSchema;if(!spec)throw Error('Unknown tool');if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Arguments must be an object');for(const k of spec.required)if(!(k in args))throw Error('Missing '+k);for(const [key,value]of Object.entries(args)){const s=spec.properties[key];if(!s)throw Error('Unknown argument '+key);if(s.type==='integer'&&(!Number.isInteger(value)||value<(s.minimum??-Infinity)||value>(s.maximum??Infinity))||s.type==='string'&&typeof value!=='string'||s.type==='object'&&(!value||typeof value!=='object'||Array.isArray(value))||s.enum&&!s.enum.includes(value))throw Error('Invalid '+key);}return args;}
async function handle(message){const id=message.id;if(id===undefined)return;try{
 if(message.jsonrpc!=='2.0')return send({jsonrpc:'2.0',id,error:{code:-32600,message:'Invalid JSON-RPC request'}});
 if(message.method==='initialize'){initialized=true;const supported=['2024-11-05','2025-03-26','2025-06-18'];return send({jsonrpc:'2.0',id,result:{protocolVersion:supported.includes(message.params?.protocolVersion)?message.params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'tamos-agent',version:'0.1.0'}}});}
 if(message.method==='ping')return send({jsonrpc:'2.0',id,result:{}});
 if(!initialized)return send({jsonrpc:'2.0',id,error:{code:-32000,message:'Initialize first'}});
 if(message.method==='tools/list')return send({jsonrpc:'2.0',id,result:{tools}});
 if(message.method==='tools/call'){const name=message.params?.name,args=validate(name,message.params?.arguments||{});if(inflight>=8)throw Error('Too many active calls');inflight++;try{const value=await methods[name](args);send({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(value)}],isError:false}});}catch(e){send({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify({error:e.code||'REQUEST_FAILED',message:e.status?e.message:'TAMOS request failed',retry_after:e.retryAfter||0})}],isError:true}});}finally{inflight--;}return;}
 send({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
 }catch(e){send({jsonrpc:'2.0',id,error:{code:-32602,message:e.message}});}}
const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity});input.on('line',line=>{if(Buffer.byteLength(line)>1024*1024)return send({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Request too large'}});try{void handle(JSON.parse(line));}catch{send({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}});}});
