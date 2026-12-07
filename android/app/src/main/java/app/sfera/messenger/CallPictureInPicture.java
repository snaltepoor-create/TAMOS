package app.sfera.messenger;
import android.app.*;import android.content.*;import android.content.pm.PackageManager;import android.graphics.drawable.Icon;import android.os.Build;import android.util.Rational;import java.util.*;

/** PiP controls act on the retained media engine, never on a replacement call. */
final class CallPictureInPicture {
 static volatile int width=16,height=9;
 static boolean runtimeAllowed(int sdk,String version){return !(sdk==29&&version!=null&&version.startsWith("153."));}
 static boolean runtimeAllowed(MainActivity a){android.content.pm.PackageInfo webview=android.webkit.WebView.getCurrentWebViewPackage();return runtimeAllowed(Build.VERSION.SDK_INT,webview==null?null:webview.versionName);}

 static void dimensions(MainActivity a,int w,int h){if(w>0&&h>0){double r=Math.max(0.42,Math.min(2.38,(double)w/h));width=(int)(r*1000);height=1000;update(a);}}
 static PictureInPictureParams params(MainActivity a){
  List<RemoteAction> actions=new ArrayList<>();
  for(String action:new String[]{"mic","end"}){
   String label=action.equals("end")?NativeLocale.text("Завершить"):NativeLocale.text("Микрофон");
   Intent i=new Intent(a,CallPipReceiver.class).setAction(action);
   actions.add(new RemoteAction(Icon.createWithResource(a,action.equals("end")?R.drawable.ic_call_end:R.drawable.ic_call_mic),label,label,PendingIntent.getBroadcast(a,action.equals("end")?91:92,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE)));
  }
  PictureInPictureParams.Builder b=new PictureInPictureParams.Builder().setAspectRatio(new Rational(width,height)).setActions(actions);
  if(Build.VERSION.SDK_INT>=31)b.setAutoEnterEnabled(CallService.active&&CallService.video&&a.privacy!=null&&a.privacy.supportsPip()&&!a.privacy.locked()).setSeamlessResizeEnabled(true);
  return b.build();
 }
 static void update(MainActivity a){if(a.getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE))try{a.setPictureInPictureParams(params(a));}catch(IllegalStateException ignored){}}
}
