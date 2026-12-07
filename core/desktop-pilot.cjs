// JavaScript, desktop-pilot.cjs, trusted package defaults for the separately shipped second-host pilot.
'use strict';
const path=require('node:path');
function applyPilotDefaults(metadata,env,appDirectory,fallbackDataDirectory){
 if(metadata.sferaPilot!=='secondhost-20261016')return false;
 const home=path.join(env.LOCALAPPDATA||fallbackDataDirectory,'Sfera-Pilot-Second');
 const defaults={SFERA_HOME:home,SFERA_PROFILE:path.join(home,'desktop'),SFERA_SERVER_URL:metadata.tamosIpOnly?'https://178.255.127.35':'https://sfera-178-255-127-35.sslip.io',SFERA_NETWORK_EXPERIMENT:'1',SFERA_ACCOUNT_MODES_TEST:'1',SFERA_NETWORK_CONFIG:path.join(appDirectory,'pilot-nodes.json')};
 for(const [key,value]of Object.entries(defaults))if(env[key]===undefined)env[key]=value;
 return true;
}
module.exports={applyPilotDefaults};
