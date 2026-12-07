package app.sfera.messenger.network;
import org.junit.Test;
import org.json.*;
import static org.junit.Assert.*;
public class AttachmentCryptoTest {
 JSONObject descriptor() throws Exception {
  JSONObject d=AttachmentCrypto.create(Json.obj("name","vector","size",4,"duration",JSONObject.NULL));
  d.put("id","b-"+String.join("",java.util.Collections.nCopies(64,"1")));
  d.put("key",String.join("",java.util.Collections.nCopies(64,"0")));
  d.put("nonce",String.join("",java.util.Collections.nCopies(16,"0")));
  return d;
 }
 @Test public void nodeAndJavaUseIdenticalNonceAadAndTag() throws Exception {
  JSONObject d=descriptor();byte[] plain={0,1,2,(byte)255};
  byte[] cipher=AttachmentCrypto.cipher(d,0,plain,true);
  assertEquals("cea642c253821a1d1918295089d8302c40c48a4f",AttachmentCrypto.hex(cipher));
  assertArrayEquals(plain,AttachmentCrypto.cipher(d,0,cipher,false));
  assertFalse(AttachmentCrypto.publicFile(d).has("key"));assertFalse(AttachmentCrypto.publicFile(d).has("token"));
 }
 @Test public void corruptionAndWrongFileFailAuthentication() throws Exception {
  JSONObject d=descriptor();byte[] encrypted=AttachmentCrypto.cipher(d,0,new byte[]{0,1,2,(byte)255},true);
  encrypted[3]^=1;try{AttachmentCrypto.cipher(d,0,encrypted,false);fail();}catch(NetworkError e){assertEquals("BLOB_INTEGRITY",e.code);}
  encrypted[3]^=1;d.put("id","b-"+String.join("",java.util.Collections.nCopies(64,"2")));
  try{AttachmentCrypto.cipher(d,0,encrypted,false);fail();}catch(NetworkError e){assertEquals("BLOB_INTEGRITY",e.code);}
 }
 @Test public void reorderedDescriptorIsTheSameAndUnknownFieldsAreRefused() throws Exception {
  JSONObject a=descriptor(),b=new JSONObject();java.util.List<String> keys=new java.util.ArrayList<>();a.keys().forEachRemaining(keys::add);java.util.Collections.reverse(keys);for(String k:keys)b.put(k,a.get(k));
  assertTrue(AttachmentTransfers.same(a,b));b.put("unsafe",true);try{AttachmentCrypto.validate(b);fail();}catch(NetworkError expected){}
 }
 @Test public void metadataDoesNotReserveCacheAndClearingReleasesCapacity() throws Exception {
  BackgroundTest.Memory store=new BackgroundTest.Memory();
  for(int i=0;i<128;i++){JSONObject d=AttachmentCrypto.create(Json.obj("name","metadata-"+i,"size",32*1024*1024));store.put("blob:"+d.getString("id"),Json.obj("descriptor",d,"state","available","received",false,"reserved",false));}
  JSONObject next=descriptor();AttachmentTransfers.capacity(store,next);
  JSONObject cached=store.object(store.keys("blob:").get(0));cached.put("received",true);cached.put("reserved",true);cached.put("state","received");assertTrue(AttachmentTransfers.reserved(cached));cached.put("received",false);cached.put("reserved",false);assertFalse(AttachmentTransfers.reserved(cached));
  for(int i=0;i<8;i++){String key=store.keys("blob:").get(i);JSONObject r=store.object(key);r.put("reserved",true);store.put(key,r);}
  try{AttachmentTransfers.capacity(store,next);fail("byte quota");}catch(NetworkError e){assertEquals("BLOB_LOCAL_FULL",e.code);}
 }
}
