package app.sfera.messenger;
import android.content.*;
public class CallPipReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){if("media-play".equals(i.getAction())&&!CallService.active){CallRuntime.script("window.sferaViewer?.control('play')");return;}if(!CallService.active)return;if("end".equals(i.getAction()))c.startService(new Intent(c,CallService.class).setAction("end"));else if("mic".equals(i.getAction()))CallRuntime.script("document.querySelector('#toggle-mic')?.click()");}
}
