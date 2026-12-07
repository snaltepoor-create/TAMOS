// Java, IncomingCallWork.java, validate incoming calls during the broadcast lifetime.
package app.sfera.messenger;
import android.content.Context;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

final class IncomingCallWork {
 private static final ThreadPoolExecutor workers=new ThreadPoolExecutor(0,2,20,TimeUnit.SECONDS,new SynchronousQueue<>(),r->new Thread(r,"sfera-incoming-call"));
 private static final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor(r->new Thread(r,"sfera-call-deadline"));
 private static void retry(Context c,JSONObject data){
  if(!app.sfera.messenger.network.CentralPolicy.strict(c)&&data.optLong("expires")>System.currentTimeMillis())NotificationWork.enqueue(c,"call",data);
 }
 static void submit(Context context,JSONObject data,Runnable completion){
  Context c=context.getApplicationContext();AtomicBoolean done=new AtomicBoolean();
  Runnable finish=()->{if(done.compareAndSet(false,true)&&completion!=null)completion.run();};
  try{workers.execute(()->{
   ScheduledFuture<?> deadline=timer.schedule(()->{if(!done.get()){NotificationState.stage(c,data,"call-fast-timeout");retry(c,data);finish.run();}},8,TimeUnit.SECONDS);
   try{
    if(app.sfera.messenger.network.CentralPolicy.strict(c)||!PushAccess.hasAccount(c,data.optString("account")))return;
    NotificationState.stage(c,data,"call-validating");
    CallNotifications.validateAndShow(c,data);
   }catch(Exception error){NotificationState.stage(c,data,"call-retry");retry(c,data);}
   finally{deadline.cancel(false);finish.run();}
  });}catch(RejectedExecutionException error){NotificationState.stage(c,data,"call-fast-busy");retry(c,data);finish.run();}
 }
}
