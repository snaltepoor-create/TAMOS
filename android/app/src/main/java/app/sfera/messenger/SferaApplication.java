// Java, SferaApplication.java, initialize local language settings for UI and cold background entry points.
package app.sfera.messenger;
public class SferaApplication extends android.app.Application {
 @Override public void onCreate(){super.onCreate();NativeLocale.init(this);}
}
