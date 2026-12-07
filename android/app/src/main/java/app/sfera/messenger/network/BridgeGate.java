package app.sfera.messenger.network;
import java.net.URI;
import java.util.*;
import org.json.*;
final class BridgeGate {
    static String origin(String value)throws NetworkError{try{URI u=new URI(value);String h=u.getHost();int p=u.getPort();if(!"https".equals(u.getScheme())||h==null||u.getUserInfo()!=null||p>65535)throw new Exception();return "https://"+h.toLowerCase(Locale.ROOT)+(p==-1||p==443?"":":"+p);}catch(Exception e){throw new NetworkError("ORIGIN_REJECTED");}}
    static void source(String expected,String source,String current,boolean frame)throws Exception{if(!frame||!expected.equals(origin(source))||!expected.equals(origin(current)))throw new NetworkError("ORIGIN_REJECTED");}
    static void flag(String action,boolean enabled,boolean existing)throws Exception{if(!enabled&&!Arrays.asList("account","status","enable","local","devices").contains(action)&&!(existing&&Arrays.asList("seal","open","reconcile").contains(action)))throw new NetworkError("UNSUPPORTED");}
    static void value(String action,Object value)throws Exception{
        if(Arrays.asList("status","plans","resume","signal-events","ice-get","ice-policy","reputation").contains(action)){if(value!=null&&value!=JSONObject.NULL)throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("history")){if(!Json.id(value))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("mode")){if(!(value instanceof String)||!Arrays.asList("centralized","automatic","decentralized").contains(value))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(!(value instanceof JSONObject))throw new NetworkError("INVALID_ARGUMENT");
        JSONObject v=(JSONObject)value;
        if(action.equals("devices")){DeviceApi.validate(v);return;}if(action.equals("file")){AttachmentTransfers.validateCall(v);return;}
        if(action.equals("background")){Json.fields(v,"op");if(!Arrays.asList("status","enable","disable","quiet-start","quiet-state","quiet-stop").contains(v.getString("op")))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("account")){Json.fields(v,"op");if(!Arrays.asList("state","bind","probe").contains(v.getString("op")))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("conference")){Json.fields(v,"op","community","members","clients","card","peer","device");if(v.has("device")&&!Json.id(v.opt("device")))throw new NetworkError("INVALID_ARGUMENT");return;}if(action.equals("community")){Json.fields(v,"op","id","title","description","kind","user","role");return;}if(action.equals("local")){LocalProfile.validate(v);return;}
        if(action.equals("enable")){Json.fields(v,"enabled","config");if(!(v.opt("enabled") instanceof Boolean)||(v.getBoolean("enabled")&&!(v.opt("config") instanceof JSONObject)))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("call-ready")){Peer.context(v);return;}
        if(action.equals("invitation")){Peer.context(v);return;}
        if(action.equals("inspect")||action.equals("accept")||action.equals("restore")){Json.fields(v,"card","context","fingerprint");if(!(v.opt("card") instanceof String||v.opt("card") instanceof JSONObject)||Json.encode(v.get("card")).getBytes(java.nio.charset.StandardCharsets.UTF_8).length>16384||!(v.opt("context") instanceof JSONObject))throw new NetworkError("INVALID_ARGUMENT");Peer.context(v.getJSONObject("context"));if(action.equals("accept")||action.equals("restore"))Json.string(v,"fingerprint",100);return;}
        if(action.equals("signal")){Json.fields(v,"id","peer","chat","signal","device");if(v.has("device")&&(!Json.id(v.opt("device"))||!v.getJSONObject("signal").has("room")))throw new NetworkError("INVALID_ARGUMENT");if(!Json.id(v.opt("id"))||!Json.id(v.opt("peer"))||!Json.id(v.opt("chat")))throw new NetworkError("INVALID_ARGUMENT");Signaling.validate(v.getJSONObject("signal"),System.currentTimeMillis());return;}
        if(action.equals("ice-set")){IceConfig.validate(v);return;}
        if(action.equals("group-create")){Json.fields(v,"chat","members");if(!Json.id(v.opt("chat"))||v.getJSONArray("members").length()>8)throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("group-inspect")||action.equals("group-confirm")){Json.fields(v,"card","digest");if(Json.encode(v.opt("card")).length()>8192)throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("send")){Json.fields(v,"id","user","chat","peer","kind","payload","created","status","transport","error","attachment","storageCopies","storageExpires","storageError","errorCode","members","recipients","community");if(v.has("attachment")&&!v.isNull("attachment"))throw new NetworkError("INVALID_ARGUMENT");if(v.optBoolean("community"))Communities.rowSchema(v);else if("group".equals(v.optString("kind")))Groups.rowSchema(v);else Peer.rowSchema(v);return;}
        if(action.equals("seal")){Json.fields(v,"key","value");Json.string(v,"key",200);if(!v.has("value"))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("open")){Json.fields(v,"key","ref");Json.string(v,"key",200);if(!Json.id(v.opt("ref")))throw new NetworkError("INVALID_ARGUMENT");return;}
        if(action.equals("reconcile")){Json.fields(v,"refs");JSONArray refs=v.getJSONArray("refs");if(refs.length()>4096)throw new NetworkError("INVALID_ARGUMENT");for(int n=0;n<refs.length();n++)if(!Json.id(refs.get(n)))throw new NetworkError("INVALID_ARGUMENT");return;}
        throw new NetworkError("INVALID_ARGUMENT");
    }
}
