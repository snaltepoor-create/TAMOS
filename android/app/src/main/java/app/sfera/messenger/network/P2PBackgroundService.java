package app.sfera.messenger.network;
import app.sfera.messenger.NativeLocale;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.*;
import app.sfera.messenger.MainActivity;
import app.sfera.messenger.R;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;

/** Explicit opt-in foreground transport. Owns no second user Outbox and never opens microphone/camera. */
public final class P2PBackgroundService extends Service {
 static final String PREF="sfera-p2p-background",NETWORK="p2p-network",MESSAGES="p2p-messages",CALLS="p2p-incoming-ringtone";
 public static volatile boolean running;private static volatile long drains,wakeMs,wakeMaxMs,starts,systemRestarts,taskRemoved,answerRequests,answerStaged,answerRejected;private static volatile String answerError;
 private NetworkBridge owner;private PowerManager.WakeLock wake;
 private final ScheduledExecutorService events=Executors.newSingleThreadScheduledExecutor();
 private final java.util.concurrent.atomic.AtomicBoolean drainQueued=new java.util.concurrent.atomic.AtomicBoolean();
 private void requestDrain(){if(!drainQueued.compareAndSet(false,true))return;try{events.execute(()->{drainQueued.set(false);drain();});}catch(RejectedExecutionException ignored){drainQueued.set(false);}}
 private final Set<String> shownCalls=new HashSet<>();
 static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,0);}
 public static JSONObject state(Context c)throws Exception{return Json.obj("enabled",prefs(c).getBoolean("enabled",false),"running",running,"notifications",c.getSystemService(NotificationManager.class).areNotificationsEnabled(),"batteryExempt",c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName()),"forceStopRequiresOpen",true,"activity",Json.obj("drains",drains,"wakeMs",wakeMs,"wakeMaxMs",wakeMaxMs,"starts",starts,"systemRestarts",systemRestarts,"taskRemoved",taskRemoved,"maintenanceSeconds",5,"answerRequests",answerRequests,"answerStaged",answerStaged,"answerRejected",answerRejected,"answerError",answerError),"error",prefs(c).getString("error",null));}
 static void change(Context c,String origin,boolean enabled)throws Exception{
  if(enabled&&!c.getSystemService(NotificationManager.class).areNotificationsEnabled())throw new NetworkError("NOTIFICATIONS_DISABLED");
  if(!prefs(c).edit().putBoolean("enabled",enabled).putString("origin",origin).commit())throw new NetworkError("SECURE_STORAGE_LOCKED");
  if(enabled){try{c.startForegroundService(new Intent(c,P2PBackgroundService.class));}catch(Exception e){prefs(c).edit().putBoolean("enabled",false).commit();throw new NetworkError("BACKGROUND_START_DENIED");}}
  else c.startService(new Intent(c,P2PBackgroundService.class).setAction("stop"));
 }
 static boolean centralized(Context c){try{return CentralPolicy.preferences(c,prefs(c).getString("origin","")).getString("mode","centralized").equals("centralized");}catch(Exception e){return true;}}
 public static void resume(Context c){if(prefs(c).getBoolean("enabled",false)&&!centralized(c))try{c.startForegroundService(new Intent(c,P2PBackgroundService.class));}catch(Exception ignored){}}
 public static void answer(Context c,String id){answerRequests++;NetworkBridge owner; synchronized(NetworkBridge.class){owner=NetworkBridge.owners.get(prefs(c).getString("origin",""));}if(owner==null){answerRejected++;answerError="OWNER_UNAVAILABLE";return;}owner.schedule(()->{try{synchronized(owner.lock){owner.start();synchronized(owner.peer){new BackgroundInbox(owner.peer).ingest();new BackgroundInbox(owner.peer).requestAnswer(id);answerStaged++;answerError=null;}}owner.changed();}catch(Exception e){answerRejected++;answerError=e instanceof NetworkError?((NetworkError)e).code:e.getClass().getSimpleName();}});}
 @Override public void onCreate(){super.onCreate();P2PQuietTrace.get(this).resume();NotificationManager nm=getSystemService(NotificationManager.class);
  NotificationChannel network=new NotificationChannel(NETWORK,NativeLocale.text("Связь с узлами Сферы"),NotificationManager.IMPORTANCE_LOW);network.setSound(null,null);nm.createNotificationChannel(network);
  nm.createNotificationChannel(new NotificationChannel(MESSAGES,NativeLocale.text("Сообщения локальной Сферы"),NotificationManager.IMPORTANCE_HIGH));
  NotificationChannel calls=new NotificationChannel(CALLS,NativeLocale.text("Входящие P2P-звонки"),NotificationManager.IMPORTANCE_HIGH);calls.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);calls.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE),new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());nm.createNotificationChannel(calls);
  wake=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Sfera:P2P-receive");wake.setReferenceCounted(false);
 }
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent!=null&&"stop".equals(intent.getAction())){prefs(this).edit().putBoolean("enabled",false).commit();stopSelf();return START_NOT_STICKY;}
  if(!prefs(this).getBoolean("enabled",false)||centralized(this)){stopSelf();return START_NOT_STICKY;}starts++;if(intent==null)systemRestarts++;
  try{
   PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,P2PBackgroundService.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   Notification notice=new Notification.Builder(this,NETWORK).setSmallIcon(R.drawable.ic_notification).setContentTitle(NativeLocale.text("Сфера · фоновая связь")).setContentText(NativeLocale.text("Получение через выбранные узлы · расходует батарею")).setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true).addAction(new Notification.Action.Builder(null,NativeLocale.text("Отключить"),stop).build()).build();
   if(Build.VERSION.SDK_INT>=34)startForeground(410,notice,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(410,notice);
   if(!running){String origin=prefs(this).getString("origin","");owner=NetworkBridge.acquire(this,null,origin,()->null);running=true;P2PQuietTrace.get(this).record("service-start",null);owner.background(true,this::requestDrain);events.scheduleWithFixedDelay(this::drain,0,5,TimeUnit.SECONDS);}
   if(intent!=null&&"decline".equals(intent.getAction()))owner.declineBackground(intent.getStringExtra("p2pCallId"));
   if(intent!=null&&"answer".equals(intent.getAction()))answer(this,intent.getStringExtra("p2pCallId"));
   return START_STICKY;
  }catch(Exception e){running=false;prefs(this).edit().putString("error",e.getClass().getSimpleName()).commit();stopSelf();return START_NOT_STICKY;}
 }
 private void drain(){if(!running||owner==null||owner.closed)return;long started=SystemClock.elapsedRealtime();drains++;try{
  wake.acquire(10000);
  JSONObject data=owner.backgroundSnapshot();NotificationManager nm=getSystemService(NotificationManager.class);
  JSONArray ends=data.getJSONArray("ends");for(int i=0;i<ends.length();i++)MainActivity.endP2pCall(ends.getString(i));
  JSONArray messages=data.getJSONArray("messages");for(int i=0;i<messages.length();i++){JSONObject row=messages.getJSONObject(i);Notification.Builder b=new Notification.Builder(this,MESSAGES).setSmallIcon(R.drawable.ic_notification).setContentTitle(row.optString("sender_name",NativeLocale.text("Сфера"))).setContentText(row.optString("text").isEmpty()?NativeLocale.text("Вложение · ")+(row.optJSONObject("attachment")==null?NativeLocale.text("Файл"):row.getJSONObject("attachment").optString("name",NativeLocale.text("Файл"))):row.optString("text")).setOnlyAlertOnce(true).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(new Notification.Builder(this,MESSAGES).setSmallIcon(R.drawable.ic_notification).setContentTitle(NativeLocale.text("Сфера")).setContentText(NativeLocale.text("Новое сообщение")).build());b.setContentIntent(PendingIntent.getActivity(this,row.getString("chat_id").hashCode(),new Intent(this,MainActivity.class).setData(Uri.parse("sfera-p2p://chat/"+Uri.encode(row.getString("chat_id")))),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));nm.notify("p2p-message:"+row.getString("chat_id"),411,b.build());owner.notificationSent(row.getString("id"));P2PQuietTrace.get(this).record("message-notice",row.optString("client_id"));}
  Set<String> present=new HashSet<>();JSONArray calls=data.getJSONArray("calls");for(int i=0;i<calls.length();i++){JSONObject call=calls.getJSONObject(i),offer=call.getJSONObject("offer");String id=offer.getString("callId");if(owner.callActive){if(BackgroundInbox.busy(call,owner.activeCallId))owner.declineBackground(id);continue;}if(owner.visible)continue;present.add(id);if(shownCalls.contains(id)){observeNotice(nm,id,true);continue;}
   Intent open=new Intent(this,app.sfera.messenger.P2PCallEntryActivity.class).setData(Uri.parse("sfera-p2p://call/"+Uri.encode(id))).putExtra("p2pCallId",id),answer=new Intent(this,P2PBackgroundService.class).setAction("answer").setData(Uri.parse("sfera-p2p://answer/"+Uri.encode(id))).putExtra("p2pCallId",id);
   PendingIntent view=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT),accept=PendingIntent.getService(this,0,answer,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT),reject=PendingIntent.getService(this,0,new Intent(this,P2PBackgroundService.class).setData(Uri.parse("sfera-p2p://decline/"+Uri.encode(id))).setAction("decline").putExtra("p2pCallId",id),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   Notification.Builder b=new Notification.Builder(this,CALLS).setSmallIcon(R.drawable.ic_notification).setContentTitle(offer.optString("name",NativeLocale.text("Сфера"))).setContentText(offer.optBoolean("video")?NativeLocale.text("Входящий видеозвонок"):NativeLocale.text("Входящий звонок")).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PRIVATE).setOnlyAlertOnce(true).setOngoing(true).setTimeoutAfter(Math.max(1,offer.getLong("expires")-System.currentTimeMillis())).setContentIntent(accept).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_call_answer),NativeLocale.text("Ответить","call.answer"),accept).build()).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_call_end),NativeLocale.text("Отклонить"),reject).build());
   // The redacted lock-screen version needs its own safe actions. It contains
   // no caller identity, chat text or private WebView content.
   b.setPublicVersion(new Notification.Builder(this,CALLS).setSmallIcon(R.drawable.ic_notification).setContentTitle(NativeLocale.text("Сфера")).setContentText(NativeLocale.text(offer.optBoolean("video")?"Входящий видеозвонок":"Входящий звонок")).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setContentIntent(view).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_call_answer),NativeLocale.text("Ответить","call.answer"),accept).build()).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this,R.drawable.ic_call_end),NativeLocale.text("Отклонить"),reject).build()).build());
   b.setContentIntent(view);if(Build.VERSION.SDK_INT<34||nm.canUseFullScreenIntent())b.setFullScreenIntent(view,true);Notification notification=b.build();notification.flags|=Notification.FLAG_INSISTENT;nm.notify("p2p-call:"+id,412,notification);shownCalls.add(id);P2PQuietTrace.get(this).record("call-posted",id);observeNotice(nm,id,true);
  }
  for(String id:new HashSet<>(shownCalls))if(!present.contains(id)){nm.cancel("p2p-call:"+id,412);shownCalls.remove(id);P2PQuietTrace.get(this).record("call-cancelled",id);observeNotice(nm,id,false);}if(prefs(this).contains("error"))prefs(this).edit().remove("error").apply();
 }catch(Exception e){prefs(this).edit().putString("error",e instanceof NetworkError?((NetworkError)e).code:e.getClass().getSimpleName()).apply();}finally{if(wake.isHeld())wake.release();long ms=SystemClock.elapsedRealtime()-started;wakeMs+=ms;wakeMaxMs=Math.max(wakeMaxMs,ms);}}
 private void observeNotice(NotificationManager nm,String id,boolean expectedActive){if(!P2PQuietTrace.get(this).isArmed())return;boolean found=false;for(android.service.notification.StatusBarNotification row:nm.getActiveNotifications())if(row.getId()==412&&("p2p-call:"+id).equals(row.getTag())){found=true;break;}if(found==expectedActive)P2PQuietTrace.get(this).record(found?"call-active":"call-absent",id);}
 @Override public void onTaskRemoved(Intent root){taskRemoved++;P2PQuietTrace.get(this).record("task-removed",null);/* Existing owner/service remains; no second transport or forced restart. */}
 @Override public void onDestroy(){P2PQuietTrace.get(this).record("service-stop",null);running=false;if(owner!=null)owner.background(false,null);events.shutdownNow();if(wake!=null&&wake.isHeld())wake.release();NotificationManager nm=getSystemService(NotificationManager.class);for(String id:shownCalls)nm.cancel("p2p-call:"+id,412);stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();}
 @Override public IBinder onBind(Intent intent){return null;}
}
