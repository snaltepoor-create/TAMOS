package app.sfera.messenger;
import android.content.*;import org.json.JSONObject;
public class CallActionReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){try{String account=i.getStringExtra("account"),id=i.getStringExtra("call");if(account==null||id==null||!id.matches("[a-f0-9-]{36}"))return;CallNotifications.cancel(c,account,id);JSONObject data=new JSONObject().put("account",account).put("id",id).put("eventId",i.getStringExtra("event"));NotificationState.stage(c,data,"acted");NotificationWork.enqueue(c,"decline",data);}catch(Exception ignored){}}
}
