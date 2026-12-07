package app.sfera.messenger.network;
import org.json.*;
import java.util.*;

/** Durable notification intent; stable Android tags make replay after a crash idempotent. */
final class BackgroundMessages {
 static JSONArray stage(ProtocolStore store,List<JSONObject> history,String me,boolean visible)throws Exception{
  return stage(store,history,me,visible,true);
 }
 static JSONArray stage(ProtocolStore store,List<JSONObject> history,String me,boolean visible,boolean collect)throws Exception{
  return store.transaction(()->{
   for(JSONObject row:history){String id=row.getString("id");if(store.get("background-notified:"+id)!=null)continue;
    store.put("background-notified:"+id,row.get("created"));
    if(!visible&&!me.equals(row.getString("sender")))store.put("background-notification-pending:"+id,row);
   }
   JSONArray result=new JSONArray();long cutoff=System.currentTimeMillis()-Peer.LIFE;
   for(String key:store.keys("background-notification-pending:")){JSONObject row=store.object(key);if(visible||row.getLong("created")<cutoff)store.remove(key);else result.put(row);}
   if(collect)for(String key:store.keys("background-notified:"))if(((Number)store.get(key)).longValue()<cutoff)store.remove(key);
   return result;
  });
 }
 static void notified(ProtocolStore store,String id)throws Exception{store.transaction(()->{store.remove("background-notification-pending:"+id);return null;});}
}
