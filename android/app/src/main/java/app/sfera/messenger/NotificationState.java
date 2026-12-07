package app.sfera.messenger;

import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;

/** Bounded diagnostics contain identifiers and stages, never tokens or message text. */
final class NotificationState {
 static final String[] CHANNELS={"sfera-direct","sfera-group","sfera-channel","sfera-calls","calls","sfera-security"};
 static void channels(Context c){
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  String[] labels={NativeLocale.text("Личные сообщения"),NativeLocale.text("Группы"),NativeLocale.text("Каналы"),NativeLocale.text("Входящие звонки"),NativeLocale.text("Активные звонки"),NativeLocale.text("Безопасность аккаунта")};
  for(int i=0;i<CHANNELS.length;i++){
   // Keep existing IDs: Android retains the user's sound, importance and DND choices.
   NotificationChannel channel=new NotificationChannel(CHANNELS[i],labels[i],i==4?NotificationManager.IMPORTANCE_LOW:NotificationManager.IMPORTANCE_HIGH);
   if(i==3){channel.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE),new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());channel.enableVibration(true);}
   nm.createNotificationChannel(channel);
  }
 }
 static synchronized void log(Context c,String id,String account,String stage){log(c,id,account,stage,null);}
 private static synchronized void log(Context c,String id,String account,String stage,JSONObject event){
   try{SharedPreferences p=c.getSharedPreferences("sfera-notification-state",0);JSONArray rows=new JSONArray(p.getString("log","[]")),out=new JSONArray();for(int i=Math.max(0,rows.length()-99);i<rows.length();i++)out.put(rows.get(i));JSONObject entry=new JSONObject().put("id",id).put("account",account).put("stage",stage).put("at",System.currentTimeMillis());if(event!=null)entry.put("source",event.optString("_source","local")).put("kind",event.optString("type")).put("subject",event.optString("callId",event.optString("message",event.optString("securityId"))));out.put(entry);p.edit().putString("log",out.toString()).commit();android.util.Log.i("SferaNotifications",stage+" event="+id);}catch(JSONException ignored){}
 }
 static void stage(Context c,JSONObject data,String stage){
  log(c,data.optString("eventId",data.optString("message",data.optString("callId","local"))),data.optString("account"),stage,data);
  if(data.optString("eventId").matches("[a-f0-9-]{36}")&&java.util.Arrays.asList("received","posted","acted","blocked","suppressed","duplicate","expired","failed").contains(stage))try{NotificationWork.enqueue(c,"ack",new JSONObject().put("account",data.optString("account")).put("id",data.getString("eventId")).put("stage",stage));}catch(JSONException ignored){}
 }
 static synchronized boolean seen(Context c,String key,boolean remember){
  SharedPreferences p=c.getSharedPreferences("sfera-notification-state",0);long now=System.currentTimeMillis();
  try{JSONObject seen=new JSONObject(p.getString("seen","{}"));boolean found=seen.optLong(key)>now-7*86400000L;if(remember&&!found){JSONObject trimmed=new JSONObject();java.util.Iterator<String> keys=seen.keys();int n=0;while(keys.hasNext()){String k=keys.next();if(seen.optLong(k)>now-7*86400000L&&n++<1000)trimmed.put(k,seen.getLong(k));}trimmed.put(key,now);p.edit().putString("seen",trimmed.toString()).commit();}return found;}catch(JSONException e){return false;}
 }
 static String status(Context c){try{
  channels(c);NotificationManager nm=c.getSystemService(NotificationManager.class);JSONArray rows=new JSONArray();for(String id:CHANNELS){NotificationChannel ch=nm.getNotificationChannel(id);rows.put(new JSONObject().put("id",id).put("name",ch.getName()).put("importance",ch.getImportance()));}
  return new JSONObject().put("enabled",nm.areNotificationsEnabled()).put("fullScreen",Build.VERSION.SDK_INT<34||nm.canUseFullScreenIntent()).put("channels",rows).put("manufacturer",Build.MANUFACTURER).put("model",Build.MODEL).put("android",Build.VERSION.RELEASE).put("firebase",PushIntegration.configured()).put("firebaseActive",PushIntegration.enabled(c)).put("tokenPresent",!PushIntegration.token(c).isEmpty()).put("callService",CallService.active).put("log",new JSONArray(c.getSharedPreferences("sfera-notification-state",0).getString("log","[]"))).toString();
 }catch(Exception e){return "{}";}}
 static boolean allowed(Context c,String channel){NotificationManager nm=c.getSystemService(NotificationManager.class);NotificationChannel ch=nm.getNotificationChannel(channel);return nm.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);}
}
