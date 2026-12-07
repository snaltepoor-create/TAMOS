package app.sfera.messenger;
import android.app.*;import android.content.*;import android.os.Build;import android.net.Uri;import org.json.JSONObject;
final class CallNotifications {
 static synchronized void cancel(Context c,String account,String id){if(account==null||id==null)return;NotificationState.seen(c,"ended:"+account+":"+id,true);c.getSystemService(NotificationManager.class).cancel("call:"+account+":"+id,2);}
 static void validateAndShow(Context c,JSONObject d)throws Exception{
  String account=d.optString("account"),id=d.optString("callId");if(!id.matches("[a-f0-9-]{36}"))return;
  if(d.optLong("expires")<=System.currentTimeMillis()||NotificationState.seen(c,"ended:"+account+":"+id,false)){NotificationState.stage(c,d,"expired");return;}
  JSONObject call=PushAccess.action(c,account,"/api/calls/"+id,null,"GET");if(call==null)throw new java.io.IOException();
  if(!"ringing".equals(call.optString("state"))||call.optLong("expires")<=System.currentTimeMillis()){cancel(c,account,id);NotificationState.stage(c,d,"expired");return;}
  synchronized(CallNotifications.class){
   if(NotificationState.seen(c,"ended:"+account+":"+id,false))return;
   if(NotificationState.seen(c,"ring:"+account+":"+id,false)){NotificationState.stage(c,d,"duplicate");return;}
   if(PushAccess.focused&&account.equals(PushAccess.visibleAccount)&&id.equals(PushAccess.visibleCall)){NotificationState.stage(c,d,"suppressed");return;}
   if(!NotificationState.allowed(c,"sfera-calls")){NotificationState.stage(c,d,"blocked");return;}
   NotificationManager nm=c.getSystemService(NotificationManager.class);String chat=call.getString("chat"),name=call.optString("name",NativeLocale.text("Сфера"));
   PendingIntent accept=PushNotifications.open(c,account,chat,id,true,d.optString("eventId")),open=PushNotifications.open(c,account,chat,id,false,d.optString("eventId"));
   PendingIntent decline=PendingIntent.getBroadcast(c,0,new Intent(c,CallActionReceiver.class).setData(Uri.parse("sfera://decline/"+account+"/"+id)).putExtra("account",account).putExtra("call",id).putExtra("event",d.optString("eventId")),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   boolean video=call.optBoolean("video");String type=NativeLocale.text(video?"Входящий видеозвонок":"Входящий звонок"),username=call.optString("username");
   Notification.Builder b=new Notification.Builder(c,"sfera-calls").setSmallIcon(R.drawable.ic_notification).setContentTitle(name).setContentText(type+(username.isEmpty()?"":" · @"+username)).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setOngoing(true).setShowWhen(false).setPriority(Notification.PRIORITY_MAX).setColor(0xffb5a4ff).setTimeoutAfter(Math.min(60000,call.getLong("expires")-System.currentTimeMillis()));
   android.graphics.Bitmap photo=null;try{String avatar=call.optString("avatar");if(avatar.startsWith("data:image/")&&avatar.length()<90001){byte[] raw=android.util.Base64.decode(avatar.substring(avatar.indexOf(',')+1),android.util.Base64.DEFAULT);android.graphics.BitmapFactory.Options opt=new android.graphics.BitmapFactory.Options();opt.inJustDecodeBounds=true;android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opt);opt.inSampleSize=1;while(opt.outWidth/opt.inSampleSize>256||opt.outHeight/opt.inSampleSize>256)opt.inSampleSize*=2;opt.inJustDecodeBounds=false;photo=android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opt);}}catch(Exception ignored){}if(photo!=null)b.setLargeIcon(photo);
   Person.Builder person=new Person.Builder().setName(name).setImportant(true);if(photo!=null)person.setIcon(android.graphics.drawable.Icon.createWithBitmap(photo));
   if(Build.VERSION.SDK_INT>=31)b.setStyle(Notification.CallStyle.forIncomingCall(person.build(),decline,accept).setIsVideo(video));else b.addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(c,R.drawable.ic_call_end),NativeLocale.text("Отклонить"),decline).build()).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(c,R.drawable.ic_call_answer),NativeLocale.text("Ответить","call.answer"),accept).build());
   // Redaction must preserve safe call actions without exposing identity or chat content.
   Notification.Builder redacted=new Notification.Builder(c,"sfera-calls").setSmallIcon(R.drawable.ic_notification).setContentTitle("TAMOS").setContentText(type).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(open).setOngoing(true).setShowWhen(false).setColor(0xffb5a4ff);
   if(Build.VERSION.SDK_INT>=31)redacted.setStyle(Notification.CallStyle.forIncomingCall(new Person.Builder().setName("TAMOS").setImportant(true).build(),decline,accept).setIsVideo(video));else redacted.addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(c,R.drawable.ic_call_end),NativeLocale.text("Отклонить"),decline).build()).addAction(new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(c,R.drawable.ic_call_answer),NativeLocale.text("Ответить","call.answer"),accept).build());
   b.setPublicVersion(redacted.build());
   if(Build.VERSION.SDK_INT<34||nm.canUseFullScreenIntent())b.setFullScreenIntent(open,true);
   nm.notify("call:"+account+":"+id,2,b.build());NotificationState.seen(c,"ring:"+account+":"+id,true);NotificationState.stage(c,d,"posted");
  }
 }
 static void missed(Context c,JSONObject d){String key="missed:"+d.optString("account")+":"+d.optString("callId");if(NotificationState.seen(c,key,false)||!NotificationState.allowed(c,"sfera-direct"))return;
  c.getSystemService(NotificationManager.class).notify(key,3,new Notification.Builder(c,"sfera-direct").setSmallIcon(R.drawable.ic_notification).setContentTitle(d.optString("title",NativeLocale.text("Сфера"))).setContentText(NativeLocale.text("Пропущенный звонок · нажмите, чтобы открыть чат и перезвонить")).setCategory(Build.VERSION.SDK_INT>=31?Notification.CATEGORY_MISSED_CALL:Notification.CATEGORY_CALL).setAutoCancel(true).setContentIntent(PushNotifications.open(c,d.optString("account"),d.optString("chat"),"",false,d.optString("eventId"))).build());NotificationState.seen(c,key,true);NotificationState.stage(c,d,"posted");
 }
}
