package app.sfera.messenger.network;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;

// Java, QuietTraceJournalTest.java, prevent private data ingestion and keep both start and latest bounded evidence.
public class QuietTraceJournalTest {
 @Test public void preservesStartAndTailWithoutUnboundedGrowth()throws Exception{
  JSONObject j=Json.obj("first",new JSONArray(),"last",new JSONArray(),"total",0);
  for(int n=0;n<512;n++)QuietTraceJournal.append(j,"idle",null,Json.obj("utcMs",n,"deepIdle",n%2==0));
  assertEquals(16,j.getJSONArray("first").length());assertEquals(112,j.getJSONArray("last").length());assertEquals(384,j.getInt("dropped"));
  assertEquals(0,j.getJSONArray("first").getJSONObject(0).getInt("utcMs"));assertEquals(511,j.getJSONArray("last").getJSONObject(111).getInt("utcMs"));
 }
 @Test public void rejectsPayloadAndArbitraryLabels()throws Exception{
  JSONObject j=Json.obj("first",new JSONArray(),"last",new JSONArray(),"total",0);
  for(String field:new String[]{"text","token","credential","sdp","caller","SSID"})try{QuietTraceJournal.append(j,"idle",null,Json.obj(field,"secret"));fail(field);}catch(NetworkError e){assertEquals("INVALID_ARGUMENT",e.code);}
  assertEquals(0,j.getInt("total"));assertFalse(QuietTraceJournal.opaqueId("private_text"));
  try{QuietTraceJournal.append(j,"private_text",null,new JSONObject());fail();}catch(NetworkError expected){}
 }
}
