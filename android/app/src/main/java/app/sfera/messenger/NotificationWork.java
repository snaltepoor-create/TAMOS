package app.sfera.messenger;

import android.app.job.*;
import android.content.*;
import android.os.*;
import org.json.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import android.util.Base64;
import java.security.KeyStore;

/** Durable network work survives Firebase's short onMessageReceived callback. */
public class NotificationWork extends JobService {
 private static final int JOB=4192;
 public static void pause(Context c){c.getSystemService(JobScheduler.class).cancel(JOB);}
 private volatile boolean stopped;private static volatile boolean running;
 private static JSONArray read(Context c)throws Exception{
  String encoded=c.getSharedPreferences("sfera-notification-work",0).getString("queue",null);if(encoded==null)return new JSONArray();
  byte[] data=Base64.decode(encoded,Base64.NO_WRAP);KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,(SecretKey)ks.getKey("sfera-vault",null),new GCMParameterSpec(128,java.util.Arrays.copyOf(data,12)));return new JSONArray(new String(cipher.doFinal(java.util.Arrays.copyOfRange(data,12,data.length)),java.nio.charset.StandardCharsets.UTF_8));
 }
 private static void write(Context c,JSONArray queue)throws Exception{
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);SecretKey key=(SecretKey)ks.getKey("sfera-vault",null);if(key==null)return;
  Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key);java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();out.write(cipher.getIV());out.write(cipher.doFinal(queue.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8)));c.getSharedPreferences("sfera-notification-work",0).edit().putString("queue",Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP)).commit();
 }
 static synchronized void enqueue(Context c,String type,JSONObject data){try{
  JSONArray queue=read(c);String key=type+":"+data.optString("account")+":"+data.optString("id",data.optString("callId"))+":"+data.optString("stage");
  for(int i=0;i<queue.length();i++)if(key.equals(queue.getJSONObject(i).optString("key"))){if(!running)schedule(c);return;}
  if(queue.length()>=200){NotificationState.log(c,"queue","","full");return;}
  queue.put(new JSONObject().put("key",key).put("type",type).put("data",data).put("created",System.currentTimeMillis()));write(c,queue);if(!running)schedule(c);
 }catch(Exception e){NotificationState.log(c,"queue","","storage-failed");}}
 public static synchronized void resume(Context c){try{if(!running&&first(c)!=null)schedule(c);}catch(Exception e){NotificationState.log(c,"queue","","storage-failed");}}
 static void schedule(Context c){if(app.sfera.messenger.network.CentralPolicy.strict(c))return;JobScheduler scheduler=c.getSystemService(JobScheduler.class);JobInfo.Builder builder=new JobInfo.Builder(JOB,new ComponentName(c,NotificationWork.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setBackoffCriteria(10000,JobInfo.BACKOFF_POLICY_EXPONENTIAL);if(Build.VERSION.SDK_INT>=31)builder.setExpedited(true);else builder.setOverrideDeadline(0);if(scheduler.schedule(builder.build())==JobScheduler.RESULT_FAILURE&&Build.VERSION.SDK_INT>=31)scheduler.schedule(builder.setExpedited(false).build());}
 private static synchronized JSONObject first(Context c)throws Exception{JSONArray q=read(c);for(int i=0;i<q.length();i++){JSONObject item=q.getJSONObject(i);if(java.util.Arrays.asList("call","decline","action").contains(item.optString("type")))return item;}return q.length()==0?null:q.getJSONObject(0);}
 private static synchronized void remove(Context c,String key)throws Exception{JSONArray q=read(c);for(int i=q.length()-1;i>=0;i--)if(key.equals(q.getJSONObject(i).getString("key")))q.remove(i);write(c,q);}
 @Override public boolean onStartJob(JobParameters params){if(app.sfera.messenger.network.CentralPolicy.strict(this))return false;stopped=false;running=true;new Thread(()->{boolean retry=false;try{for(int i=0;i<200&&!stopped;i++){if(app.sfera.messenger.network.CentralPolicy.strict(this))break;JSONObject job=first(this);if(job==null)break;JSONObject data=job.getJSONObject("data");String type=job.getString("type"),account=data.optString("account");if(System.currentTimeMillis()-job.getLong("created")>86400000L){remove(this,job.getString("key"));continue;}
   try{if(type.equals("register"))PushAccess.registerNow(this);else if(PushAccess.hasAccount(this,account)){
    if(type.equals("ack")){if(PushAccess.action(this,account,"/api/push/events/"+data.getString("id"),new JSONObject().put("stage",data.getString("stage")).toString(),"POST")==null)throw new java.io.IOException();}
    if(type.equals("call"))CallNotifications.validateAndShow(this,data);
    if(type.equals("action"))MessageActionReceiver.perform(this,data);
    if(type.equals("decline")){if(PushAccess.action(this,account,"/api/calls/"+data.getString("id")+"/decline","{}","POST")==null)throw new java.io.IOException();}
   }}catch(Exception e){if(e instanceof PushAccess.HttpError&&((PushAccess.HttpError)e).status>=400&&((PushAccess.HttpError)e).status<500&&((PushAccess.HttpError)e).status!=429){NotificationState.log(this,data.optString("id"),account,"action-rejected");remove(this,job.getString("key"));continue;}retry=true;NotificationState.log(this,data.optString("id",data.optString("callId")),account,"network-retry");break;}
   remove(this,job.getString("key"));
  }}catch(Exception e){retry=true;}synchronized(NotificationWork.class){running=false;try{retry=retry||first(this)!=null;}catch(Exception ignored){}if(!stopped)jobFinished(params,retry&&!app.sfera.messenger.network.CentralPolicy.strict(this));}},"sfera-notification-work").start();return true;}
 @Override public boolean onStopJob(JobParameters params){stopped=true;running=false;return !app.sfera.messenger.network.CentralPolicy.strict(this);}
}
