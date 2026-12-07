package app.sfera.messenger.network;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.security.keystore.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;
import java.io.File;
import java.util.*;
import org.json.*;
final class SealedStore implements ProtocolStore {
    final SQLiteDatabase db;final javax.crypto.SecretKey key;
    final String alias;
    // Bounded process-local read cache. SQLite ciphertext is still checked on
    // every read; commits, AAD, Keystore key and on-disk format stay unchanged.
    static final class Cached {final byte[] sealed,plain;Cached(byte[] s,byte[] p){sealed=s.clone();plain=p.clone();}void erase(){Arrays.fill(plain,(byte)0);}}
    final LinkedHashMap<String,Cached> reads=new LinkedHashMap<>(16,.75f,true);
    int readBytes;
    long readCount,readHits,readNanos,gcmNanos,sealedReadBytes,rollbackEpoch,routingEpoch;
    public synchronized long routingEpoch(){return routingEpoch;}
    static boolean routingKey(String name){return name.matches("^(community:|community-peer:|peer-devices:|device-peer:|trust:).*|account-devices|binding");}
    public synchronized long rollbackEpoch(){return rollbackEpoch;}
    synchronized JSONObject diagnostics()throws Exception{return Json.obj("reads",readCount,"hits",readHits,"readMs",readNanos/1000000,"gcmMs",gcmNanos/1000000,"sealedBytesRead",sealedReadBytes,"cachedEntries",reads.size(),"cacheBytes",readBytes);}
    void evict(String name){Cached r=reads.remove(name);if(r!=null){readBytes-=r.sealed.length+r.plain.length;r.erase();}}
    void forgetReads(){for(Cached r:reads.values())r.erase();reads.clear();readBytes=0;}
    void remember(String name,byte[] sealed,byte[] plain){evict(name);if(plain.length>65536)return;Cached r=new Cached(sealed,plain);reads.put(name,r);readBytes+=r.sealed.length+r.plain.length;while(reads.size()>512||readBytes>2097152)evict(reads.keySet().iterator().next());}
    SealedStore(Context c,String origin)throws Exception{
        String scope=Json.hash(origin);alias="sfera-p2p-stage4-v1-"+scope;
        File file=file(c,origin);boolean existed=file.exists();
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(!ks.containsAlias(alias)){
            if(existed)throw new NetworkError("SECURE_STORAGE_LOCKED");
            KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setRandomizedEncryptionRequired(true).build());g.generateKey();
        }
        key=(javax.crypto.SecretKey)ks.getKey(alias,null);if(key==null)throw new NetworkError("SECURE_STORAGE_LOCKED");
        db=SQLiteDatabase.openOrCreateDatabase(file,null);
        try{
            // journal_mode returns a row; Android rejects it through execSQL.
            try(Cursor mode=db.rawQuery("PRAGMA journal_mode=DELETE",null)){
                if(!mode.moveToFirst()||!"delete".equalsIgnoreCase(mode.getString(0)))throw new NetworkError("SECURE_STORAGE_LOCKED");
            }
            db.execSQL("PRAGMA synchronous=FULL");
            int version=db.getVersion();if(version!=0&&version!=1)throw new NetworkError("SECURE_STORAGE_LOCKED");
            db.execSQL("CREATE TABLE IF NOT EXISTS sealed(k TEXT PRIMARY KEY,value BLOB NOT NULL)");db.setVersion(1);
            if(existed&&get("identity")==null)throw new NetworkError("SECURE_STORAGE_LOCKED");
        }catch(Exception e){db.close();throw e;}
    }
    static File file(Context c,String origin)throws Exception{return new File(c.getNoBackupFilesDir(),"network-stage4-"+Json.hash(origin)+".sqlite");}
    public synchronized <T>T transaction(Transaction<T> body)throws Exception{db.beginTransaction();boolean committed=false;try{T value=body.run();db.setTransactionSuccessful();committed=true;return value;}finally{try{db.endTransaction();}catch(Exception e){committed=false;throw e;}finally{if(!committed){forgetReads();rollbackEpoch++;routingEpoch++;}}}}
    public synchronized Object get(String name)throws Exception{
        long started=System.nanoTime();readCount++;
        try{try(Cursor r=db.rawQuery("SELECT value FROM sealed WHERE k=?",new String[]{name})){
            if(!r.moveToFirst()){evict(name);return null;}byte[] b=r.getBlob(0);sealedReadBytes+=b.length;
            if(b.length<30||(b[0]!=4&&b[0]!=5&&b[0]!=6&&b[0]!=7)){evict(name);throw new NetworkError("SECURE_STORAGE_LOCKED");}
            Cached hit=reads.get(name);if(hit!=null&&Arrays.equals(hit.sealed,b)){readHits++;return new JSONTokener(new String(hit.plain,StandardCharsets.UTF_8)).nextValue();}
            evict(name);try{long decryptAt=System.nanoTime();Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,Arrays.copyOfRange(b,1,13)));cipher.updateAAD(name.getBytes(StandardCharsets.UTF_8));byte[] plain=cipher.doFinal(Arrays.copyOfRange(b,13,b.length));gcmNanos+=System.nanoTime()-decryptAt;
                try{Object value=new JSONTokener(new String(plain,StandardCharsets.UTF_8)).nextValue();remember(name,b,plain);return value;}finally{Arrays.fill(plain,(byte)0);}
            }catch(Exception e){throw new NetworkError("SECURE_STORAGE_LOCKED");}
        }}finally{readNanos+=System.nanoTime()-started;}
    }
    public synchronized void enableDevices()throws Exception{try(Cursor row=db.rawQuery("SELECT value FROM sealed WHERE k='identity'",null)){if(!row.moveToFirst())throw new NetworkError("SECURE_STORAGE_LOCKED");byte[] b=row.getBlob(0);if(b[0]!=4&&b[0]!=5&&b[0]!=6&&b[0]!=7)throw new NetworkError("SECURE_STORAGE_LOCKED");if(b[0]>=6)return;b[0]=5;db.execSQL("UPDATE sealed SET value=? WHERE k='identity'",new Object[]{b});evict("identity");}}
    public synchronized void enableCommunityDevices()throws Exception{try(Cursor row=db.rawQuery("SELECT value FROM sealed WHERE k='identity'",null)){if(!row.moveToFirst())throw new NetworkError("SECURE_STORAGE_LOCKED");byte[] b=row.getBlob(0);if(b[0]!=4&&b[0]!=5&&b[0]!=6&&b[0]!=7)throw new NetworkError("SECURE_STORAGE_LOCKED");if(b[0]>=6)return;b[0]=6;db.execSQL("UPDATE sealed SET value=? WHERE k='identity'",new Object[]{b});evict("identity");}}
    public synchronized void enableAuthority()throws Exception{try(Cursor row=db.rawQuery("SELECT value FROM sealed WHERE k='identity'",null)){if(!row.moveToFirst())throw new NetworkError("SECURE_STORAGE_LOCKED");byte[] b=row.getBlob(0);if(b[0]<4||b[0]>7)throw new NetworkError("SECURE_STORAGE_LOCKED");if(b[0]==7)return;b[0]=7;db.execSQL("UPDATE sealed SET value=? WHERE k='identity'",new Object[]{b});evict("identity");}}
    public synchronized void put(String name,Object value)throws Exception{byte[] plain=Json.encode(value).getBytes(StandardCharsets.UTF_8);try{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key);c.updateAAD(name.getBytes(StandardCharsets.UTF_8));byte[] encrypted=c.doFinal(plain),b=new byte[13+encrypted.length];b[0]=4;if(name.equals("identity"))try(Cursor old=db.rawQuery("SELECT value FROM sealed WHERE k=?",new String[]{name})){if(old.moveToFirst()&&(old.getBlob(0)[0]==5||old.getBlob(0)[0]==6||old.getBlob(0)[0]==7))b[0]=old.getBlob(0)[0];}System.arraycopy(c.getIV(),0,b,1,12);System.arraycopy(encrypted,0,b,13,encrypted.length);db.execSQL("INSERT OR REPLACE INTO sealed(k,value) VALUES(?,?)",new Object[]{name,b});remember(name,b,plain);if(routingKey(name))routingEpoch++;}finally{Arrays.fill(plain,(byte)0);}}
    public synchronized void remove(String name){if(routingKey(name))routingEpoch++;db.delete("sealed","k=?",new String[]{name});evict(name);}
    public synchronized boolean has(String name){try(Cursor r=db.rawQuery("SELECT 1 FROM sealed WHERE k=?",new String[]{name})){return r.moveToFirst();}}
    public synchronized List<String> keys(String prefix){
        List<String> list=new ArrayList<>();
        char last=prefix.isEmpty()?0:prefix.charAt(prefix.length()-1);
        boolean range=last>0&&last<127;
        String filter=range?"k>=? AND k<?":"substr(k,1,?)=?";
        String[] args=range?new String[]{prefix,prefix.substring(0,prefix.length()-1)+(char)(last+1)}:
            new String[]{Integer.toString(prefix.length()),prefix};
        try(Cursor rows=db.rawQuery("SELECT k FROM sealed WHERE "+filter+" ORDER BY k",args)){
            while(rows.moveToNext())list.add(rows.getString(0));
        }
        return list;
    }
    public synchronized void close(){forgetReads();db.close();}
}
