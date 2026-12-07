package app.sfera.messenger.network;
import org.json.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
final class AttachmentCrypto {
 static final String PREFIX="@sfera-attachment-v1:";static final int CHUNK=65536,MAX=32*1024*1024;static final long TTL=7*86400000L;
 static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte x:b)s.append(String.format(Locale.ROOT,"%02x",x&255));return s.toString();}
 static byte[] unhex(String s){byte[] b=new byte[s.length()/2];for(int i=0;i<b.length;i++)b[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);return b;}
 static String sha(byte[] b)throws Exception{return hex(MessageDigest.getInstance("SHA-256").digest(b));}
 static String random(int n){byte[] b=new byte[n];new SecureRandom().nextBytes(b);return hex(b);}
 static JSONObject validate(JSONObject d)throws Exception{
  Json.fields(d,"v","id","name","mime","size","chunks","chunk","nonce","key","token","sha256","caption","presentation","voice","duration","created","expires");
  for(String k:new String[]{"v","size","chunks","chunk","created","expires"})if(!(d.opt(k) instanceof Number)||d.getDouble(k)!=d.getLong(k))throw new NetworkError("BLOB_FORMAT");
  long size=d.getLong("size");if(d.getInt("v")!=1||!d.getString("id").matches("b-[a-f0-9]{64}")||size<0||size>MAX||d.getInt("chunk")!=CHUNK||d.getInt("chunks")!=Math.max(1,(size+CHUNK-1)/CHUNK)||d.getLong("expires")!=d.getLong("created")+TTL||!(d.opt("voice") instanceof Boolean)||!Arrays.asList("media","document").contains(d.getString("presentation")))throw new NetworkError("BLOB_FORMAT");
  Json.string(d,"name",200);Json.string(d,"mime",100);if(!(d.opt("caption") instanceof String)||d.getString("caption").length()>8000)throw new NetworkError("BLOB_FORMAT");
  if(!d.isNull("duration")&&(!(d.opt("duration") instanceof Number)||d.getDouble("duration")<0||d.getDouble("duration")>86400))throw new NetworkError("BLOB_FORMAT");
  for(String k:new String[]{"key","token","sha256"})if(!d.getString(k).matches("[a-f0-9]{64}"))throw new NetworkError("BLOB_FORMAT");if(!d.getString("nonce").matches("[a-f0-9]{16}"))throw new NetworkError("BLOB_FORMAT");return d;
 }
 static JSONObject create(JSONObject v)throws Exception{if(!(v.opt("size") instanceof Number)||v.getDouble("size")!=v.getLong("size"))throw new NetworkError("BLOB_SIZE");long size=v.getLong("size"),now=System.currentTimeMillis();return validate(Json.obj("v",1,"id","b-"+random(32),"name",v.get("name"),"mime",v.optString("mime","application/octet-stream"),"size",size,"chunks",Math.max(1,(size+CHUNK-1)/CHUNK),"chunk",CHUNK,"nonce",random(8),"key",random(32),"token",random(32),"sha256",String.join("",Collections.nCopies(64,"0")),"caption",v.optString("caption",""),"presentation",v.optString("presentation","media"),"voice",v.optBoolean("voice"),"duration",v.opt("duration"),"created",now,"expires",now+TTL));}
 static int length(JSONObject d,int i)throws Exception{if(i<0||i>=d.getInt("chunks"))throw new NetworkError("BLOB_INDEX");return (int)Math.min(CHUNK,Math.max(0,d.getLong("size")-(long)i*CHUNK));}
 static byte[] cipher(JSONObject d,int i,byte[] bytes,boolean encrypt)throws Exception{if(bytes.length!=length(d,i)+(encrypt?0:16))throw new NetworkError("BLOB_INTEGRITY");try{byte[] nonce=ByteBuffer.allocate(12).put(unhex(d.getString("nonce"))).putInt(i).array();Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(unhex(d.getString("key")),"AES"),new GCMParameterSpec(128,nonce));c.updateAAD(Json.encode(Json.array("sfera-attachment-v1",d.get("id"),i,d.get("chunks"),d.get("size"),d.get("chunk"))).getBytes(StandardCharsets.UTF_8));return c.doFinal(bytes);}catch(Exception e){throw new NetworkError("BLOB_INTEGRITY");}}
 static JSONObject parse(String text)throws Exception{if(!text.startsWith(PREFIX))return null;try{return validate(new JSONObject(text.substring(PREFIX.length())));}catch(Exception e){throw new NetworkError("BLOB_FORMAT");}}
 static JSONObject publicFile(JSONObject d)throws Exception{String mime=d.getString("mime"),kind=d.getString("presentation").equals("document")?"document":d.getBoolean("voice")?"voice":mime.startsWith("audio/")?"music":mime.split("/")[0];return Json.obj("id",d.get("id"),"name",d.get("name"),"mime",mime,"size",d.get("size"),"sha256",d.get("sha256"),"presentation",d.get("presentation"),"voice",d.get("voice"),"duration",d.get("duration"),"kind",kind,"p2p",true);}
}
