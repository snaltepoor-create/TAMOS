package app.sfera.messenger.network;
import org.json.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
final class Json {
    // Do not depend on a particular JSONObject implementation's map order.
    static final class Ordered extends JSONObject {
        final LinkedHashSet<String> order=new LinkedHashSet<>();
        @Override public JSONObject put(String k,Object v)throws JSONException{super.put(k,v);if(v==null)order.remove(k);else order.add(k);return this;}
        @Override public JSONObject put(String k,int v)throws JSONException{super.put(k,v);order.add(k);return this;}
        @Override public JSONObject put(String k,long v)throws JSONException{super.put(k,v);order.add(k);return this;}
        @Override public JSONObject put(String k,boolean v)throws JSONException{super.put(k,v);order.add(k);return this;}
        @Override public Iterator<String> keys(){return order.iterator();}
        @Override public Object remove(String k){order.remove(k);return super.remove(k);}
    }
    static JSONObject obj(Object... pairs) throws Exception { JSONObject o=new Ordered();for(int i=0;i<pairs.length;i+=2)o.put((String)pairs[i],pairs[i+1]==null?JSONObject.NULL:pairs[i+1]);return o; }
    static JSONArray array(Object... values) {return new JSONArray(Arrays.asList(values));}
    static JSONObject copy(JSONObject v) throws Exception {return new JSONObject(v.toString());}
    static boolean id(Object v){return v instanceof String&&((String)v).matches("[a-zA-Z0-9_-]{1,80}");}
    static String hash(Object v) throws Exception {byte[] d=MessageDigest.getInstance("SHA-256").digest((v instanceof String?(String)v:encode(v)).getBytes(StandardCharsets.UTF_8));StringBuilder b=new StringBuilder();for(byte x:d)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();}
    // JSON.stringify-compatible: Android's JSONObject.toString escapes '/' and
    // would change invitation signatures/hashes. Preserve insertion order.
    static String encode(Object v) throws Exception {
        if(v==null||v==JSONObject.NULL)return "null";
        if(v instanceof String){String s=(String)v;StringBuilder b=new StringBuilder("\"");for(int i=0;i<s.length();i++){char c=s.charAt(i);switch(c){case '"':b.append("\\\"");break;case '\\':b.append("\\\\");break;case '\n':b.append("\\n");break;case '\r':b.append("\\r");break;case '\t':b.append("\\t");break;case '\b':b.append("\\b");break;case '\f':b.append("\\f");break;default:if(c<32||(Character.isSurrogate(c)&&!(Character.isHighSurrogate(c)&&i+1<s.length()&&Character.isLowSurrogate(s.charAt(i+1)))&&!(Character.isLowSurrogate(c)&&i>0&&Character.isHighSurrogate(s.charAt(i-1)))))b.append(String.format(Locale.ROOT,"\\u%04x",(int)c));else b.append(c);}}return b.append('"').toString();}
        if(v instanceof JSONObject){JSONObject o=(JSONObject)v;List<String> p=new ArrayList<>();Iterator<String> keys=o.keys();while(keys.hasNext()){String k=keys.next();p.add(encode(k)+":"+encode(o.get(k)));}return "{"+String.join(",",p)+"}";}
        if(v instanceof JSONArray){JSONArray a=(JSONArray)v;List<String> p=new ArrayList<>();for(int i=0;i<a.length();i++)p.add(encode(a.get(i)));return "["+String.join(",",p)+"]";}
        if(v instanceof Boolean)return v.toString();
        if(v instanceof Number){double n=((Number)v).doubleValue();if(!Double.isFinite(n)||Math.abs(n)>9007199254740991d)throw new NetworkError("INVALID_ARGUMENT");return Math.floor(n)==n?Long.toString(((Number)v).longValue()):v.toString();}
        throw new NetworkError("INVALID_ARGUMENT");
    }
    static void fields(JSONObject o,String... allowed)throws Exception{Set<String> keys=new HashSet<>(Arrays.asList(allowed));Iterator<String> it=o.keys();while(it.hasNext())if(!keys.contains(it.next()))throw new NetworkError("INVALID_ARGUMENT");}
    static String string(JSONObject o,String k,int max)throws Exception{Object v=o.opt(k);if(!(v instanceof String)||((String)v).length()>max)throw new NetworkError("INVALID_ARGUMENT");return (String)v;}
}
