// Java, ConnectionPolicy.java, old origins are local storage identifiers; remote TLS always validates the IP certificate.
package app.sfera.messenger;
import java.net.*;
public final class ConnectionPolicy {
 public static final String ENDPOINT="https://2.27.106.110";
 public static synchronized String installation(android.content.Context context){
  android.content.SharedPreferences p=context.getSharedPreferences("tamos-connection",0);String id=p.getString("installation",null);if(id!=null&&id.matches("[a-f0-9]{64}"))return id;
  String origin=context.getSharedPreferences("sfera",0).getString("origin",ENDPOINT);try{String cookies=android.webkit.CookieManager.getInstance().getCookie(origin);if(cookies!=null)for(String pair:cookies.split(";")){String value=pair.trim();if(value.startsWith("sfera_device=")&&value.substring(13).matches("[a-f0-9]{64}"))id=value.substring(13);}}catch(Exception ignored){}
  if(id==null||!id.matches("[a-f0-9]{64}")){byte[] random=new byte[32];new java.security.SecureRandom().nextBytes(random);StringBuilder hex=new StringBuilder();for(byte b:random)hex.append(String.format("%02x",b&255));id=hex.toString();}if(!p.edit().putString("installation",id).commit())throw new IllegalStateException("Не удалось сохранить ID установки");return id;
 }
 public static String target(String value) throws java.io.IOException {
  if (!BuildConfig.IP_ONLY) return value;
  try {
   URI uri = new URI(value);
   String host = uri.getHost();
   String scheme = uri.getScheme();
   if (host == null || uri.getUserInfo() != null || !("https".equals(scheme) || "wss".equals(scheme))) {
    throw new IllegalArgumentException();
   }
   if (isLegacyCentral(uri)) {
    String base = "wss".equals(scheme) ? ENDPOINT.replace("https:", "wss:") : ENDPOINT;
    String query = uri.getRawQuery();
    uri = new URI(base + uri.getRawPath() + (query == null ? "" : "?" + query));
   }
   if (!app.sfera.messenger.network.IpAddress.literal(uri.getHost().replace("[", "").replace("]", ""))) {
    throw new IllegalArgumentException();
   }
   return uri.toASCIIString();
  } catch (Exception error) {
   throw new java.io.IOException("TAMOS: требуется защищённый IP-адрес", error);
  }
 }

 private static boolean isLegacyCentral(URI uri) {
  String host = uri.getHost();
  if ("2.27.106.220".equals(host) && uri.getPort() == 8443) return true;
  if ("zerpro.online".equals(host) || "sfera-178-255-127-35.sslip.io".equals(host)) return true;
  return "app.tamos.messenger".equals(BuildConfig.APPLICATION_ID)
      && "178.255.127.35".equals(host)
      && (uri.getPort() == -1 || uri.getPort() == 443);
 }

 private ConnectionPolicy(){}
}
