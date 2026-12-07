package app.sfera.messenger;

import android.content.Context;
import android.net.Uri;
import androidx.media3.common.C;
import androidx.media3.datasource.*;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** One producer per file; the decoder and export read that producer's disk spool. */
@androidx.annotation.OptIn(markerClass=androidx.media3.common.util.UnstableApi.class)
final class MusicStore {
 static final long LIMIT=512L*1024*1024;
 final File dir;final Context context;
 final String origin,token;
 final Map<String,Job> jobs=new ConcurrentHashMap<>();
 final ExecutorService io=Executors.newSingleThreadExecutor();
 final ExecutorService downloads=Executors.newFixedThreadPool(2),exports=Executors.newSingleThreadExecutor();
 volatile boolean closed;
 MusicStore(Context c,String origin,String owner,String token)throws Exception{
  if(!owner.matches("[a-f0-9-]{36}")||!origin.startsWith("https://"))throw new IOException(NativeLocale.text("Неверный аккаунт"));
  this.context=c.getApplicationContext();this.origin=origin;this.token=token;
  StringBuilder host=new StringBuilder();for(byte b:MessageDigest.getInstance("SHA-256").digest(origin.getBytes(java.nio.charset.StandardCharsets.UTF_8)))host.append(String.format("%02x",b));dir=new File(c.getFilesDir(),"music/"+host+"/"+owner);if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException(NativeLocale.text("Хранилище недоступно"));File[] stale=dir.listFiles((d,n)->n.endsWith(".part")||n.endsWith(".audio")&&!new File(d,n.replace(".audio",".json")).exists());if(stale!=null)for(File f:stale)f.delete();
 }
 File file(String id,String suffix)throws IOException{if(!id.matches("[a-f0-9-]{36}"))throw new IOException(NativeLocale.text("Неверный файл"));return new File(dir,id+suffix);}
 JSONObject read(String id)throws Exception{File f=file(id,".json");if(!f.isFile())return null;return new JSONObject(new String(java.nio.file.Files.readAllBytes(f.toPath()),java.nio.charset.StandardCharsets.UTF_8));}
 synchronized void write(String id,JSONObject value)throws Exception{File tmp=file(id,".json.tmp"),dest=file(id,".json");try(FileOutputStream out=new FileOutputStream(tmp)){out.write(value.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));out.getFD().sync();}java.nio.file.Files.move(tmp.toPath(),dest.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);}
 synchronized JSONArray list()throws Exception{JSONArray out=new JSONArray();File[] files=dir.listFiles((d,n)->n.endsWith(".json"));if(files!=null)for(File f:files){String id=f.getName().replace(".json","");try{JSONObject m=read(id);if(m!=null&&file(id,".audio").length()==m.optLong("size")&&m.optLong("size")>0)out.put(m);else f.delete();}catch(Exception ignored){}}return out;}
 synchronized void room(long size,String except)throws Exception{JSONArray all=list();long used=0;List<JSONObject> evict=new ArrayList<>();for(int i=0;i<all.length();i++){JSONObject m=all.getJSONObject(i);used+=m.getLong("size");if(!m.optBoolean("pinned")&&!m.getString("id").equals(except)&&(!jobs.containsKey(m.getString("id"))||(jobs.get(m.getString("id")).done&&jobs.get(m.getString("id")).readers==0)))evict.add(m);}for(Job job:new ArrayList<>(jobs.values()))if(!job.id.equals(except)&&read(job.id)==null){if(job.done&&!job.keep&&job.readers==0)remove(job.id);else used+=job.size;}evict.sort(Comparator.comparingLong(m->m.optLong("savedAt")));for(JSONObject m:evict){if(used+size<=LIMIT)break;remove(m.getString("id"));used-=m.getLong("size");}if(used+size>LIMIT||dir.getUsableSpace()<size+8*1024*1024)throw new IOException(NativeLocale.text("Недостаточно места. Очистите музыку в настройках."));}
 synchronized Job acquire(JSONObject track,boolean keep)throws Exception{
  if(closed)throw new IOException(NativeLocale.text("Аккаунт закрыт"));
  String id=track.getString("id");Job old=jobs.get(id);if(old!=null&&!old.failed()){if(keep&&!old.keep&&old.done)write(id,new JSONObject(old.track.toString()).put("savedAt",System.currentTimeMillis()).put("pinned",false));old.keep|=keep;return old;}
  Job j=new Job(track,keep);jobs.put(id,j);if(!j.done)downloads.execute(j);return j;
 }
 synchronized void remove(String id)throws Exception{Job j=jobs.remove(id);if(j!=null)j.cancel();file(id,".json").delete();file(id,".audio").delete();}
 synchronized void pin(String id,boolean pinned)throws Exception{JSONObject m=read(id);if(m==null)throw new IOException(NativeLocale.text("Сначала сохраните трек"));m.put("pinned",pinned);write(id,m);}
 synchronized void forget()throws Exception{for(String id:new ArrayList<>(jobs.keySet()))remove(id);JSONArray all=list();for(int n=0;n<all.length();n++)remove(all.getJSONObject(n).getString("id"));}
 synchronized void close(){closed=true;for(Job j:jobs.values())j.cancel();io.shutdownNow();downloads.shutdownNow();exports.shutdownNow();}
 final class Job implements Runnable{
  final JSONObject track;final String id;final File part,full;final long size;
  volatile int readers;volatile long available;volatile boolean done,cancelled,keep;volatile IOException error;volatile HttpURLConnection connection;
  Job(JSONObject t,boolean keep)throws Exception{track=new JSONObject(t.toString());id=t.getString("id");size=t.getLong("size");if(size<1||size>256L*1024*1024)throw new IOException(NativeLocale.text("Неверный размер музыки"));part=file(id,"."+UUID.randomUUID()+".part");full=file(id,".audio");this.keep=keep;JSONObject m=MusicStore.this.read(id);done=m!=null&&full.length()==size;available=done?size:0;if(done)this.keep=true;}
  boolean failed(){return cancelled||error!=null;}
  synchronized void wake(){notifyAll();}
  public void run(){try{
   if(cancelled||closed)throw new IOException(NativeLocale.text("Загрузка отменена"));room(size,id);app.sfera.messenger.network.CentralPolicy.require(context,origin);connection=app.sfera.messenger.network.CentralPolicy.open(context,origin,"/api/files/"+id);connection.setInstanceFollowRedirects(false);connection.setConnectTimeout(15000);connection.setReadTimeout(30000);connection.setRequestProperty("Authorization","Bearer "+token);
   if(connection.getResponseCode()!=200||connection.getContentLengthLong()!=size)throw new IOException(NativeLocale.text("Файл недоступен или изменился"));
   MessageDigest digest=MessageDigest.getInstance("SHA-256");
   try(InputStream in=connection.getInputStream();FileOutputStream out=new FileOutputStream(part)){byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1){app.sfera.messenger.network.CentralPolicy.require(context,origin);if(cancelled)throw new IOException(NativeLocale.text("Загрузка отменена"));if(available+n>size)throw new IOException(NativeLocale.text("Неверный размер файла"));out.write(buffer,0,n);digest.update(buffer,0,n);available+=n;wake();}out.getFD().sync();}
   if(available!=size)throw new IOException(NativeLocale.text("Загрузка прервалась"));StringBuilder hash=new StringBuilder();for(byte b:digest.digest())hash.append(String.format("%02x",b));String expected=track.optString("sha256");if(!expected.isEmpty()&&!expected.equals(hash.toString()))throw new IOException(NativeLocale.text("Файл повреждён"));
   // All dual-lock operations take Store before Job, as remove/cancel does.
   // A replaced producer owns a unique part and can never commit over its retry.
   synchronized(MusicStore.this){synchronized(this){if(cancelled||closed||jobs.get(id)!=this)throw new IOException(NativeLocale.text("Загрузка отменена"));java.nio.file.Files.move(part.toPath(),full.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);if(keep)write(id,new JSONObject(track.toString()).put("savedAt",System.currentTimeMillis()).put("pinned",false));done=true;notifyAll();}}
  }catch(Exception e){error=e instanceof IOException?(IOException)e:new IOException(e);wake();}finally{app.sfera.messenger.network.CentralPolicy.release(connection);if(!done)part.delete();}}
  synchronized int read(long position,byte[] buffer,int offset,int count)throws IOException{
   if(count==0)return 0;while(available<=position&&!done&&!failed())try{wait(1000);}catch(InterruptedException e){Thread.currentThread().interrupt();throw new IOException(NativeLocale.text("Чтение отменено"),e);}
   if(error!=null)throw error;if(cancelled)throw new IOException(NativeLocale.text("Загрузка отменена"));if(position>=size)return C.RESULT_END_OF_INPUT;
   // Rename and each read are serialized; only a small byte buffer is held in memory.
   try(RandomAccessFile in=new RandomAccessFile(done?full:part,"r")){in.seek(position);return in.read(buffer,offset,(int)Math.min(count,available-position));}
  }
  synchronized void cancel(){cancelled=true;if(connection!=null)connection.disconnect();notifyAll();if(done&&!keep)full.delete();}
  void export(OutputStream out)throws Exception{long at=0;byte[] b=new byte[65536];while(at<size){int n=read(at,b,0,b.length);if(n<0)break;out.write(b,0,n);at+=n;}synchronized(this){while(!done&&!failed())wait(1000);}if(failed()||at!=size)throw new IOException(NativeLocale.text("Не удалось сохранить файл"));}
 }
 synchronized Job lease(JSONObject track,boolean keep)throws Exception{Job j=acquire(track,keep);j.readers++;return j;}
 synchronized void unlease(Job job){job.readers--;}
 DataSource source(Map<String,JSONObject> tracks,boolean keep){return new BaseDataSource(false){Job job;Uri uri;long position,remaining;boolean opened;
  public long open(DataSpec spec)throws IOException{try{uri=spec.uri;JSONObject t=tracks.get(uri.getLastPathSegment());if(t==null)throw new IOException(NativeLocale.text("Трек недоступен"));transferInitializing(spec);job=lease(t,keep);opened=true;position=spec.position;remaining=spec.length==C.LENGTH_UNSET?job.size-position:Math.min(spec.length,job.size-position);if(remaining<0)throw new IOException(NativeLocale.text("Неверная позиция"));transferStarted(spec);return remaining;}catch(Exception e){close();throw e instanceof IOException?(IOException)e:new IOException(e);}}
  public int read(byte[] b,int off,int len)throws IOException{if(len==0)return 0;if(remaining==0)return C.RESULT_END_OF_INPUT;int n=job.read(position,b,off,(int)Math.min(remaining,len));if(n>0){position+=n;remaining-=n;bytesTransferred(n);}return n;}
  public Uri getUri(){return uri;}public void close(){if(opened){opened=false;unlease(job);transferEnded();}}
 };}
}
