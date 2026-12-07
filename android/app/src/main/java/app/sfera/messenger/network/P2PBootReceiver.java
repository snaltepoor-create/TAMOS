package app.sfera.messenger.network;
import android.content.*;
import android.os.UserManager;
/** System boot/update only, credential storage after normal user unlock, explicit opt-in. */
public final class P2PBootReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context context,Intent intent){
  String action=intent==null?null:intent.getAction();
  if(!Intent.ACTION_BOOT_COMPLETED.equals(action)&&!Intent.ACTION_MY_PACKAGE_REPLACED.equals(action))return;
  if(!context.getSystemService(UserManager.class).isUserUnlocked())return;
  P2PBackgroundService.resume(context);app.sfera.messenger.IpBackgroundService.resume(context);
 }
}
