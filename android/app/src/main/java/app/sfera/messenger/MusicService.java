package app.sfera.messenger;

import android.app.PendingIntent;
import android.content.*;
import android.net.Uri;
import android.os.*;
import androidx.media3.common.*;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.session.*;
import java.util.*;
import org.json.*;

@androidx.annotation.OptIn(markerClass=androidx.media3.common.util.UnstableApi.class)
public final class MusicService extends MediaSessionService {
 static MusicService instance;
 ExoPlayer player;MediaSession session;MusicStore store;String owner="",origin="",error="",playbackId="";
 final Map<String,JSONObject> tracks=new java.util.concurrent.ConcurrentHashMap<>();
 final Handler handler=new Handler(Looper.getMainLooper());boolean keep=true,interrupted,dismissed;
 final Runnable tick=new Runnable(){public void run(){publish();handler.postDelayed(this,500);}};
 @Override public void onCreate(){super.onCreate();instance=this;handler.post(tick);}
 @Override public MediaSession onGetSession(MediaSession.ControllerInfo info){return session;}
 private void setup(JSONObject d)throws Exception{
  String account=d.getString("owner"),server=d.getString("origin");if(store!=null&&(!owner.equals(account)||!origin.equals(server)))releasePlayer();
  if(store!=null)return;owner=account;origin=server;store=new MusicStore(this,server,owner,d.getString("token"));
  player=new ExoPlayer.Builder(this).setMediaSourceFactory(new DefaultMediaSourceFactory(()->store.source(tracks,keep))).build();
  player.setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),true);player.setHandleAudioBecomingNoisy(true);player.setWakeMode(C.WAKE_MODE_LOCAL);
  player.addListener(new Player.Listener(){public void onEvents(Player p,Player.Events e){publish();}public void onPlayerError(PlaybackException e){error=NativeLocale.text("Не удалось воспроизвести. Повторите или скачайте файл.");publish();}});
  session=new MediaSession.Builder(this,player).setSessionActivity(PendingIntent.getActivity(this,81,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT)).setCallback(new MediaSession.Callback(){
   @Override public MediaSession.ConnectionResult onConnect(MediaSession s,MediaSession.ControllerInfo c){if(!c.isTrusted()&&!getPackageName().equals(c.getPackageName()))return MediaSession.ConnectionResult.reject();return new MediaSession.ConnectionResult.AcceptedResultBuilder(s).setAvailablePlayerCommands(player.getAvailableCommands().buildUpon().remove(Player.COMMAND_CHANGE_MEDIA_ITEMS).remove(Player.COMMAND_SET_MEDIA_ITEM).build()).build();}
  }).build();addSession(session);
 }
 static void command(MainActivity a,String json){a.runOnUiThread(()->{try{if(instance==null){a.startService(new Intent(a,MusicService.class).setAction("sfera.music").putExtra("command",json));}else instance.handle(new JSONObject(json));}catch(Exception e){CallRuntime.script("window.sferaMusicNative?.({error:'Не удалось запустить музыку'})");}});}
 @Override public int onStartCommand(Intent i,int flags,int startId){if(i!=null&&"sfera.music".equals(i.getAction())){try{handle(new JSONObject(i.getStringExtra("command")));}catch(Exception e){error=e.getMessage();publish();}return START_NOT_STICKY;}return super.onStartCommand(i,flags,startId);}
 void handle(JSONObject d)throws Exception{
  String action=d.getString("action");if(action.equals("release")){releasePlayer();stopSelf();return;}setup(d);keep=d.optBoolean("keep",true);if(Arrays.asList("queue","play","stop").contains(action)){playbackId=d.optString("playbackId");dismissed=action.equals("stop");}else if(!d.has("request")&&d.has("playbackId")&&!playbackId.equals(d.optString("playbackId")))return;
  if(d.has("request")){if(action.equals("forget")){player.stop();player.clearMediaItems();}MusicStore target=store;target.io.execute(()->{JSONObject reply=new JSONObject();try{reply.put("request",d.getString("request"));Object result=null;
   if(action.equals("list")){JSONArray list=target.list();for(int n=0;n<list.length();n++)list.getJSONObject(n).put("complete",true);for(MusicStore.Job j:target.jobs.values())if(!j.done)list.put(new JSONObject(j.track.toString()).put("complete",false).put("loaded",j.available).put("active",!j.failed()).put("error",j.error==null?"":j.error.getMessage()));result=list;}
   else if(action.equals("load")){MusicStore.Job j=target.acquire(d.getJSONObject("track"),d.optBoolean("keep",true));result=new JSONObject().put("loaded",j.available).put("complete",j.done&&j.keep);}
   else if(action.equals("pin"))target.pin(d.getString("id"),d.optBoolean("value"));
   else if(action.equals("remove"))target.remove(d.getString("id"));
   else if(action.equals("forget"))target.forget();
   else if(action.equals("clear")){JSONArray all=target.list();for(int n=0;n<all.length();n++){JSONObject t=all.getJSONObject(n);if(!t.optBoolean("pinned")&&!t.getString("id").equals(d.optString("current")))target.remove(t.getString("id"));}}
   reply.put("result",result==null?JSONObject.NULL:result);
  }catch(Exception e){try{reply.put("error",e.getMessage()==null?NativeLocale.text("Не удалось открыть хранилище"):e.getMessage());}catch(Exception ignored){}}CallRuntime.script("window.sferaMusicReply?.("+reply+")");});return;}
  if(action.equals("append")){JSONArray rows=d.getJSONArray("tracks");for(int i=0;i<rows.length();i++){JSONObject t=rows.getJSONObject(i);String id=t.getString("id");if(tracks.containsKey(id))continue;tracks.put(id,t);player.addMediaItem(new MediaItem.Builder().setMediaId(id).setUri("sfera-music:///"+id).setMediaMetadata(new MediaMetadata.Builder().setTitle(t.optString("title",t.optString("name"))).setArtist(t.optString("artist")).build()).build());}return;}
  if(action.equals("queue")){JSONArray rows=d.getJSONArray("tracks");int selected=d.optInt("index",0);List<MediaItem> items=new ArrayList<>();tracks.clear();for(int i=0;i<rows.length();i++){JSONObject t=rows.getJSONObject(i);String id=t.getString("id");tracks.put(id,t);MediaMetadata.Builder meta=new MediaMetadata.Builder().setTitle(t.optString("title",t.optString("name"))).setArtist(t.optString("artist"));String cover=t.optString("cover");if(cover.startsWith("data:image/")&&cover.length()<150000)try{meta.setArtworkData(android.util.Base64.decode(cover.substring(cover.indexOf(',')+1),0),MediaMetadata.PICTURE_TYPE_FRONT_COVER);}catch(Exception ignored){}items.add(new MediaItem.Builder().setMediaId(id).setUri("sfera-music:///"+id).setMediaMetadata(meta.build()).build());}error="";player.setMediaItems(items,Math.max(0,Math.min(selected,items.size()-1)),d.optLong("position",0));player.setRepeatMode(d.optInt("repeat",0));player.setShuffleModeEnabled(d.optBoolean("shuffle"));player.prepare();player.setPlayWhenReady(d.optBoolean("play",true));}
  else if(action.equals("play")){error="";if(player.getPlaybackState()==Player.STATE_IDLE)player.prepare();player.play();interrupted=false;}
  else if(action.equals("pause")){player.pause();interrupted=false;}
  else if(action.equals("interrupt")){interrupted=player.getPlayWhenReady();player.pause();}
  else if(action.equals("resume")){if(interrupted)player.play();interrupted=false;}
  else if(action.equals("stop")){player.stop();player.clearMediaItems();tracks.clear();interrupted=false;error="";stopForeground(true);}
  else if(action.equals("seek"))player.seekTo(Math.max(0,d.optLong("position")));
  else if(action.equals("next"))player.seekToNextMediaItem();
  else if(action.equals("previous")){if(player.getCurrentPosition()>3000)player.seekTo(0);else player.seekToPreviousMediaItem();}
  else if(action.equals("repeat"))player.setRepeatMode(d.optInt("value"));
  else if(action.equals("shuffle"))player.setShuffleModeEnabled(d.optBoolean("value"));
  else if(action.equals("save"))store.acquire(d.getJSONObject("track"),true);
  else if(action.equals("cancel"))store.remove(d.getString("id"));
  else if(action.equals("pin"))store.pin(d.getString("id"),d.optBoolean("value"));
  else if(action.equals("clear")){JSONArray all=store.list();String current=player.getCurrentMediaItem()==null?"":player.getCurrentMediaItem().mediaId;for(int i=0;i<all.length();i++){JSONObject t=all.getJSONObject(i);if(!t.optBoolean("pinned")&&!current.equals(t.getString("id")))store.remove(t.getString("id"));}}
  publish();
 }
 static void export(MainActivity activity,String json,Uri uri){try{MusicService service=instance;JSONObject d=new JSONObject(json);if(service==null||service.store==null||!service.owner.equals(d.getString("owner")))throw new Exception(NativeLocale.text("Аккаунт изменился"));MusicStore target=service.store;target.exports.execute(()->{try{MusicStore.Job j=target.lease(d.getJSONObject("track"),true);try(java.io.OutputStream out=activity.getContentResolver().openOutputStream(uri)){if(out==null)throw new java.io.IOException(NativeLocale.text("Не удалось открыть файл"));j.export(out);}finally{target.unlease(j);}activity.runOnUiThread(()->android.widget.Toast.makeText(activity,NativeLocale.text("Файл сохранён"),android.widget.Toast.LENGTH_SHORT).show());}catch(Exception e){try{android.provider.DocumentsContract.deleteDocument(activity.getContentResolver(),uri);}catch(Exception ignored){}activity.runOnUiThread(()->android.widget.Toast.makeText(activity,NativeLocale.text("Сохранение не завершено. Повторите действие."),android.widget.Toast.LENGTH_LONG).show());}});}catch(Exception e){android.widget.Toast.makeText(activity,e.getMessage(),android.widget.Toast.LENGTH_LONG).show();}}
 void publish(){if(player==null||store==null)return;try{JSONObject d=new JSONObject().put("owner",owner).put("playbackId",playbackId).put("dismissed",dismissed).put("id",player.getCurrentMediaItem()==null?"":player.getCurrentMediaItem().mediaId).put("index",player.getCurrentMediaItemIndex()).put("position",player.getCurrentPosition()/1000.0).put("duration",Math.max(0,player.getDuration())/1000.0).put("playing",player.getPlayWhenReady()).put("buffering",player.getPlaybackState()==Player.STATE_BUFFERING).put("error",error).put("repeat",player.getRepeatMode()).put("shuffle",player.getShuffleModeEnabled());JSONArray downloads=new JSONArray();for(MusicStore.Job j:store.jobs.values())downloads.put(new JSONObject().put("id",j.id).put("loaded",j.available).put("size",j.size).put("complete",j.done&&j.keep).put("active",!j.done&&!j.failed()).put("error",j.error==null?"":j.error.getMessage()));d.put("downloads",downloads);CallRuntime.script("window.sferaMusicNative?.("+d+")");}catch(Exception ignored){}}
 void releasePlayer(){if(player!=null){player.release();player=null;}if(session!=null){removeSession(session);session.release();session=null;}if(store!=null){store.close();store=null;}tracks.clear();}
 @Override public void onDestroy(){handler.removeCallbacksAndMessages(null);releasePlayer();instance=null;super.onDestroy();}
}
