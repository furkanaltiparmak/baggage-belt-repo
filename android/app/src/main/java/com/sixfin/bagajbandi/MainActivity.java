package com.sixfin.bagajbandi;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

import java.util.Locale;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The game's own plugin (reminders); the npm plugins register themselves.
        registerPlugin(BBNotifyPlugin.class);
        registerPlugin(BBAttrPlugin.class);
        registerPlugin(BBAudioPlugin.class);
        super.onCreate(savedInstanceState);
        // The game is drawn to a fixed design, as on iOS: the system font size must not scale
        // the HTML text (WebView starts with textZoom = font scale x 100, e.g. 130 at 1.3).
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) webView.getSettings().setTextZoom(100);
        // Sound may start when the game opens, before the first tap (the music, unless the ringer is
        // silent or vibrate: BBAudio). Capacitor already sets this; said here so it stays that way.
        if (webView != null) webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        // Edge to edge on every Android version, as Android 15+ does by itself: the game is drawn
        // under the status and navigation bars (and beside a camera cutout) and keeps its controls
        // clear of them with env(safe-area-inset-*), which Capacitor's SystemBars passes to the WebView.
        // Transparent bars with light icons, as the game's background is always dark.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        // SystemBars sets the icons from the system's light/dark mode when it loads (just queued) and
        // again on every configuration change; the game is dark in both, so light icons win each time.
        new Handler(Looper.getMainLooper()).post(this::lightBarIcons);
        if (webView != null) passGestureInsets(webView);
    }

    /** The last gesture zone script given to the page, given again after a reload. */
    private String gestureCss = null;

    /**
     * Where a swipe belongs to the system (gesture navigation: back from the left and right edges,
     * home from the bottom), which env(safe-area-inset-*) does not tell the page: in CSS pixels as
     * --bb-gesture-left / -right / -bottom on the root element (0 with 3-button navigation, except
     * the bar at the bottom). Taps there reach the game; swipes and drags should not start there.
     */
    private void passGestureInsets(WebView webView) {
        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
            Insets g = insets.getInsets(WindowInsetsCompat.Type.systemGestures());
            float d = getResources().getDisplayMetrics().density;
            String css = String.format(
                Locale.US,
                "(function(s){s.setProperty('--bb-gesture-left','%dpx');s.setProperty('--bb-gesture-right','%dpx');" +
                "s.setProperty('--bb-gesture-bottom','%dpx');})(document.documentElement.style);",
                Math.round(g.left / d), Math.round(g.right / d), Math.round(g.bottom / d)
            );
            if (!css.equals(gestureCss)) {
                gestureCss = css;
                webView.evaluateJavascript(css, null);
            }
            // The WebView's own handling of the insets (env(safe-area-inset-*)) goes on as before.
            return ViewCompat.onApplyWindowInsets(v, insets);
        });
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView view) {
                if (gestureCss != null) view.evaluateJavascript(gestureCss, null);
            }
        });
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        // Rotation, a foldable opening or closing, a window resize, the system's dark mode.
        super.onConfigurationChanged(newConfig);
        lightBarIcons();
    }

    /** Light status bar and navigation bar icons (and gesture handle), readable on the dark game. */
    private void lightBarIcons() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(false);
        bars.setAppearanceLightNavigationBars(false);
    }
}
