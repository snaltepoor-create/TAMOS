package app.sfera.messenger.network;
import org.json.*;
import java.util.*;

/** One durable consumer of already authenticated Olm signals. All methods hold peer's monitor. */
final class BackgroundInbox {
 final Peer peer;final ProtocolStore store;
 BackgroundInbox(Peer peer){this.peer=peer;store=peer.store;}
 static boolean busy(JSONObject call,String activeId)throws Exception{JSONObject offer=call.getJSONObject("offer");if(offer.has("room")&&activeId.equals(offer.getJSONObject("room").optString("id")))return false;return !activeId.isEmpty()&&!activeId.equals(offer.getString("callId"));}
 void ingest()throws Exception{store.transaction(()->{
  long now=System.currentTimeMillis();JSONArray events=new Signaling(peer).events();
  for(int i=0;i<events.length();i++){
   JSONObject data=events.getJSONObject(i);String id=data.getString("callId"),action=data.getString("action"),key="background-call:"+id;
   JSONObject call=store.object(key);
   if(action.equals("offer")){
    if(call==null){peer.quota("background-call:",128);call=Json.obj("offer",data,"expires",data.get("expires"),"state","ringing","notified",false,"answerWanted",false);store.put(key,call);}
    else continue;
   }else if(call!=null){if(!call.getJSONObject("offer").getString("from").equals(data.getString("from")))continue;if(Signaling.END.contains(action)){call.put("state","closed");call.put("endUI",true);store.put(key,call);}}
   long next=store.get("background-event-seq")==null?1:((Number)store.get("background-event-seq")).longValue()+1;
   peer.quota("background-event:",512);store.put("background-event-seq",next);store.put("background-event:"+String.format(Locale.ROOT,"%020d",next),Json.obj("expires",data.get("expires"),"data",data));
  }
  for(String key:store.keys("background-event:"))if(store.object(key).getLong("expires")<=now)store.remove(key);
  for(String key:store.keys("background-call:")){JSONObject call=store.object(key);if(call.getLong("expires")<=now&&call.getString("state").equals("ringing")){call.put("state","expired");call.put("endUI",true);store.put(key,call);}if(call.getLong("expires")+86400000<now)store.remove(key);}
  return null;
 });}
 boolean trusted(JSONObject offer)throws Exception{JSONObject p;if(offer.has("room")){try{new CommunityCalls(peer).validate(offer.getJSONObject("room"),offer.getString("from"));p=new CommunitySessions(new Communities(peer)).route(offer.getString("from"),offer.getString("chat"),offer.optString("fromDevice",null));}catch(Exception e){return false;}}else{try{p=offer.has("fromDevice")?peer.links.sender(offer.getString("fromDevice")):store.object("trust:"+offer.getString("from"));}catch(NetworkError e){return false;}}if(p==null||!p.optBoolean("verified")||p.optBoolean("blocked")||!peer.hasChat(p,offer.getString("chat")))return false;JSONObject c=store.object("call:"+p.getString("device")+":"+offer.getString("callId"));return c!=null&&!c.optBoolean("closed");}
 List<JSONObject> ringing()throws Exception{ingest();List<JSONObject> calls=new ArrayList<>();for(String key:store.keys("background-call:")){JSONObject c=store.object(key);if(c.getString("state").equals("ringing")&&c.getLong("expires")>System.currentTimeMillis()&&trusted(c.getJSONObject("offer")))calls.add(c);else if(c.getString("state").equals("ringing")){c.put("state","closed");store.put(key,c);}}return calls;}
 void requestAnswer(String id)throws Exception{JSONObject c=store.object("background-call:"+id);if(c==null||!c.getString("state").equals("ringing")||c.getLong("expires")<=System.currentTimeMillis()||!trusted(c.getJSONObject("offer")))throw new NetworkError("CALL_ENDED");c.put("answerWanted",true);store.put("background-call:"+id,c);}
 void outgoing(JSONObject signal)throws Exception{String id=signal.getString("callId"),key="background-call:"+id;JSONObject c=store.object(key);if(c==null)return;String action=signal.getString("action");if(action.equals("answer"))c.put("state","accepted");else if(Signaling.END.contains(action)){c.put("state","closed");c.put("endUI",true);}store.put(key,c);}
 JSONArray ends()throws Exception{JSONArray result=new JSONArray();for(String key:store.keys("background-call:")){JSONObject c=store.object(key);if(c.optBoolean("endUI")){result.put(c.getJSONObject("offer").get("callId"));c.put("endUI",false);store.put(key,c);}}return result;}
 JSONArray forUI(boolean visible)throws Exception{ingest();JSONArray result=new JSONArray();if(!visible)return result;for(String key:store.keys("background-event:")){
  JSONObject data=store.object(key).getJSONObject("data"),call=store.object("background-call:"+data.getString("callId"));boolean ending=Signaling.END.contains(data.getString("action"));
  if(call!=null&&(!trusted(call.getJSONObject("offer"))||Arrays.asList("expired","closed").contains(call.getString("state")))&&!ending){store.remove(key);continue;}
  if(data.getString("action").equals("offer")&&call!=null&&call.optBoolean("answerWanted"))data.put("nativeAnswer",true);
  result.put(data);store.remove(key);
 }for(String key:store.keys("background-call:")){JSONObject c=store.object(key),offer=c.getJSONObject("offer");if(c.optBoolean("answerWanted")&&c.getString("state").equals("ringing")&&c.getLong("expires")>System.currentTimeMillis()&&trusted(offer))result.put(Json.obj("action","answer-request","callId",offer.get("callId"),"from",offer.get("from"),"chat",offer.get("chat")));}return result;}
}
