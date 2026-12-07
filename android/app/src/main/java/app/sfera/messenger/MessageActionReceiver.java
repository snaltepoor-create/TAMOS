package app.sfera.messenger;
import android.app.*;import android.content.*;import android.os.Bundle;import org.json.JSONObject;
public class MessageActionReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){try{
  String account=i.getStringExtra("account"),id=i.getStringExtra("message");if(account==null||id==null||!id.matches("[\\w-]{1,64}"))return;
  Bundle r=RemoteInput.getResultsFromIntent(i);String reply=r==null?"":String.valueOf(r.getCharSequence("reply",""));if("reply".equals(i.getAction())&&(reply.trim().isEmpty()||reply.length()>16000))return;
  JSONObject data=new JSONObject().put("account",account).put("id",id).put("chat",i.getStringExtra("chat")).put("seq",i.getLongExtra("seq",0)).put("reply",reply).put("clientId",i.getStringExtra("client-id")).put("eventId",i.getStringExtra("event"));NotificationState.stage(c,data,"acted");NotificationWork.enqueue(c,"action",data);
 }catch(Exception ignored){}}
 static void perform(Context c,JSONObject d)throws Exception{
  String account=d.getString("account"),chat=d.getString("chat");if(!chat.matches("[\\w-]{1,64}"))return;
  if(!d.optString("reply").trim().isEmpty()&&PushAccess.action(c,account,"/api/chats/"+chat+"/messages",new JSONObject().put("text",d.getString("reply")).put("client_id",d.getString("clientId")).toString(),"POST")==null)throw new java.io.IOException();
  if(PushAccess.action(c,account,"/api/chats/"+chat+"/read",new JSONObject().put("through_seq",d.getLong("seq")).toString(),"POST")==null)throw new java.io.IOException();
  c.getSystemService(NotificationManager.class).cancel(account+":"+chat,1);NotificationState.log(c,d.getString("id"),account,"action-completed");
 }
}
