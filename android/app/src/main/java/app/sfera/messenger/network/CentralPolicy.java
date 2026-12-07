package app.sfera.messenger.network;
import app.sfera.messenger.NativeLocale;
import android.content.Context;
import android.content.SharedPreferences;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ConcurrentHashMap;

/** Applied before every native central request; disabled experiments preserve normal networking. */
public final class CentralPolicy {
    private CentralPolicy(){}
    private static final ConcurrentHashMap<HttpURLConnection,String> requests=new ConcurrentHashMap<>();
    public static synchronized HttpURLConnection open(Context c,String origin,String path)throws IOException {
        require(c,origin);
        URL url = new URL(app.sfera.messenger.ConnectionPolicy.target(origin + path));
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        requests.put(connection,origin);return connection;
    }
    public static void release(HttpURLConnection connection){if(connection!=null){requests.remove(connection);connection.disconnect();}}
    public static synchronized void cancel(String origin){for(HttpURLConnection connection:requests.keySet())if(origin.equals(requests.get(connection)))release(connection);}
    static SharedPreferences preferences(Context c,String origin)throws Exception {
        return c.getSharedPreferences("sfera-p2p-public-"+Json.hash(BridgeGate.origin(origin)),0);
    }
    public static boolean strict(Context c,String origin){
        if(app.sfera.messenger.BuildConfig.P2P_INTERNET_ONLY)return true;
        try{SharedPreferences p=preferences(c,origin);if(!p.getBoolean("enabled",false))return false;
            String mode=p.getString("mode","centralized");
            return !"centralized".equals(mode)&&!"automatic".equals(mode);
        }catch(Exception e){return true;}
    }
    public static boolean strict(Context c){return strict(c,c.getSharedPreferences("sfera",0).getString("origin",app.sfera.messenger.ConnectionPolicy.ENDPOINT));}
    public static boolean centralOnly(Context c,String origin){
        if(app.sfera.messenger.BuildConfig.P2P_INTERNET_ONLY)return false;
        try{SharedPreferences prefs=preferences(c,origin);return !prefs.getBoolean("enabled",false)||"centralized".equals(prefs.getString("mode","centralized"));}
        catch(Exception e){return false;}
    }
    public static void require(Context c,String origin)throws IOException {
        if(strict(c,origin))throw new IOException(NativeLocale.text("Центральная сеть отключена в режиме Decentralized"));
    }
}
