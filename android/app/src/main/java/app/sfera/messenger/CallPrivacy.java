// Java, CallPrivacy.java, opaque call-only controls over keyguard; application content remains protected.
package app.sfera.messenger;

import android.app.KeyguardManager;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;

final class CallPrivacy {
 private final MainActivity activity;
 private final ScrollView shield;
 private final TextView name,username,status,kind;
 private final Avatar avatar;
 private final Action answer,mic,camera,end;
 private boolean call,paused=true,pipSurfaceReady,videoPipSurfaceReady,conference,incoming,video;
 private String lastVideoPipState="";
 private String id="";
 private final java.util.Set<String> finished=new java.util.LinkedHashSet<>();
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final Runnable expire=()->ended(id);
 private final BroadcastReceiver receiver=new BroadcastReceiver(){public void onReceive(Context c,Intent i){refresh();}};

 CallPrivacy(MainActivity a,FrameLayout parent){
  activity=a;shield=new ScrollView(a);shield.setFillViewport(true);shield.setClickable(true);shield.setFocusable(true);
  shield.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xff292335,0xff15151d,0xff121219}));
  LinearLayout body=new LinearLayout(a);body.setOrientation(LinearLayout.VERTICAL);body.setGravity(Gravity.CENTER);body.setPadding(dp(20),dp(20),dp(20),dp(20));shield.addView(body,new ScrollView.LayoutParams(-1,-2));
  TextView brand=text("TAMOS",12,0xffb5a4ff);brand.setLetterSpacing(.16f);body.addView(brand);
  avatar=new Avatar();LinearLayout.LayoutParams picture=new LinearLayout.LayoutParams(dp(128),dp(128));picture.setMargins(0,dp(24),0,dp(18));body.addView(avatar,picture);
  kind=text("",14,0xffb5a4ff);body.addView(kind);
  name=text("",26,Color.WHITE);name.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));LinearLayout.LayoutParams title=new LinearLayout.LayoutParams(-1,-2);title.topMargin=dp(12);body.addView(name,title);
  username=text("",15,0xffc4bfce);username.setTextDirection(View.TEXT_DIRECTION_LTR);body.addView(username);
  status=text("",14,0xffc4bfce);LinearLayout.LayoutParams sub=new LinearLayout.LayoutParams(-1,-2);sub.topMargin=dp(8);body.addView(status,sub);
  LinearLayout controls=new LinearLayout(a);controls.setGravity(Gravity.CENTER);LinearLayout.LayoutParams row=new LinearLayout.LayoutParams(-1,-2);row.setMargins(0,dp(28),0,dp(12));body.addView(controls,row);
  answer=new Action(NativeLocale.text("Ответить","call.answer"),"phone",0xff2db872,()->{answerPending();script(conference?"window.sferaCommunityCalls?.nativeControl('answer')":"document.querySelector('#accept-call')?.click()");});
  mic=new Action(NativeLocale.text("Микрофон"),"mic",0xff34313e,()->script(conference?"window.sferaCommunityCalls?.nativeControl('mic')":"document.querySelector('#toggle-mic')?.click()"));
  camera=new Action(NativeLocale.text("Камера"),"video",0xff34313e,()->script(conference?"window.sferaCommunityCalls?.nativeControl('camera')":"document.querySelector('#toggle-camera')?.click()"));
  end=new Action(NativeLocale.text("Отклонить"),"end",0xffe7475a,()->{script("window.sferaEndCall?.(true)");ended(id);});
  for(Action action:new Action[]{answer,mic,camera,end})controls.addView(action,new LinearLayout.LayoutParams(dp(88),-2));
  Button unlock=new Button(a);unlock.setText(NativeLocale.text("Разблокировать и открыть Сферу"));unlock.setTextSize(13);unlock.setAllCaps(false);unlock.setTextColor(0xffd2c8e5);unlock.setBackgroundColor(Color.TRANSPARENT);unlock.setMinHeight(dp(48));
  unlock.setOnClickListener(v->a.getSystemService(KeyguardManager.class).requestDismissKeyguard(a,new KeyguardManager.KeyguardDismissCallback(){public void onDismissSucceeded(){refresh();}public void onDismissCancelled(){refresh();}public void onDismissError(){refresh();}}));body.addView(unlock);
  parent.addView(shield,new FrameLayout.LayoutParams(-1,-1));
  IntentFilter filter=new IntentFilter();filter.addAction(Intent.ACTION_SCREEN_OFF);filter.addAction(Intent.ACTION_USER_PRESENT);filter.addAction(Intent.ACTION_SCREEN_ON);
  if(Build.VERSION.SDK_INT>=33)a.registerReceiver(receiver,filter,Context.RECEIVER_NOT_EXPORTED);else a.registerReceiver(receiver,filter);refresh();
 }
 private int dp(float n){return Math.round(n*activity.getResources().getDisplayMetrics().density);}
 private TextView text(String value,int size,int color){TextView t=new TextView(activity);t.setText(value);t.setTextColor(color);t.setTextSize(size);t.setGravity(Gravity.CENTER);t.setPadding(dp(4),dp(3),dp(4),dp(3));return t;}
 private void script(String code){activity.web.evaluateJavascript(code,null);}
 private void answerPending(){answer.setEnabled(false);status.setText(NativeLocale.text("Соединение…"));}
 boolean locked(){KeyguardManager k=activity.getSystemService(KeyguardManager.class);return k.isKeyguardLocked()||k.isDeviceLocked();}
 boolean supportsPip(){return call&&!incoming&&!conference&&CallPictureInPicture.runtimeAllowed(activity);}
 void pipReady(boolean ready){pipSurfaceReady=ready;refresh();}
 void videoPipReady(boolean ready){videoPipSurfaceReady=ready;refresh();}
 void clearPipSurfaces(){pipSurfaceReady=false;videoPipSurfaceReady=false;refresh();}
 boolean videoPipVisible(){return videoPipSurfaceReady&&activity.web.isShown()&&shield.getVisibility()!=View.VISIBLE;}
 void pause(){paused=true;refresh();}
 void resume(){paused=false;refresh();}
 void pending(String callId){
  if(callId==null||callId.isEmpty()||finished.contains(callId)){refresh();return;}
  if(call&&id.equals(callId)){refresh();return;}
  id=callId;call=true;incoming=true;conference=false;video=false;name.setText("TAMOS");username.setText("");username.setVisibility(View.GONE);avatar.identity("","TAMOS");kind.setText(NativeLocale.text("Входящий звонок"));status.setText(NativeLocale.text("Проверка входящего звонка…"));controls(false);answer.setEnabled(false);handler.removeCallbacks(expire);handler.postDelayed(expire,60000);refresh();
 }
 private void controls(boolean ready){
  answer.setVisibility(call&&incoming?View.VISIBLE:View.GONE);answer.setEnabled(ready&&incoming);
  mic.setVisibility(call&&!incoming?View.VISIBLE:View.GONE);mic.setEnabled(!incoming);
  camera.setVisibility(call&&!incoming&&video?View.VISIBLE:View.GONE);camera.setEnabled(!incoming&&video);
  end.setVisibility(call?View.VISIBLE:View.GONE);end.label(incoming?NativeLocale.text("Отклонить"):NativeLocale.text("Завершить"));
 }
 void update(String json){try{
  JSONObject d=new JSONObject(json);String next=d.optString("id");if(finished.contains(next))return;
  call=d.optBoolean("active");conference=d.optBoolean("conference");incoming=d.optBoolean("incoming");video=d.optBoolean("video");if(!next.isEmpty())id=next;
  String display=d.optString("name","TAMOS"),handle=d.optString("username").replaceFirst("^@","");
  name.setText(display);username.setText(handle.isEmpty()?"":"@"+handle);username.setVisibility(handle.isEmpty()?View.GONE:View.VISIBLE);avatar.identity(d.optString("avatar"),display);
  kind.setText(video?NativeLocale.text("Видеозвонок"):NativeLocale.text("Аудиозвонок","call.audio"));
  status.setText(incoming?NativeLocale.text(video?"Входящий видеозвонок":"Входящий звонок"):d.optString("status",NativeLocale.text("Звонок")));controls(true);
  if(d.optBoolean("connected"))handler.removeCallbacks(expire);if(!call){ended(id);return;}refresh();
 }catch(Exception ignored){}}
 void ended(String endedId){if(!endedId.isEmpty()&&!id.isEmpty()&&!id.equals(endedId))return;if(!id.isEmpty())finished.add(id);if(finished.size()>128)finished.remove(finished.iterator().next());call=false;incoming=false;pipSurfaceReady=false;id="";handler.removeCallbacks(expire);refresh();if(locked())activity.moveTaskToBack(true);}
 void refresh(){
  KeyguardManager keyguard=activity.getSystemService(KeyguardManager.class);
  boolean inPip=activity.isInPictureInPictureMode();
  boolean safePip=inPip&&(activity.preparingVideoPictureInPicture()?videoPipSurfaceReady&&!call:pipSurfaceReady);
  boolean keyguardLocked=keyguard.isKeyguardLocked(),deviceLocked=keyguard.isDeviceLocked();
  PrivateSurfacePolicy policy=new PrivateSurfacePolicy(keyguardLocked,deviceLocked,paused,call,safePip);boolean hide=policy.hidePrivate;if(activity.p2p!=null){activity.p2p.foreground(!paused&&!hide);activity.p2p.callSurface(!paused&&call);}
  if(activity.preparingVideoPictureInPicture()){
   String status="hide="+hide+" ready="+videoPipSurfaceReady+" keyguard="+keyguardLocked+" deviceLocked="+deviceLocked+" call="+call;
   if(!status.equals(lastVideoPipState)){android.util.Log.d("TamosVideoPip",status);lastVideoPipState=status;}
  }else lastVideoPipState="";
  if(hide){
   activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   shield.setVisibility(View.VISIBLE);shield.bringToFront();
   if(activity.fullscreenView!=null)activity.hideFullscreen();
   boolean preparingVideo=!locked()&&activity.preparingVideoPictureInPicture();
   activity.web.setVisibility(preparingVideo?View.VISIBLE:View.INVISIBLE);
  }
  activity.setShowWhenLocked(policy.showCallOverLock);activity.setTurnScreenOn(policy.showCallOverLock);
  if(!hide){shield.setVisibility(View.GONE);activity.web.setVisibility(View.VISIBLE);activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);}
  if(!call){name.setText(NativeLocale.text("Сфера заблокирована"));username.setVisibility(View.GONE);kind.setText("");avatar.identity("","TAMOS");status.setText(NativeLocale.text("Разблокируйте устройство, чтобы продолжить"));controls(false);}
 }
 void destroy(){handler.removeCallbacksAndMessages(null);activity.unregisterReceiver(receiver);avatar.release();}

 private final class Action extends LinearLayout {
  private final TextView caption;
  Action(String label,String glyph,int color,Runnable action){super(activity);setOrientation(VERTICAL);setGravity(Gravity.TOP|Gravity.CENTER_HORIZONTAL);setPadding(dp(4),dp(4),dp(4),dp(4));setMinimumHeight(dp(108));setClickable(true);setFocusable(true);setContentDescription(label);
   Glyph image=new Glyph(glyph);GradientDrawable bg=new GradientDrawable();bg.setShape(GradientDrawable.OVAL);bg.setColor(color);image.setBackground(bg);addView(image,new LinearLayout.LayoutParams(dp(64),dp(64)));
   caption=text(label,13,Color.WHITE);caption.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(8);addView(caption,lp);
   GradientDrawable mask=new GradientDrawable();mask.setColor(Color.WHITE);mask.setCornerRadius(dp(16));setForeground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x22b5a4ff),null,mask));setOnClickListener(v->action.run());
  }
  void label(String value){caption.setText(value);setContentDescription(value);}
  @Override public void setEnabled(boolean enabled){super.setEnabled(enabled);setAlpha(enabled?1f:.42f);}
 }
 private final class Glyph extends View {
  private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);private final String kind;
  Glyph(String value){super(activity);kind=value;setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);}
  @Override protected void onDraw(Canvas canvas){super.onDraw(canvas);canvas.save();canvas.translate(getWidth()*.27f,getHeight()*.27f);canvas.scale(getWidth()*.46f/24f,getHeight()*.46f/24f);paint.setColor(Color.WHITE);paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(1.8f);paint.setStrokeCap(Paint.Cap.ROUND);paint.setStrokeJoin(Paint.Join.ROUND);Path p=new Path();
   if(kind.equals("end")){p.moveTo(3,16);p.lineTo(3,12);p.cubicTo(8,6,16,6,21,12);p.lineTo(21,16);p.lineTo(16,16);p.lineTo(16,12);p.quadTo(12,10.7f,8,12);p.lineTo(8,16);p.close();canvas.drawPath(p,paint);}
   else if(kind.equals("video")){canvas.drawRoundRect(3,6,16,18,2,2,paint);p.moveTo(16,10);p.lineTo(22,6);p.lineTo(22,18);p.lineTo(16,14);canvas.drawPath(p,paint);}
   else if(kind.equals("mic")){canvas.drawRoundRect(9,2,15,14,3,3,paint);canvas.drawArc(5,5,19,18,0,180,false,paint);canvas.drawLine(12,18,12,22,paint);canvas.drawLine(8,22,16,22,paint);}
   else{p.moveTo(6,3);p.lineTo(3,5);p.quadTo(2,15,18,21);p.quadTo(20,22,22,18);p.lineTo(17,14);p.lineTo(14,17);p.quadTo(9,15,7,10);p.lineTo(10,7);p.close();canvas.drawPath(p,paint);}
   canvas.restore();
  }
 }
 private final class Avatar extends View {
  private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);private Bitmap photo;private String source="",initials="S";
  Avatar(){super(activity);setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);}
  void identity(String image,String display){StringBuilder letters=new StringBuilder();for(String part:display.trim().split("\\s+"))if(!part.isEmpty()&&letters.codePointCount(0,letters.length())<2)letters.appendCodePoint(part.codePointAt(0));initials=letters.length()==0?"S":letters.toString().toUpperCase(NativeLocale.locale());
   if(!source.equals(image)){release();source=image;
    try{if(image.startsWith("data:image/")&&image.length()<90001){byte[] raw=android.util.Base64.decode(image.substring(image.indexOf(',')+1),android.util.Base64.DEFAULT);BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(raw,0,raw.length,opt);if(opt.outWidth>0&&opt.outHeight>0&&opt.outWidth<=32768&&opt.outHeight<=32768){opt.inSampleSize=1;while(opt.outWidth/opt.inSampleSize>256||opt.outHeight/opt.inSampleSize>256)opt.inSampleSize*=2;opt.inJustDecodeBounds=false;photo=BitmapFactory.decodeByteArray(raw,0,raw.length,opt);}}}catch(Exception ignored){}
   }invalidate();
  }
  void release(){if(photo!=null){photo.recycle();photo=null;}}
  @Override protected void onDraw(Canvas canvas){super.onDraw(canvas);float r=Math.min(getWidth(),getHeight())/2f,cx=getWidth()/2f,cy=getHeight()/2f;paint.setStyle(Paint.Style.FILL);paint.setColor(0xff3a304d);canvas.drawCircle(cx,cy,r,paint);
   if(photo!=null){canvas.save();Path clip=new Path();clip.addCircle(cx,cy,r-dp(2),Path.Direction.CW);canvas.clipPath(clip);int side=Math.min(photo.getWidth(),photo.getHeight()),x=(photo.getWidth()-side)/2,y=(photo.getHeight()-side)/2;canvas.drawBitmap(photo,new Rect(x,y,x+side,y+side),new RectF(cx-r,cy-r,cx+r,cy+r),paint);canvas.restore();}
   else{paint.setColor(0xffdfd3f7);paint.setTextSize(dp(42));paint.setTextAlign(Paint.Align.CENTER);paint.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));canvas.drawText(initials,cx,cy-(paint.ascent()+paint.descent())/2,paint);}
   paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(dp(2));paint.setColor(0xffba9fe3);canvas.drawCircle(cx,cy,r-dp(1),paint);
  }
 }
}
