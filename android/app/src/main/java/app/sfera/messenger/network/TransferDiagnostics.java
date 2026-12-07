package app.sfera.messenger.network;
import org.json.*;
import java.util.*;

// Java, TransferDiagnostics.java, bounded metadata only; no descriptor/payload/key/token logging.
final class TransferDiagnostics {
 static final Set<String> STAGES=new HashSet<>(Arrays.asList("queued","session","negotiation","request","firstResponse","part","decryptWrite","verify","completed","dispatch","controlAck","blobInit","blobStatus","blobGet","blobPut","retry"));
 static void record(JSONObject row,String stage,JSONObject values)throws Exception{
  if(row==null||!STAGES.contains(stage))return;
  JSONObject trace=row.optJSONObject("diagnostics");if(trace==null){trace=Json.obj("v",1,"startedAt",System.currentTimeMillis(),"summary",new JSONObject(),"events",new JSONArray(),"dropped",0);row.put("diagnostics",trace);}
  JSONObject event=Json.obj("stage",stage,"at",System.currentTimeMillis());
  for(String field:new String[]{"ms","bytes","part","attempt","protocol","backoffMs"})if(values.opt(field) instanceof Number){double n=((Number)values.get(field)).doubleValue();if(Double.isFinite(n)&&n>=0)event.put(field,Math.round(n));}
  if(values.opt("code") instanceof String&&values.getString("code").matches("[A-Z_]{1,40}"))event.put("code",values.get("code"));
  JSONObject summary=trace.getJSONObject("summary"),count=summary.optJSONObject(stage);if(count==null){count=Json.obj("count",0,"totalMs",0,"maxMs",0,"bytes",0);summary.put(stage,count);}count.put("count",count.getLong("count")+1).put("totalMs",count.getLong("totalMs")+event.optLong("ms")).put("maxMs",Math.max(count.getLong("maxMs"),event.optLong("ms"))).put("bytes",count.getLong("bytes")+event.optLong("bytes"));
  JSONArray events=trace.getJSONArray("events");events.put(event);if(events.length()>48){events.remove(16);trace.put("dropped",trace.getInt("dropped")+1);}
 }
}
