// Java, IpMediaProxy.java, forward same-origin requests over validated IP TLS.
package app.sfera.messenger;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import app.sfera.messenger.network.CentralPolicy;
import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import javax.net.ssl.SSLException;

final class IpMediaProxy {
    private static final String[] REQUEST_HEADERS = {"range", "authorization", "if-none-match", "if-modified-since"};
    private static final String[] RESPONSE_HEADERS = {"Content-Length", "Content-Range", "Accept-Ranges", "Content-Type", "Cache-Control", "ETag"};

    static WebResourceResponse get(MainActivity activity, WebResourceRequest request) {
        String encodedPath = request.getUrl().getEncodedPath();
        boolean api = "/api".equals(encodedPath) || (encodedPath != null && encodedPath.startsWith("/api/"));
        String query = request.getUrl().getEncodedQuery();
        String path = encodedPath + (query == null ? "" : "?" + query);
        HttpURLConnection connection = null;
        try {
            connection = CentralPolicy.open(activity, activity.origin, path);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("X-Tamos-Device", ConnectionPolicy.installation(activity));
            for (Map.Entry<String, String> header : request.getRequestHeaders().entrySet()) {
                if (Arrays.asList(REQUEST_HEADERS).contains(header.getKey().toLowerCase(Locale.ROOT))) {
                    connection.setRequestProperty(header.getKey(), header.getValue());
                }
            }

            int code = connection.getResponseCode();
            boolean serverError = api && code >= 400 && code <= 599;
            if (!serverError && (code < 200 || code >= 300)) return unavailable(api, "TAMOS_NETWORK_UNAVAILABLE");

            Map<String, String> headers = new HashMap<>();
            for (String key : RESPONSE_HEADERS) {
                String value = connection.getHeaderField(key);
                if (value != null) headers.put(key, value);
            }
            String type = connection.getContentType();
            String mime = type == null ? "application/octet-stream" : type.split(";", 2)[0];
            String reason = serverError ? "Error" : code == 206 ? "Partial Content" : "OK";
            InputStream body = serverError ? connection.getErrorStream() : connection.getInputStream();
            if (body == null) {
                headers.remove("Content-Length");
                return new WebResourceResponse(mime, null, code, reason, headers, new ByteArrayInputStream(new byte[0]));
            }
            HttpURLConnection owner = connection;
            InputStream stream = new FilterInputStream(body) {
                @Override public void close() throws IOException {
                    try { super.close(); } finally { CentralPolicy.release(owner); }
                }
            };
            WebResourceResponse response = new WebResourceResponse(mime, null, code, reason, headers, stream);
            connection = null;
            return response;
        } catch (SSLException error) {
            return unavailable(api, "TAMOS_TLS_UNTRUSTED");
        } catch (IOException | RuntimeException error) {
            return unavailable(api, "TAMOS_NETWORK_UNAVAILABLE");
        } finally {
            CentralPolicy.release(connection);
        }
    }

    private static WebResourceResponse unavailable(boolean api, String code) {
        byte[] body = api ? ("{\"code\":\"" + code + "\"}").getBytes(StandardCharsets.UTF_8) : new byte[0];
        return new WebResourceResponse(api ? "application/json" : "text/plain", "UTF-8", 503,
            "Unavailable", java.util.Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(body));
    }
}
