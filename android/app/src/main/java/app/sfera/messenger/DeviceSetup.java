// Java, DeviceSetup.java, user-controlled permission and background readiness.
package app.sfera.messenger;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.ContactsContract;
import android.provider.Settings;
import java.io.File;
import org.json.*;

final class DeviceSetup {
 static boolean allowed(Context c,String permission){return c.checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;}
 static String status(Activity a,String account){try{
  JSONObject notifications=new JSONObject(NotificationState.status(a));notifications.put("registered",PushAccess.registrationCurrent(a,account));
  NotificationManager nm=a.getSystemService(NotificationManager.class);JSONArray channels=notifications.getJSONArray("channels");for(String id:new String[]{"p2p-network","p2p-messages","p2p-incoming-ringtone"}){NotificationChannel ch=nm.getNotificationChannel(id);if(ch!=null)channels.put(new JSONObject().put("id",id).put("name",ch.getName()).put("importance",ch.getImportance()));}
  JSONObject result=new JSONObject().put("notifications",notifications)
   .put("microphone",allowed(a,Manifest.permission.RECORD_AUDIO)).put("camera",allowed(a,Manifest.permission.CAMERA))
   .put("contacts",allowed(a,Manifest.permission.READ_CONTACTS)).put("batteryExempt",a.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(a.getPackageName()))
   .put("backgroundRestricted",Build.VERSION.SDK_INT>=28&&a.getSystemService(ActivityManager.class).isBackgroundRestricted())
   .put("autostart","unknown").put("dataFreeBytes",a.getFilesDir().getUsableSpace())
   .put("privateDataPath","Внутреннее хранилище приложения").put("sharedFilesPath","Галерея / Загрузки — выбранные сохранённые файлы")
   .put("p2p",app.sfera.messenger.network.P2PBackgroundService.state(a));
  return result.toString();
 }catch(Exception error){return "{}";}}
 static void action(Activity a,String kind){a.runOnUiThread(()->{
  try{
   String permission=kind.equals("microphone")?Manifest.permission.RECORD_AUDIO:kind.equals("camera")?Manifest.permission.CAMERA:kind.equals("contacts")?Manifest.permission.READ_CONTACTS:kind.equals("notifications")&&Build.VERSION.SDK_INT>=33?Manifest.permission.POST_NOTIFICATIONS:null;
   if(permission!=null){
    if(!allowed(a,permission))PermissionOnce.request(a,new String[]{permission},67);return;
   }
   Intent intent;
   if(kind.equals("autostart")){
    intent=new Intent().setComponent(new ComponentName("com.miui.securitycenter","com.miui.permcenter.autostart.AutoStartManagementActivity"));
    if(intent.resolveActivity(a.getPackageManager())==null)intent=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+a.getPackageName()));
   }else if(kind.equals("battery"))intent=new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
   else if(kind.equals("notifications"))intent=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,a.getPackageName());
   else intent=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+a.getPackageName()));
   a.startActivity(intent);
  }catch(Exception error){a.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+a.getPackageName())));}
 });}
 static String contacts(Activity a){try{
  if(!allowed(a,Manifest.permission.READ_CONTACTS))return "[]";
  JSONArray rows=new JSONArray();
  try(Cursor cursor=a.getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,new String[]{ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,ContactsContract.CommonDataKinds.Phone.NUMBER},null,null,ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME+" ASC")){
   while(cursor!=null&&cursor.moveToNext()&&rows.length()<500)rows.put(new JSONObject().put("name",cursor.getString(0)).put("phone",cursor.getString(1)));
  }
  return rows.toString();
 }catch(Exception error){return "[]";}}
}
