package app.sfera.messenger;
import android.content.*;import android.util.Base64;import java.util.*;import java.security.KeyStore;import javax.crypto.*;import javax.crypto.spec.GCMParameterSpec;import org.json.*;import java.net.*;
final class PushAccess {
 static class HttpError extends java.io.IOException{final int status;HttpError(int code){super("HTTP "+code);status=code;}}
 static volatile String visibleAccount="",visibleChat="",visibleCall="";
 static volatile boolean focused;
 static boolean foreground(String account,String chat){return focused&&account.equals(visibleAccount)&&chat.equals(visibleChat);}
 static boolean hasAccount(Context c,String account){try{String origin=c.getSharedPreferences("sfera",0).getString("origin","https://zerpro.online");JSONArray list=accounts(c,origin);for(int i=0;i<list.length();i++)if(account.equals(list.getJSONObject(i).optString("userId")))return true;}catch(Exception ignored){}return false;}
 static JSONArray accounts(Context c,String origin)throws Exception{
  String raw=c.getSharedPreferences("sfera",0).getString("vault:"+origin,null);if(raw==null)return new JSONArray();
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);byte[] bytes=Base64.decode(raw,Base64.NO_WRAP);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,(SecretKey)ks.getKey("sfera-vault",null),new GCMParameterSpec(128,Arrays.copyOf(bytes,12)));
  return new JSONObject(new String(cipher.doFinal(Arrays.copyOfRange(bytes,12,bytes.length)),java.nio.charset.StandardCharsets.UTF_8)).getJSONArray("accounts");
 }
 static JSONObject request(Context c,String origin,String token,String path,String body)throws Exception{return request(c,origin,token,path,body,body==null?"GET":"PUT");}
 static JSONObject request(Context c,String origin,String token,String path,String body,String method)throws Exception{
  app.sfera.messenger.network.CentralPolicy.require(c,origin);URL url=new URL(origin+path);if(!"https".equals(url.getProtocol()))return null;
  HttpURLConnection conn=app.sfera.messenger.network.CentralPolicy.open(c,origin,path);conn.setInstanceFollowRedirects(false);if(BuildConfig.IP_ONLY)conn.setRequestProperty("X-Tamos-Device",ConnectionPolicy.installation(c));conn.setConnectTimeout(3000);conn.setReadTimeout(3000);conn.setRequestMethod(method);conn.setRequestProperty("Authorization","Bearer "+token);
  try{if(body!=null){conn.setRequestMethod(method);conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/json");try(java.io.OutputStream out=conn.getOutputStream()){out.write(body.getBytes(java.nio.charset.StandardCharsets.UTF_8));}}
   int code=conn.getResponseCode();if(code<200||code>=300)throw new HttpError(code);try(java.io.InputStream in=conn.getInputStream();java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){byte[] buffer=new byte[4096];int n;while((n=in.read(buffer))!=-1){app.sfera.messenger.network.CentralPolicy.require(c,origin);if(out.size()+n>262144)throw new java.io.IOException("Response too large");out.write(buffer,0,n);}return new JSONObject(out.toString("UTF-8"));}
  }finally{app.sfera.messenger.network.CentralPolicy.release(conn);}
 }
 static JSONObject message(Context c,String account,String id)throws Exception{
  String origin=c.getSharedPreferences("sfera",0).getString("origin","https://zerpro.online");JSONArray list=accounts(c,origin);
  for(int i=0;i<list.length();i++){JSONObject a=list.getJSONObject(i);if(account.equals(a.optString("userId")))return request(c,origin,a.getString("token"),"/api/push/message/"+id,null);}return null;
 }
 static JSONObject action(Context c,String account,String path,String body,String method)throws Exception{
  String origin=c.getSharedPreferences("sfera",0).getString("origin","https://zerpro.online");JSONArray list=accounts(c,origin);
  for(int i=0;i<list.length();i++){JSONObject a=list.getJSONObject(i);if(account.equals(a.optString("userId")))return request(c,origin,a.getString("token"),path,body,method);}return null;
 }
 static void register(Context c,String token){if(token==null||token.isEmpty()||app.sfera.messenger.network.CentralPolicy.strict(c))return;NotificationWork.enqueue(c,"register",new JSONObject());}
 private static String tokenHash(String token)throws Exception{return Base64.encodeToString(java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8)),Base64.NO_WRAP);}
 static boolean registrationCurrent(Context c,String account){try{String token=PushIntegration.token(c);if(token.isEmpty()||!hasAccount(c,account))return false;String origin=c.getSharedPreferences("sfera",0).getString("origin","https://zerpro.online");return tokenHash(token).equals(c.getSharedPreferences("sfera-push-registration",0).getString(origin+":"+account,""));}catch(Exception e){return false;}}
 static void registerNow(Context c){try{
  String token=PushIntegration.token(c);if(token.isEmpty())return;
  String origin=c.getSharedPreferences("sfera",0).getString("origin","https://zerpro.online");JSONArray list=accounts(c,origin);boolean retry=false;
  for(int i=0;i<list.length();i++){
   JSONObject a=list.getJSONObject(i);String account=a.optString("userId"),key=origin+":"+account;
   try{
    JSONObject result=request(c,origin,a.getString("token"),"/api/push/device",new JSONObject().put("token",token).toString());if(result==null)throw new java.io.IOException();
    c.getSharedPreferences("sfera-push-registration",0).edit().putString(key,tokenHash(token)).apply();NotificationState.log(c,"registration",account,"registered");
   }catch(Exception e){c.getSharedPreferences("sfera-push-registration",0).edit().remove(key).apply();
    boolean rejected=e instanceof HttpError&&(((HttpError)e).status==401||((HttpError)e).status==403);
    NotificationState.log(c,"registration",account,rejected?"registration-rejected":"failed");if(!rejected)retry=true;
   }
  }
  if(retry)throw new java.io.IOException();
 }catch(Exception e){throw new IllegalStateException("Registration unavailable");}}
}
