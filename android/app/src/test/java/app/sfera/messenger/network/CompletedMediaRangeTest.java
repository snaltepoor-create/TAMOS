package app.sfera.messenger.network;

import org.junit.Test;
import java.util.Collections;
import static org.junit.Assert.*;

public class CompletedMediaRangeTest {
    @Test public void acceptsHeaderRegardlessOfCase() {
        assertEquals("bytes=65536-131071", CompletedMedia.rangeHeader(Collections.singletonMap("range", "bytes=65536-131071")));
        assertEquals("bytes=2-", CompletedMedia.rangeHeader(Collections.singletonMap("RaNgE", "bytes=2-")));
        assertNull(CompletedMedia.rangeHeader(Collections.singletonMap("Accept", "audio/wav")));
    }
    @Test public void servesRequestedAndSuffixRanges() throws Exception {
        assertArrayEquals(new long[]{65536,131071,206}, CompletedMedia.range("bytes=65536-131071", 200000));
        assertArrayEquals(new long[]{199900,199999,206}, CompletedMedia.range("bytes=-100", 200000));
        assertArrayEquals(new long[]{0,199999,200}, CompletedMedia.range(null, 200000));
    }
    @Test(expected=java.io.IOException.class) public void rejectsOutOfBounds() throws Exception {
        CompletedMedia.range("bytes=200000-", 200000);
    }
}
