package app.sfera.messenger.network;
import org.json.*;
import org.junit.*;
import static org.junit.Assert.*;

public class BridgeGateDeviceRouteTest {
    JSONObject signal(boolean room)throws Exception{long now=System.currentTimeMillis();JSONObject s=Json.obj("callId","12345678-1234-1234-1234-123456789012","action","heartbeat","created",now,"expires",now+60000,"video",false,"payload",JSONObject.NULL);if(room)s.put("room",new JSONObject());return Json.obj("id","12345678-1234-1234-1234-123456789012","peer","test-user","chat","test-chat","device","test-device","signal",s);}
    @Test public void conferenceDeviceRouteReachesAuthenticatedValidator()throws Exception{BridgeGate.value("conference",Json.obj("op","ready","peer","test-user","device","test-device","card",new JSONObject()));}
    @Test public void conferenceSignalAcceptsExplicitDevice()throws Exception{BridgeGate.value("signal",signal(true));}
    @Test public void ordinarySignalCannotSelectAnotherDevice()throws Exception{try{BridgeGate.value("signal",signal(false));fail("Accepted ordinary route override");}catch(NetworkError e){assertEquals("INVALID_ARGUMENT",e.code);}}
    @Test public void malformedDeviceAndUnknownFieldRemainRejected()throws Exception{try{BridgeGate.value("signal",signal(true).put("device","/bad"));fail("Accepted malformed device");}catch(NetworkError e){assertEquals("INVALID_ARGUMENT",e.code);}try{BridgeGate.value("conference",Json.obj("op","ready","device","test-device","unsafe",true));fail("Accepted unknown field");}catch(NetworkError e){assertEquals("INVALID_ARGUMENT",e.code);}}
}
