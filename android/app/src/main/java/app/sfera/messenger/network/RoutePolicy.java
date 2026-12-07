package app.sfera.messenger.network;
import java.util.*;
/** Local health/load score, never a substitute for TLS, pin or admission. */
final class RoutePolicy {
 static final Set<String> FAILURES=new HashSet<>(Arrays.asList("NETWORK_UNAVAILABLE","STORAGE_DISK","BLOB_IO","BLOB_INTEGRITY","BLOB_FULL"));
 static double weight(double rtt,int failures,int inFlight,long last,long now){return 1/(Math.max(20,rtt)*(1+failures)*(1+inFlight))*(now-last<10000?.25:1);}
 static long cooldown(int failures,long now){return failures>=3?now+Math.min(60000,10000L*failures):0;}
}
