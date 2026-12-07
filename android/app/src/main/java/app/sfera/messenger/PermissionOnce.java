// Java, PermissionOnce.java, shared permission history across all Android entry points.
package app.sfera.messenger;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import java.util.*;

final class PermissionOnce {
 private static final Map<Activity,Integer> pending=new WeakHashMap<>();
 static boolean busy(Activity a){return pending.containsKey(a);}
 static void completed(Activity a){pending.remove(a);}
 static void rememberGranted(Activity a){
  try{String[] names=a.getPackageManager().getPackageInfo(a.getPackageName(),PackageManager.GET_PERMISSIONS).requestedPermissions;
   if(names==null)return;SharedPreferences.Editor edit=a.getSharedPreferences("sfera-device-setup",0).edit();
   for(String name:names)if(a.checkSelfPermission(name)==PackageManager.PERMISSION_GRANTED)edit.putBoolean(name,true);edit.apply();
  }catch(PackageManager.NameNotFoundException ignored){}
 }
 static boolean request(Activity a,String[] permissions,int code){
  if(pending.containsKey(a))return false;
  SharedPreferences prefs=a.getSharedPreferences("sfera-device-setup",0);SharedPreferences.Editor edit=prefs.edit();
  ArrayList<String> wanted=new ArrayList<>();
  for(String permission:new LinkedHashSet<>(Arrays.asList(permissions))){
   boolean granted=a.checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;
   boolean asked=prefs.getBoolean(permission,false)||permission.equals("android.permission.POST_NOTIFICATIONS")&&a.getSharedPreferences("sfera",0).getBoolean("notification-requested",false);
   if(PermissionPromptPolicy.mayAsk(granted,asked,a.shouldShowRequestPermissionRationale(permission)))wanted.add(permission);
   edit.putBoolean(permission,true);
  }
  if(!edit.commit()||wanted.isEmpty())return false;
  pending.put(a,code);
  try{a.requestPermissions(wanted.toArray(new String[0]),code);return true;}
  catch(RuntimeException error){pending.remove(a);throw error;}
 }
}
