package app.sfera.messenger.network;
import android.app.KeyguardManager;
import android.content.*;
import android.net.*;
import android.os.*;
import app.sfera.messenger.BuildConfig;
import org.json.*;
import java.util.*;

// Java, P2PQuietTrace.java, opt-in test-only durable OS/receipt metadata; no timer, wake lock or transport.
@android.annotation.SuppressLint("ApplySharedPref")
final class P2PQuietTrace {
 static final long WINDOW_MS=4*60*60*1000L;
 private static P2PQuietTrace singleton;
 private final Context context;private final SharedPreferences prefs;
 private BroadcastReceiver receiver;private String failure;
 private final Set<String> seen=new LinkedHashSet<>();
 static synchronized P2PQuietTrace get(Context c){if(singleton==null)singleton=new P2PQuietTrace(c,"sfera-p2p-quiet-trace");return singleton;}
 P2PQuietTrace(Context c,String name){context=c.getApplicationContext();prefs=context.getSharedPreferences(name,0);}
 static void requireAccess(boolean testBuild,boolean visible,boolean locked)throws NetworkError{if(!testBuild||!visible||locked)throw new NetworkError("UNSUPPORTED");}
 synchronized JSONObject arm(String origin,String device)throws Exception{
  if(!BuildConfig.P2P_ACCOUNT_MODES||!device.matches("d-[a-f0-9]{64}"))throw new NetworkError("UNSUPPORTED");
  if(prefs.getBoolean("armed",false))throw new NetworkError("BUSY");
  long elapsed=SystemClock.elapsedRealtime();seen.clear();failure=null;
  JSONObject journal=Json.obj("version",1,"run",UUID.randomUUID().toString(),"device",device,"originHash",Json.hash(origin),"startedUtcMs",System.currentTimeMillis(),"startedElapsedMs",elapsed,"deadlineElapsedMs",elapsed+WINDOW_MS,"first",new JSONArray(),"last",new JSONArray(),"total",0,"dropped",0,"semantics","native-commit is authenticated durable receive / ACK prepared; call-active is own NotificationManager inventory, not human visibility; absent intervals are unknown");
  if(!prefs.edit().putBoolean("armed",true).putString("journal",Json.encode(journal)).commit())throw new NetworkError("SECURE_STORAGE_LOCKED");
  attach();record("armed",null);return state();
 }
 synchronized boolean isArmed(){return BuildConfig.P2P_ACCOUNT_MODES&&prefs.getBoolean("armed",false);}
 synchronized void resume(){if(!BuildConfig.P2P_ACCOUNT_MODES||!prefs.getBoolean("armed",false))return;attach();record("resumed",null);}
 synchronized void committed(String origin,JSONObject envelope){
  if(!BuildConfig.P2P_ACCOUNT_MODES||!prefs.getBoolean("armed",false))return;
  try{JSONObject journal=new JSONObject(prefs.getString("journal","{}"));if(journal.getString("originHash").equals(Json.hash(origin))&&journal.getString("device").equals(envelope.optString("to")))record("native-commit",envelope.optString("id"));}catch(Exception ignored){}
 }
 private void attach(){if(receiver!=null)return;
  receiver=new BroadcastReceiver(){@Override public void onReceive(Context c,Intent intent){String a=intent.getAction();record(PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED.equals(a)?"idle":Intent.ACTION_SCREEN_ON.equals(a)||Intent.ACTION_SCREEN_OFF.equals(a)?"screen":"power",null);}};
  IntentFilter filter=new IntentFilter();filter.addAction(PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED);filter.addAction(Intent.ACTION_SCREEN_ON);filter.addAction(Intent.ACTION_SCREEN_OFF);filter.addAction(Intent.ACTION_POWER_CONNECTED);filter.addAction(Intent.ACTION_POWER_DISCONNECTED);
  if(Build.VERSION.SDK_INT>=33)context.registerReceiver(receiver,filter,Context.RECEIVER_NOT_EXPORTED);else context.registerReceiver(receiver,filter);
 }
 private void detach(){if(receiver==null)return;try{context.unregisterReceiver(receiver);}catch(IllegalArgumentException ignored){}receiver=null;}
 synchronized void record(String kind,String id){
  if(!BuildConfig.P2P_ACCOUNT_MODES||!prefs.getBoolean("armed",false)||failure!=null)return;
  try{
   JSONObject journal=new JSONObject(prefs.getString("journal","{}"));long now=SystemClock.elapsedRealtime();
   String stop=null;if(now<journal.getLong("startedElapsedMs")||now>=journal.getLong("deadlineElapsedMs"))stop="expired";else if(journal.optInt("total")>=QuietTraceJournal.MAX_EVENTS-1)stop="limit";
   if(stop!=null){QuietTraceJournal.append(journal,stop,null,snapshot());persist(journal,false);detach();return;}
   if(id!=null&&!QuietTraceJournal.opaqueId(id))return;
   if(id!=null){String key=kind+":"+id;if(!seen.add(key))return;if(seen.size()>128)seen.remove(seen.iterator().next());}
   QuietTraceJournal.append(journal,kind,id,snapshot());persist(journal,true);
  }catch(Exception e){failure="TRACE_WRITE_FAILED";prefs.edit().putBoolean("armed",false).commit();detach();}
 }
 private void persist(JSONObject journal,boolean armed)throws Exception{if(!prefs.edit().putString("journal",Json.encode(journal)).putBoolean("armed",armed).commit())throw new NetworkError("SECURE_STORAGE_LOCKED");}
 private JSONObject snapshot()throws Exception{
  PowerManager power=context.getSystemService(PowerManager.class);ConnectivityManager cm=context.getSystemService(ConnectivityManager.class);NetworkCapabilities network=cm.getNetworkCapabilities(cm.getActiveNetwork());Intent battery=context.registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));int plugged=battery==null?-1:battery.getIntExtra(BatteryManager.EXTRA_PLUGGED,-1);
  return Json.obj("utcMs",System.currentTimeMillis(),"elapsedMs",SystemClock.elapsedRealtime(),"deepIdle",power.isDeviceIdleMode(),"lightIdle",JSONObject.NULL,"interactive",power.isInteractive(),"charging",plugged<0?JSONObject.NULL:plugged!=0,"plugged",plugged,"batteryExempt",power.isIgnoringBatteryOptimizations(context.getPackageName()),"wifi",network!=null&&network.hasTransport(NetworkCapabilities.TRANSPORT_WIFI),"cellular",network!=null&&network.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR),"locked",context.getSystemService(KeyguardManager.class).isDeviceLocked(),"pid",android.os.Process.myPid());
 }
 synchronized JSONObject stop()throws Exception{record("stopped",null);if(!prefs.edit().putBoolean("armed",false).commit())throw new NetworkError("SECURE_STORAGE_LOCKED");detach();return state();}
 synchronized JSONObject state()throws Exception{
  if(!BuildConfig.P2P_ACCOUNT_MODES)throw new NetworkError("UNSUPPORTED");
  if(prefs.getBoolean("armed",false)){JSONObject j=new JSONObject(prefs.getString("journal","{}"));long now=SystemClock.elapsedRealtime();if(now<j.getLong("startedElapsedMs")||now>=j.getLong("deadlineElapsedMs"))record("expired",null);}
  return Json.obj("armed",prefs.getBoolean("armed",false),"error",failure,"journal",prefs.contains("journal")?new JSONObject(prefs.getString("journal","{}")):JSONObject.NULL);
 }
}
