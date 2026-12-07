package app.sfera.messenger;
import android.app.*;import android.content.*;import android.net.Uri;import android.os.Bundle;import org.json.*;
final class PushNotifications {
 static PendingIntent open(Context c,String account,String chat,String call,boolean answer,String event){
  Intent i=new Intent(c,MainActivity.class).setData(Uri.parse("sfera://open/"+account+"/"+chat+"/"+call+"/"+answer)).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("push-account",account).putExtra("push-chat",chat).putExtra("push-call",call).putExtra("push-answer",answer).putExtra("push-event",event);
  return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static void receive(Context c,JSONObject d){receive(c,d,null);}
 static synchronized void receive(Context c,JSONObject d,Runnable completion){boolean asynchronous=false;try{
  String account=d.optString("account"),type=d.optString("type"),id=d.optString("message"),chat=d.optString("chat");if(!PushAccess.hasAccount(c,account))return;
  NotificationState.channels(c);NotificationState.stage(c,d,"received");
  if(type.equals("call-status")){MainActivity a=MainActivity.instance.get();if(a!=null&&java.util.Arrays.asList("ended","declined","missed").contains(d.optString("state")))a.runOnUiThread(()->a.privacy.ended(d.optString("callId")));CallNotifications.cancel(c,account,d.optString("callId"));if(d.optBoolean("missed"))CallNotifications.missed(c,d);return;}
  if(type.equals("call")){IncomingCallWork.submit(c,d,completion);asynchronous=true;return;}
  NotificationManager nm=c.getSystemService(NotificationManager.class);String tag=account+":"+chat+(type.equals("inquiry")?":inquiry:"+d.optString("thread"):"");
  if(type.equals("receipt")){long seq=d.optLong("seq"),old=c.getSharedPreferences("sfera-notification-state",0).getLong("read:"+tag,0);seq=Math.max(old,seq);c.getSharedPreferences("sfera-notification-state",0).edit().putLong("read:"+tag,seq).commit();for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications())if(tag.equals(n.getTag())&&n.getNotification().extras.getLong("sfera-seq",Long.MAX_VALUE)<=seq)nm.cancel(tag,1);return;}
  if(!type.equals("inquiry")&&!type.equals("message")&&!type.equals("test")&&!type.equals("security"))return;
  if(type.equals("security")&&!d.optString("securityId").matches("[a-f0-9-]{36}"))return;
  if(d.optLong("expires",Long.MAX_VALUE)<=System.currentTimeMillis()){NotificationState.stage(c,d,"expired");return;}
  if((type.equals("message")||type.equals("inquiry"))&&(!id.matches("[\\w-]{1,64}")||!chat.matches("[\\w-]{1,64}")))return;
  String key=account+":"+(type.equals("security")?"security:"+d.optString("securityId"):type.equals("test")?d.optString("eventId"):id);
  if(NotificationState.seen(c,key,false)){NotificationState.stage(c,d,"duplicate");return;}
  if((type.equals("message")||type.equals("inquiry"))&&(PushAccess.foreground(account,chat)||c.getSharedPreferences("sfera-notification-state",0).getLong("read:"+tag,0)>=d.optLong("seq",Long.MAX_VALUE))){NotificationState.seen(c,key,true);NotificationState.stage(c,d,"suppressed");return;}
  String kind=d.optString("kind","direct");if(!java.util.Arrays.asList("direct","group","channel").contains(kind))kind="direct";String channel=type.equals("security")?"sfera-security":"sfera-"+kind;
  if(!NotificationState.allowed(c,channel)){NotificationState.stage(c,d,"blocked");return;}
  JSONObject prefs=new JSONObject(c.getSharedPreferences("sfera-notification-prefs",0).getString(account,"{}"));String rule=kind.equals("group")?"notifyGroup":kind.equals("channel")?"notifyChannel":"notifyDirect";JSONObject muted=prefs.optJSONObject("muted");
  if(type.equals("security")&&!prefs.optBoolean("securityPush",true)){NotificationState.stage(c,d,"suppressed");return;}
  if((type.equals("message")||type.equals("inquiry"))&&(!prefs.optBoolean("notifications",true)||!prefs.optBoolean(rule,true)||muted!=null&&muted.optBoolean(chat))){NotificationState.stage(c,d,"suppressed");return;}
  String title=NotificationLocale.title(d),body=type.equals("message")&&!prefs.optBoolean("preview",true)?NativeLocale.text("Новое сообщение"):NotificationLocale.body(d);Bundle extras=new Bundle();extras.putLong("sfera-seq",d.optLong("seq"));
  Notification.Builder b=new Notification.Builder(c,channel).setSmallIcon(R.drawable.ic_notification).setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open(c,account,type.equals("security")?"security":chat,"",false,d.optString("eventId"))).setAutoCancel(true).setGroup(account+":"+chat).addExtras(extras);
  if(type.equals("message")){
   Intent readIntent=new Intent(c,MessageActionReceiver.class).setAction("read").setData(Uri.parse("sfera://read/"+account+"/"+id)).putExtra("account",account).putExtra("message",id).putExtra("chat",chat).putExtra("seq",d.optLong("seq")).putExtra("event",d.optString("eventId"));
   PendingIntent read=PendingIntent.getBroadcast(c,0,readIntent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   Intent replyIntent=new Intent(readIntent).setClass(c,MessageActionReceiver.class).setAction("reply").setData(Uri.parse("sfera://reply/"+account+"/"+id)).putExtra("client-id",java.util.UUID.randomUUID().toString());
   PendingIntent reply=PendingIntent.getBroadcast(c,0,replyIntent,PendingIntent.FLAG_MUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   if(!kind.equals("channel"))b.addAction(new Notification.Action.Builder(null,NativeLocale.text("Ответить","message.reply"),reply).addRemoteInput(new RemoteInput.Builder("reply").setLabel(NativeLocale.text("Сообщение")).build()).setAllowGeneratedReplies(false).build());b.addAction(new Notification.Action.Builder(null,NativeLocale.text("Прочитано"),read).build());
  }
  nm.notify(type.equals("security")?"security:"+account+":"+d.optString("securityId"):type.equals("test")?"test:"+d.optString("eventId"):tag,1,b.build());NotificationState.seen(c,key,true);NotificationState.stage(c,d,"posted");
 }catch(Exception e){NotificationState.stage(c,d,"failed");}finally{if(!asynchronous&&completion!=null)completion.run();}}
}
