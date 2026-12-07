package app.sfera.messenger.network;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;
public class Stage7Test {
 @Test public void signalTypesAndDtls()throws Exception{
  long now=System.currentTimeMillis();JSONObject s=Json.obj("callId","12345678-1234-1234-1234-123456789abc","action","heartbeat","created",now,"expires",now+60000,"video",false,"payload",null);Signaling.validate(s,now);
  for(String k:new String[]{"created","expires","video"}){JSONObject bad=Json.copy(s);bad.put(k,String.valueOf(bad.get(k)));try{Signaling.validate(bad,now);fail(k);}catch(NetworkError expected){assertEquals("INVALID_SIGNAL",expected.code);}}
  s.put("action","offer");s.put("payload",Json.obj("type","offer","sdp","v=0\r\na=fingerprint:sha-256 "+String.join(":",java.util.Collections.nCopies(32,"AA"))+"\r\n"));Signaling.validate(s,now);
  s.getJSONObject("payload").put("sdp","v=0");try{Signaling.validate(s,now);fail("unbound DTLS");}catch(NetworkError expected){assertEquals("INVALID_SIGNAL",expected.code);}
 }
 @Test public void groupEnvelopeIdMatchesDesktop()throws Exception{
  JSONObject g=Json.obj("id","g-test","version",1);assertEquals("g-"+Json.hash(Json.array("sfera-group-envelope-v1","g-test",1,"logical-message-id","d-recipient")),Groups.wireId(g,"logical-message-id","d-recipient"));
  JSONObject row=Json.obj("id","logical-message-id","user","a","chat","group-test","kind","group","members",Json.array("a","b","c"),"created",System.currentTimeMillis(),"payload",Json.obj("text","hello","client_id","logical-message-id"));BridgeGate.value("send",row);row.put("_group",new JSONObject());try{BridgeGate.value("send",row);fail("renderer crypto metadata accepted");}catch(NetworkError expected){assertEquals("INVALID_ARGUMENT",expected.code);}
 }
}
