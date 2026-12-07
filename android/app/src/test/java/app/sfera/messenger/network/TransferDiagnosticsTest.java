package app.sfera.messenger.network;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;

// Java, TransferDiagnosticsTest.java, bounded trace and sensitive field exclusion.
public class TransferDiagnosticsTest {
 @Test public void boundedCountersWithoutSecrets()throws Exception{JSONObject row=new JSONObject();String secret="private-secret-never-in-trace";for(int i=0;i<300;i++)TransferDiagnostics.record(row,"part",Json.obj("bytes",65552,"part",i,"key",secret,"token",secret,"capability",secret,"payload",secret));TransferDiagnostics.record(row,"retry",Json.obj("code",secret,"backoffMs",3000));TransferDiagnostics.record(row,"unsupported",Json.obj("bytes",10));JSONObject trace=row.getJSONObject("diagnostics");assertEquals(48,trace.getJSONArray("events").length());assertEquals(253,trace.getInt("dropped"));assertEquals(300L*65552,trace.getJSONObject("summary").getJSONObject("part").getLong("bytes"));assertFalse(trace.toString().contains(secret));assertFalse(trace.getJSONObject("summary").has("unsupported"));}
}
