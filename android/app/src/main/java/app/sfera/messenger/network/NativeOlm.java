package app.sfera.messenger.network;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
final class NativeOlm {
    static { System.loadLibrary("sfera_network"); }
    private static native byte[] call(byte[] input);
    static JSONObject invoke(JSONObject input) throws Exception {
        byte[] request=Json.encode(input).getBytes(StandardCharsets.UTF_8),result;
        try{result=call(request);}finally{java.util.Arrays.fill(request,(byte)0);}
        if(result==null) throw new NetworkError("E2EE_REJECTED");
        JSONObject value;
        try{value=new JSONObject(new String(result,StandardCharsets.UTF_8));}finally{java.util.Arrays.fill(result,(byte)0);}
        if(value.has("error")) throw new NetworkError("E2EE_REJECTED");
        return value;
    }
}
