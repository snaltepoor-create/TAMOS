package app.sfera.messenger.network;
import java.util.List;
import org.json.JSONObject;
// Small native persistence boundary, shared by the production SQLite store and
// the JVM interoperability harness. The harness is not a Keystore substitute.
interface ProtocolStore extends AutoCloseable {
    interface Transaction<T>{T run()throws Exception;}
    <T>T transaction(Transaction<T> body)throws Exception;
    Object get(String key)throws Exception;
    default boolean has(String key)throws Exception{return get(key)!=null;}
    void put(String key,Object value)throws Exception;
    void remove(String key);
    List<String> keys(String prefix);
    default JSONObject object(String key)throws Exception{return (JSONObject)get(key);}
    default int count(String prefix){return keys(prefix).size();}
    default void enableDevices()throws Exception{}
    default void enableCommunityDevices()throws Exception{}
    default void enableAuthority()throws Exception{}
    default long routingEpoch(){return -1;}
    default long rollbackEpoch(){return 0;}
    void close();
}
