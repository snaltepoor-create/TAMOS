package app.sfera.messenger;
import android.content.*;import android.os.*;import android.view.*;import android.webkit.WebView;

/** The running call owns its WebView media engine independently of the Activity. */
final class CallRuntime {
 static WebView engine;static MutableContextWrapper context;
 static boolean retained;static volatile boolean requested;
 static WebView attach(MainActivity activity){retained=engine!=null;if(engine==null){context=new MutableContextWrapper(activity);engine=new WebView(context);}else{if(engine.getParent() instanceof ViewGroup)((ViewGroup)engine.getParent()).removeView(engine);context.setBaseContext(activity);}return engine;}
 static void detach(MainActivity activity){if(engine==null)return;if(engine.getParent() instanceof ViewGroup)((ViewGroup)engine.getParent()).removeView(engine);context.setBaseContext(activity.getApplicationContext());if(!CallService.active)release();}
 static void release(){if(engine!=null){engine.destroy();engine=null;context=null;}}
 static void script(String code){new Handler(Looper.getMainLooper()).post(()->{if(engine!=null)engine.evaluateJavascript(code,null);});}
 static void event(String type,boolean value){script("window.sferaCallLifecycle?.("+org.json.JSONObject.quote(type)+","+value+")");}
}
