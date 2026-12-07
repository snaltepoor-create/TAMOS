package app.sfera.messenger;
import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.*;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Page metadata; open original bytes only for selected media. */
final class DeviceGallery {
 private static final Map<String,Uri> files=new ConcurrentHashMap<>();
 private static final ExecutorService worker=Executors.newSingleThreadExecutor();
 private static volatile JSONObject pending=new JSONObject();
 private static int session=-1;
 private static final android.util.LruCache<String,byte[]> thumbnails=new android.util.LruCache<String,byte[]>(8*1024*1024){protected int sizeOf(String key,byte[] value){return value.length;}};
 static void request(MainActivity a){request(a,"{}");}
 static void request(MainActivity a,String options){
  try{pending=new JSONObject(options);}catch(JSONException e){pending=new JSONObject();}
  List<String> permissions=new ArrayList<>();
  if(Build.VERSION.SDK_INT>=33){permissions.add(Manifest.permission.READ_MEDIA_IMAGES);permissions.add(Manifest.permission.READ_MEDIA_VIDEO);if(Build.VERSION.SDK_INT>=34)permissions.add(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED);}else permissions.add(Manifest.permission.READ_EXTERNAL_STORAGE);
  boolean allowed=false;for(String permission:permissions)if(a.checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED)allowed=true;
  if(allowed)load(a);else if(!PermissionOnce.request(a,permissions.toArray(new String[0]),60))load(a);
 }
 static void load(MainActivity a){
  final JSONObject options=pending;
  if(session!=options.optInt("session")){session=options.optInt("session");files.clear();}
  worker.execute(()->{
   if(options!=pending)return;
   JSONArray result=new JSONArray(),albums=new JSONArray();String error="";long next=0;boolean more=false;
   try{
    Uri collection=MediaStore.Files.getContentUri("external");
    String album=options.optString("album","recent"),filter=options.optString("filter","all");
    List<String> args=new ArrayList<>(Arrays.asList("1","3"));String selection="media_type IN (?,?)";
    if(filter.equals("photo")||album.equals("photos"))selection+=" AND media_type=1";
    if(filter.equals("video")||album.equals("videos"))selection+=" AND media_type=3";
    if(album.startsWith("bucket:")){selection+=" AND bucket_id=?";args.add(album.substring(7));}
    else if(Arrays.asList("camera","screenshots","downloads").contains(album)){
     String column=Build.VERSION.SDK_INT>=29?"relative_path":"_data";
     selection+=" AND (LOWER("+column+") LIKE ? OR LOWER(bucket_display_name) LIKE ?)";
     String pattern=album.equals("camera")?"%dcim/camera%":album.equals("screenshots")?"%screenshot%":"%download%";
     args.add(pattern);args.add(album.equals("camera")?"camera":pattern);
    }else if(album.equals("favorites")){
     JSONArray favorites=options.optJSONArray("favorites");List<String> ids=new ArrayList<>();
     if(favorites!=null)for(int n=0;n<Math.min(favorites.length(),500);n++){String key=favorites.optString(n);if(key.matches("m[0-9]+"))ids.add(key.substring(1));}
     String own=ids.isEmpty()?"0":"_id IN ("+String.join(",",Collections.nCopies(ids.size(),"?"))+")";
     selection+=" AND ("+(Build.VERSION.SDK_INT>=30?"is_favorite=1 OR ":"")+own+")";args.addAll(ids);
    }
    long before=options.optLong("before",0);if(before>0){selection+=" AND _id<?";args.add(String.valueOf(before));}
    List<String> cols=new ArrayList<>(Arrays.asList("_id","_display_name","mime_type","media_type","duration","width","height","bucket_id","bucket_display_name","date_added"));if(Build.VERSION.SDK_INT>=30)cols.add("is_favorite");
    android.os.Bundle query=new android.os.Bundle();query.putString(ContentResolver.QUERY_ARG_SQL_SELECTION,selection);query.putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS,args.toArray(new String[0]));query.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER,"_id DESC");query.putInt(ContentResolver.QUERY_ARG_LIMIT,61);
    try(Cursor cursor=a.getContentResolver().query(collection,cols.toArray(new String[0]),query,null)){
     while(cursor!=null&&cursor.moveToNext()){
      if(options!=pending)return;
      if(result.length()==60){more=true;break;}
      boolean video=cursor.getInt(3)==3;long id=cursor.getLong(0);String key="m"+id;
      Uri uri=ContentUris.withAppendedId(video?MediaStore.Video.Media.EXTERNAL_CONTENT_URI:MediaStore.Images.Media.EXTERNAL_CONTENT_URI,id);files.put(key,uri);next=id;
      result.put(new JSONObject().put("id",key).put("name",cursor.getString(1)).put("mime",cursor.getString(2)).put("duration",cursor.getLong(4)/1000d).put("width",cursor.getInt(5)).put("height",cursor.getInt(6)).put("albumId","bucket:"+cursor.getString(7)).put("albumName",cursor.getString(8)).put("created",cursor.getLong(9)*1000).put("favorite",Build.VERSION.SDK_INT>=30&&cursor.getInt(10)==1).put("src","/_device-media/"+key).put("thumb","/_device-media/"+key+"/thumb"));
     }
    }
    if(before==0){Map<String,JSONObject> catalog=new LinkedHashMap<>();
     try(Cursor c=a.getContentResolver().query(collection,new String[]{"bucket_id","bucket_display_name"},"media_type IN (1,3)",null,"bucket_display_name ASC")){
      while(c!=null&&c.moveToNext()){if(options!=pending)return;String key="bucket:"+c.getString(0);JSONObject entry=catalog.get(key);if(entry==null){entry=new JSONObject().put("id",key).put("name",c.getString(1)==null?NativeLocale.text("Без альбома"):c.getString(1)).put("count",0);catalog.put(key,entry);}entry.put("count",entry.optInt("count")+1);}
     }for(JSONObject entry:catalog.values())albums.put(entry);
    }
   }catch(SecurityException e){error=NativeLocale.text("Разрешите доступ к фото и видео или выберите файлы через галерею Android.");}
   catch(Exception e){error=NativeLocale.text("Не удалось прочитать альбом. Можно выбрать файлы вручную.");}
   if(options!=pending)return;
   try{final String data=new JSONObject().put("request",options.optInt("request")).put("items",result).put("albums",albums).put("next",more?next:0).put("error",error).toString();a.runOnUiThread(()->{if(a.web!=null)a.web.evaluateJavascript("window.sferaGalleryLoaded?.("+data+")",null);});}catch(JSONException ignored){}
  });
 }
 static WebResourceResponse intercept(MainActivity a,Uri url){
  String[] parts=url.getPath().split("/");Uri file=parts.length>=3?files.get(parts[2]):null;if(file==null)return missing();
  try{
   if(parts.length==4&&parts[3].equals("thumb")){
    byte[] cached=thumbnails.get(file.toString());if(cached!=null)return new WebResourceResponse("image/jpeg",null,new ByteArrayInputStream(cached));
    Bitmap bitmap;if(Build.VERSION.SDK_INT>=29)bitmap=a.getContentResolver().loadThumbnail(file,new android.util.Size(320,320),null);
    else if(file.toString().contains("/video/"))bitmap=MediaStore.Video.Thumbnails.getThumbnail(a.getContentResolver(),ContentUris.parseId(file),MediaStore.Video.Thumbnails.MINI_KIND,null);
    else bitmap=MediaStore.Images.Thumbnails.getThumbnail(a.getContentResolver(),ContentUris.parseId(file),MediaStore.Images.Thumbnails.MINI_KIND,null);
    if(bitmap==null)throw new IOException();ByteArrayOutputStream bytes=new ByteArrayOutputStream();bitmap.compress(Bitmap.CompressFormat.JPEG,80,bytes);bitmap.recycle();byte[] compressed=bytes.toByteArray();thumbnails.put(file.toString(),compressed);return new WebResourceResponse("image/jpeg",null,new ByteArrayInputStream(compressed));
   }
   return new WebResourceResponse(a.getContentResolver().getType(file),null,a.getContentResolver().openInputStream(file));
  }catch(Exception e){return missing();}
 }
 private static WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
}
