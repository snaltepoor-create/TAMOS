// JavaScript, readiness-model.js, derive readiness without treating token presence as delivery proof.
(function(root){
 'use strict';
 function derive(value,account,strict){
  const n=value.notifications||{},channels=n.channels||[];
  const call=channels.find(c=>c.id===(strict?'p2p-incoming-ringtone':'sfera-calls'));
  const issues=[];
  if(!n.enabled)issues.push('notifications');
  if(!call||call.importance<4)issues.push('calls');
  if(n.fullScreen===false)issues.push('fullscreen');
  if(value.microphone===false)issues.push('microphone');
  if(value.backgroundRestricted)issues.push('background');
  if(strict){if(!value.p2p?.enabled||!value.p2p?.running)issues.push('p2p');}
  else if(!n.firebaseActive||!n.tokenPresent||!n.registered)issues.push('registration');
  const delivered=(n.log||[]).filter(e=>e.account===account&&e.stage==='posted'&&e.source==='fcm').sort((a,b)=>b.at-a.at)[0];
  return {issues,settingsReady:issues.length===0,lastDelivery:strict?null:delivered?.at||null};
 }
 const model={derive};if(typeof module==='object'&&module.exports)module.exports=model;else root.SferaReadinessModel=model;
})(globalThis);
