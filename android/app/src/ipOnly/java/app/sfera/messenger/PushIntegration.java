// Java, PushIntegration.java, IP-only builds contain no Firebase SDK; native foreground transport owns background delivery.
package app.sfera.messenger;
import android.content.*;
public final class PushIntegration {
 public static void init(Context context){IpBackgroundService.resume(context);}
 public static String token(Context context){return "";}
 public static boolean configured(){return false;}
 public static boolean enabled(Context context){return IpBackgroundService.running;}
 public static void pause(Context context){context.stopService(new Intent(context,IpBackgroundService.class));}
 public static boolean commitMode(Context c,android.content.SharedPreferences.Editor editor){pause(c);boolean saved=editor.commit();if(saved)init(c);return saved;}
}
