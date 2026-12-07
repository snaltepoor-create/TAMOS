package app.sfera.messenger;
import org.junit.Test;
import static org.junit.Assert.*;

// Java, CallPipRuntimeTest.java, Android: guard the reproduced runtime only.
public class CallPipRuntimeTest {
    @Test public void android10WebView153IsGuarded(){assertFalse(CallPictureInPicture.runtimeAllowed(29,"153.0.8010.39"));}
    @Test public void otherRuntimeVersionsAreUnchanged(){assertTrue(CallPictureInPicture.runtimeAllowed(29,"152.0"));assertTrue(CallPictureInPicture.runtimeAllowed(29,"154.0"));assertTrue(CallPictureInPicture.runtimeAllowed(30,"153.0"));}
    @Test public void missingVersionDoesNotMatchTheKnownCrash(){assertTrue(CallPictureInPicture.runtimeAllowed(29,null));}
}
