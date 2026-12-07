package app.sfera.messenger.network;
import java.util.*;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;

public class BodyVaultDraftTest {
    static class Memory implements ProtocolStore {
        final Map<String,Object> rows=new HashMap<>();
        public <T>T transaction(Transaction<T> body)throws Exception{return body.run();}
        public Object get(String key){return rows.get(key);}
        public void put(String key,Object value){rows.put(key,value);}
        public void remove(String key){rows.remove(key);}
        public List<String> keys(String prefix){List<String> keys=new ArrayList<>();for(String key:rows.keySet())if(key.startsWith(prefix))keys.add(key);return keys;}
        public void close(){}
    }
    @Test public void communityDraftsUseOnlyTheirOwnAccountAndExplicitKinds()throws Exception {
        Memory store=new Memory();store.put("binding",Json.obj("user","alice"));BodyVault vault=new BodyVault(store);
        for(String kind:new String[]{"group","channel"}){
            String key="alice:community-create:"+kind;JSONObject pointer=vault.seal(Json.obj("key",key,"value",Json.obj("title","Draft")));
            assertEquals(3,pointer.getInt("__sferaProtected"));
            assertEquals("Draft",((JSONObject)vault.open(Json.obj("key",key,"ref",pointer.getString("ref")))).getString("title"));
        }
        for(String key:new String[]{"bob:community-create:group","alice:community-create:keys","alice:identity"}){
            try{vault.seal(Json.obj("key",key,"value",Json.obj("title","foreign")));fail("foreign key accepted");}
            catch(NetworkError error){assertEquals("INVALID_STORAGE_KEY",error.code);}
        }
    }
}
