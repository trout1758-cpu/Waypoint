package app.waypoint.editor;

import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

// Waypoint's Android app. The page keeps uploaded pictures, models and sounds in files/waypoint/assets/<id>
// (src/android.js) and refers to them as /_blob/<id>, as on the computer; this serves those requests from there.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        final File assets = new File(getFilesDir(), "waypoint/assets");
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String path = request.getUrl().getPath();
                if (path != null && path.startsWith("/_blob/")) {
                    String id = path.substring(7);
                    File f = new File(assets, id);
                    if (!id.matches("[0-9a-f]{32}") || !f.isFile()) return notFound();
                    try {
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Access-Control-Allow-Origin", "*");
                        headers.put("Cache-Control", "no-store");
                        return new WebResourceResponse(typeOf(assets, id), null, 200, "OK", headers, new FileInputStream(f));
                    } catch (Exception e) {
                        return notFound();
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }
        });
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), null);
    }

    private static String typeOf(File assets, String id) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            try (InputStream in = new FileInputStream(new File(assets, "index.json"))) {
                byte[] buf = new byte[8192];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            }
            String text = new String(out.toByteArray(), StandardCharsets.UTF_8);
            JSONObject entry = new JSONObject(text).optJSONObject(id);
            if (entry != null && entry.optString("type", "").length() > 0) return entry.getString("type");
        } catch (Exception e) {
            // no index yet: fall through
        }
        return "application/octet-stream";
    }
}
