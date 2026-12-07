package app.sfera.messenger.network;
import org.junit.Test;
import static org.junit.Assert.*;
public class RoutePolicyTest {
 @Test public void loadAndFailuresReduceLocalWeight(){assertTrue(RoutePolicy.weight(100,0,4,0,20000)<RoutePolicy.weight(100,0,0,0,20000));assertTrue(RoutePolicy.weight(100,3,0,0,20000)<RoutePolicy.weight(100,0,0,0,20000));assertTrue(RoutePolicy.weight(100,0,0,19000,20000)<RoutePolicy.weight(100,0,0,0,20000));}
 @Test public void boundedExclusionRequiresRepeatedFailures(){assertEquals(0,RoutePolicy.cooldown(2,1000));assertEquals(31000,RoutePolicy.cooldown(3,1000));assertEquals(61000,RoutePolicy.cooldown(20,1000));assertFalse(RoutePolicy.FAILURES.contains("BLOB_PERMISSION"));}
 @Test public void sharedHostTestIsExplicitAndDoesNotPermitPrivateInternetAddress()throws Exception{NetworkConfigTest helper=new NetworkConfigTest();org.json.JSONObject c=helper.config();c.getJSONArray("nodes").getJSONObject(1).put("url","wss://"+helper.firstHost()+":444");helper.rejects(c);c.put("sharedHostTest",true);NetworkConfig.validate(c);c.getJSONArray("nodes").getJSONObject(1).put("url","wss://192.168.1.1:444");helper.rejects(c);}
}
