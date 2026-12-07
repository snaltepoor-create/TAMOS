package app.sfera.messenger;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import android.provider.OpenableColumns;import java.io.*;
public class ShareProvider extends ContentProvider {
 static void shareImageData(MainActivity a,String data){
  if(data==null||data.length()>120000||!data.matches("data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+"))return;
  new Thread(()->{try{int split=data.indexOf(',');String mime=data.substring(5,data.indexOf(';'));String ext=mime.equals("image/jpeg")?"jpg":mime.substring(6);File directory=new File(a.getCacheDir(),"shared-media");directory.mkdirs();File output=new File(directory,java.util.UUID.randomUUID()+"."+ext);try(OutputStream stream=new FileOutputStream(output)){stream.write(android.util.Base64.decode(data.substring(split+1),android.util.Base64.DEFAULT));}Uri uri=Uri.parse("content://"+a.getPackageName()+".share/"+output.getName());a.runOnUiThread(()->{Intent send=new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM,uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);send.setClipData(ClipData.newRawUri(NativeLocale.text("Сфера"),uri));a.startActivity(Intent.createChooser(send,NativeLocale.text("Поделиться фотографией")));});}catch(Exception e){a.runOnUiThread(()->android.widget.Toast.makeText(a,NativeLocale.text("Не удалось подготовить фотографию"),android.widget.Toast.LENGTH_LONG).show());}},"sfera-share-avatar").start();
 }
 public boolean onCreate(){return true;}
 private File file(Uri uri)throws FileNotFoundException{String name=uri.getLastPathSegment();if(name==null||!name.matches("[a-f0-9-]{36}\\.(jpg|png|webp|gif|mp4|webm|bin)"))throw new FileNotFoundException();return new File(new File(getContext().getCacheDir(),"shared-media"),name);}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{if(!mode.equals("r"))throw new FileNotFoundException();return ParcelFileDescriptor.open(file(uri),ParcelFileDescriptor.MODE_READ_ONLY);}
 public String getType(Uri uri){String ext=uri.getLastPathSegment();String mime=android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext.substring(ext.lastIndexOf('.')+1));return mime==null?"application/octet-stream":mime;}
 public Cursor query(Uri uri,String[] p,String s,String[] a,String o){try{File f=file(uri);MatrixCursor c=new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE});c.addRow(new Object[]{NativeLocale.text("Сфера.")+f.getName().split("\\.")[1],f.length()});return c;}catch(Exception e){return null;}}
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}

 static void share(MainActivity activity,String id,String mime){dispatchMedia(activity,id,mime,false);}
 static void open(MainActivity activity,String id,String mime){dispatchMedia(activity,id,mime,true);}
 static void dispatchMedia(MainActivity activity,String id,String mime,boolean external){
  if(id==null||!id.matches("[a-f0-9-]{36}")||mime==null||mime.length()>100)return;
  final String server=activity.origin;
  new Thread(()->{
   java.net.HttpURLConnection connection=null;
   File output=null;
   try{
    org.json.JSONObject vault=activity.readVault();
    String selected=vault.optString("selected"),token=null;
    org.json.JSONArray accounts=vault.getJSONArray("accounts");
    for(int n=0;n<accounts.length();n++){org.json.JSONObject account=accounts.getJSONObject(n);if(account.optString("userId").equals(selected))token=account.getString("token");}
    if(token==null)throw new IOException();
    String extension=android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
    if(extension==null||!extension.matches("jpg|png|webp|gif|mp4|webm"))extension="bin";
    File directory=new File(activity.getCacheDir(),"shared-media");directory.mkdirs();
    output=new File(directory,java.util.UUID.randomUUID()+"."+extension);
    connection=app.sfera.messenger.network.CentralPolicy.open(activity,server,"/api/files/"+id);
    connection.setInstanceFollowRedirects(false);connection.setConnectTimeout(10000);connection.setReadTimeout(30000);
    connection.setRequestProperty("Authorization","Bearer "+token);
    if(connection.getResponseCode()!=200)throw new IOException();
    try(InputStream input=connection.getInputStream();OutputStream target=new FileOutputStream(output)){
     byte[] buffer=new byte[65536];long size=0;int count;
     while((count=input.read(buffer))!=-1){app.sfera.messenger.network.CentralPolicy.require(activity,server);size+=count;if(size>256L*1024*1024)throw new IOException();target.write(buffer,0,count);}
    }
    if(!selected.equals(activity.readVault().optString("selected"))||!server.equals(activity.origin))throw new IOException();
    Uri uri=Uri.parse("content://"+activity.getPackageName()+".share/"+output.getName());
    activity.runOnUiThread(()->{
     if(activity.isDestroyed()||activity.privacy.locked())return;
     try{
      app.sfera.messenger.network.CentralPolicy.require(activity,server);
      Intent intent=external?new Intent(Intent.ACTION_VIEW).setDataAndType(uri,mime):new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM,uri);
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);intent.setClipData(ClipData.newRawUri(NativeLocale.text("Сфера"),uri));
      activity.startActivity(Intent.createChooser(intent,NativeLocale.text(external?"Открыть в...":"Поделиться")));
     }catch(Exception error){android.widget.Toast.makeText(activity,NativeLocale.text("Не удалось подготовить файл. Повторите загрузку."),android.widget.Toast.LENGTH_LONG).show();}
    });
   }catch(Exception error){if(output!=null)output.delete();activity.runOnUiThread(()->android.widget.Toast.makeText(activity,NativeLocale.text("Не удалось подготовить файл. Повторите загрузку."),android.widget.Toast.LENGTH_LONG).show());}
   finally{app.sfera.messenger.network.CentralPolicy.release(connection);}
  },"sfera-open-media").start();
 }
}
