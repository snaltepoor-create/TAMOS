package app.sfera.messenger.network;
import org.junit.Test;
import static org.junit.Assert.*;
import org.json.*;
import java.util.*;
public class BackgroundTest {
 static final class Memory implements ProtocolStore {
  final Map<String,Object> rows=new TreeMap<>();
  public <T>T transaction(Transaction<T> body)throws Exception{return body.run();}
  public Object get(String k)throws Exception{Object v=rows.get(k);return v instanceof JSONObject?Json.copy((JSONObject)v):v;}
  public void put(String k,Object v)throws Exception{rows.put(k,v instanceof JSONObject?Json.copy((JSONObject)v):v);}
  public void remove(String k){rows.remove(k);}public List<String> keys(String p){List<String> r=new ArrayList<>();for(String k:rows.keySet())if(k.startsWith(p))r.add(k);return r;}public void close(){}
 }
 Memory store()throws Exception{Memory m=new Memory();m.put("identity",Json.obj());return m;}
 @Test public void acceptingCallCannotBeDeclinedByBusyGuard()throws Exception{
  JSONObject call=Json.obj("offer",Json.obj("callId","own-call"),"answerWanted",false);
  assertFalse(BackgroundInbox.busy(call,""));assertFalse(BackgroundInbox.busy(call,"own-call"));assertTrue(BackgroundInbox.busy(call,"other-call"));call.put("answerWanted",true);assertTrue(BackgroundInbox.busy(call,"other-call"));
 }
 JSONObject message(String id,String from)throws Exception{return Json.obj("id",id,"sender",from,"chat_id","chat1","text","hello","created",System.currentTimeMillis());}
 @Test public void replayBeforeNotifyCommitAndSuppressDuplicates()throws Exception{
  Memory m=store();List<JSONObject> history=Arrays.asList(message("first","bob"),message("own","alice"));
  assertEquals(1,BackgroundMessages.stage(m,history,"alice",false).length());
  // Process recreation after durable save, before NotificationManager.notify.
  assertEquals(1,BackgroundMessages.stage(m,history,"alice",false).length());
  BackgroundMessages.notified(m,"first");assertEquals(0,BackgroundMessages.stage(m,history,"alice",false).length());
 }
 @Test public void visibleReceiptDoesNotRingLater()throws Exception{Memory m=store();List<JSONObject> rows=Arrays.asList(message("first","bob"));assertEquals(0,BackgroundMessages.stage(m,rows,"alice",true).length());assertEquals(0,BackgroundMessages.stage(m,rows,"alice",false).length());}
 @Test public void deltaHistoryStillReplaysPendingJournalAfterCursorAdvances()throws Exception{Memory m=store();assertEquals(1,BackgroundMessages.stage(m,Arrays.asList(message("first","bob")),"alice",false,false).length());assertEquals(1,BackgroundMessages.stage(m,Collections.emptyList(),"alice",false,false).length());BackgroundMessages.notified(m,"first");assertEquals(0,BackgroundMessages.stage(m,Collections.emptyList(),"alice",false,false).length());assertEquals(1,BackgroundMessages.stage(m,Arrays.asList(message("second","bob")),"alice",false,false).length());}
 void cReset(Memory m,String id)throws Exception{JSONObject c=m.object("background-call:"+id);c.put("state","ringing");c.put("endUI",false);m.put("background-call:"+id,c);}
 void incoming(Memory m,String id,String action,long expires)throws Exception{m.put("trust:bob",Json.obj("device","d-bob","verified",true,"blocked",false,"chats",Json.array("chat1")));m.put("call:d-bob:"+id,Json.obj("expires",System.currentTimeMillis()+Peer.DAY,"closed",false,"chat","chat1"));m.put("signal-event:"+UUID.randomUUID(),Json.obj("expires",expires,"data",Json.obj("callId",id,"action",action,"from","bob","chat","chat1","expires",expires)));}
 @Test public void handoffAnswerAndExpiredCallCannotRing()throws Exception{
  Memory m=store();Peer p=new Peer(m);String id="12345678-1234-1234-1234-123456789abc";incoming(m,id,"offer",System.currentTimeMillis()+60000);
  BackgroundInbox inbox=new BackgroundInbox(p);assertEquals(1,inbox.ringing().size());assertEquals(0,inbox.forUI(false).length());inbox.requestAnswer(id);JSONArray events=inbox.forUI(true);assertEquals(2,events.length());assertTrue(events.getJSONObject(0).getBoolean("nativeAnswer"));assertEquals("answer-request",inbox.forUI(true).getJSONObject(0).getString("action"));inbox.outgoing(Json.obj("callId",id,"action","decline"));assertEquals(0,inbox.forUI(true).length());cReset(m,id);
  JSONObject c=m.object("background-call:"+id);c.put("expires",System.currentTimeMillis()-1);m.put("background-call:"+id,c);assertEquals(0,inbox.ringing().size());assertEquals(1,inbox.ends().length());assertEquals(0,inbox.ringing().size());assertEquals(0,inbox.ends().length());try{inbox.requestAnswer(id);fail("expired accept");}catch(NetworkError e){assertEquals("CALL_ENDED",e.code);}
 }
 @Test public void cancellationAndRevokedTrustRemoveRinging()throws Exception{Memory m=store();Peer p=new Peer(m);String id="12345678-1234-1234-1234-123456789abc";incoming(m,id,"offer",System.currentTimeMillis()+60000);BackgroundInbox inbox=new BackgroundInbox(p);assertEquals(1,inbox.ringing().size());JSONObject trust=m.object("trust:bob");trust.put("blocked",true);m.put("trust:bob",trust);assertEquals(0,inbox.ringing().size());assertEquals(0,inbox.forUI(true).length());}
 @Test public void nativeSignalsKeepReceiveOrderInsteadOfRandomMessageIds()throws Exception {
  Memory m=store();Peer p=new Peer(m);String id="12345678-1234-1234-1234-123456789abc";
  incoming(m,id,"offer",System.currentTimeMillis()+60000);
  for(String key:m.keys("signal-event:"))m.remove(key);
  JSONObject offer=Json.obj("callId",id,"action","offer","from","bob","chat","chat1"),ice=Json.obj("callId",id,"action","ice","from","bob","chat","chat1");
  m.put("signal-event:z",Json.obj("expires",System.currentTimeMillis()+60000,"order",1,"data",offer));
  m.put("signal-event:a",Json.obj("expires",System.currentTimeMillis()+60000,"order",2,"data",ice));
  JSONArray events=new Signaling(p).events();assertEquals("offer",events.getJSONObject(0).getString("action"));assertEquals("ice",events.getJSONObject(1).getString("action"));
 }
}
