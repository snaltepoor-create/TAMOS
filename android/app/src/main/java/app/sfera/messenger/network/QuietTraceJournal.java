package app.sfera.messenger.network;
import org.json.*;
import java.util.*;

// Java, QuietTraceJournal.java, bounded public metadata for explicitly armed lab diagnostics.
final class QuietTraceJournal {
 static final int FIRST=16,LAST=112,MAX_EVENTS=512;
 static final Set<String> KINDS=new HashSet<>(Arrays.asList("armed","resumed","stopped","expired","limit","idle","screen","power","service-start","service-stop","task-removed","native-commit","message-notice","call-posted","call-active","call-cancelled","call-absent"));
 static boolean opaqueId(String id){return id!=null&&id.matches("(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}|(?:ad-|b-|d-)?[a-f0-9]{64})");}
 static JSONObject append(JSONObject journal,String kind,String id,JSONObject state)throws Exception{
  if(!KINDS.contains(kind)||(id!=null&&!opaqueId(id)))throw new NetworkError("INVALID_ARGUMENT");
  Json.fields(state,"utcMs","elapsedMs","deepIdle","lightIdle","interactive","charging","plugged","batteryExempt","wifi","cellular","locked","pid");
  for(Iterator<String> keys=state.keys();keys.hasNext();){String key=keys.next();Object value=state.get(key);if(Arrays.asList("utcMs","elapsedMs","plugged","pid").contains(key)){if(!(value instanceof Number))throw new NetworkError("INVALID_ARGUMENT");}else if(!(value instanceof Boolean)&&value!=JSONObject.NULL)throw new NetworkError("INVALID_ARGUMENT");}
  JSONObject event=Json.copy(state);event.put("event",kind);if(id!=null)event.put("id",id);
  JSONArray first=journal.getJSONArray("first"),last=journal.getJSONArray("last");
  if(first.length()<FIRST)first.put(event);else{if(last.length()==LAST)last.remove(0);last.put(event);}
  journal.put("total",journal.optInt("total")+1);
  journal.put("dropped",Math.max(0,journal.getInt("total")-first.length()-last.length()));
  return journal;
 }
}
