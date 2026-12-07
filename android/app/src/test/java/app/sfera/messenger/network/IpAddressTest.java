package app.sfera.messenger.network;
import org.junit.Test;import static org.junit.Assert.*;
public class IpAddressTest {
 @Test public void onlyLiteralAddressesAreAccepted(){for(String value:new String[]{"178.255.127.35","127.0.0.1","::1","[2001:db8::1]"})assertTrue(value,IpAddress.literal(value));for(String value:new String[]{"zerpro.online","one.example","localhost","999.1.1.1","127.0.0","1.2.3.4.example","::not-an-ip","1.2.3.4:443","1.2.3.-1"})assertFalse(value,IpAddress.literal(value));}
}
