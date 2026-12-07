// JavaScript, sdk/examples/echo-agent.cjs, runnable transport demo; a model client can use the same SDK or MCP tools.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{TamosAgent}=require('../javascript/tamos-agent.cjs');
const file=process.env.TAMOS_AGENT_CONFIG;if(!file)throw Error('Set TAMOS_AGENT_CONFIG to the private connection file exported in TAMOS settings');
const config=JSON.parse(fs.readFileSync(file,'utf8')),client=new TamosAgent(config),stop=new AbortController();
process.on('SIGINT',()=>stop.abort());process.on('SIGTERM',()=>stop.abort());
console.log('TAMOS transport demo: waiting for a direct message or @mention. No model is connected.');
client.run(async(event,ctx)=>{await ctx.reply('Принято: '+event.message.text.slice(0,500));console.log('Replied to event '+event.id);},{stateFile:process.env.TAMOS_AGENT_STATE||path.join(path.dirname(file),config.agentId+'.agent-state.json'),signal:stop.signal}).catch(e=>{if(!stop.signal.aborted){console.error(e.code||'CLIENT_ERROR',e.message);process.exitCode=1;}});
