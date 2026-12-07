// Java, DiscoveryCanonicalTest.java, exact CJS public vectors; no mock signature verification claims.
package app.sfera.messenger.network;
import org.json.*;
import org.junit.Test;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import static org.junit.Assert.*;

public class DiscoveryCanonicalTest {
 @Test public void exactCjsCanonicalAndDigest()throws Exception{
  Path file=Paths.get("../../tests/fixtures/discovery-public-vectors.json");
  JSONArray rows=new JSONArray(new String(Files.readAllBytes(file),StandardCharsets.UTF_8));assertTrue(rows.length()>=4);
  for(int n=0;n<rows.length();n++){JSONObject v=rows.getJSONObject(n),c=v.getJSONObject("card");String canonical=Discovery.body(c);assertEquals(v.getString("label"),v.getString("canonical"),canonical);assertEquals(v.getString("digest"),Json.hash(canonical));assertEquals(v.getString("ownerText"),Discovery.endorsementText(c.getString("digest")));assertEquals(v.getString("deviceText"),Discovery.deviceText(c.getString("digest")));}
 }
 @Test public void safeIntegersAndSurrogates()throws Exception{
  assertEquals(4L,Discovery.integer(4.0));for(Object value:new Object[]{"4",1.5,Double.NaN,9007199254740992d,JSONObject.NULL}){try{Discovery.integer(value);fail("Malformed number accepted");}catch(NetworkError expected){assertEquals("INVALID_INVITATION",expected.code);}}
  assertEquals("\"/👋\\ud800\"",Json.encode("/👋\ud800"));
 }
}
