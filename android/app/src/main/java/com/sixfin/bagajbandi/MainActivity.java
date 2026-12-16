package com.sixfin.bagajbandi;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The game's own plugin (reminders); the npm plugins register themselves.
        registerPlugin(BBNotifyPlugin.class);
        registerPlugin(BBAttrPlugin.class);
        super.onCreate(savedInstanceState);
        // The game is drawn to a fixed design, as on iOS: the system font size must not scale
        // the HTML text (WebView starts with textZoom = font scale x 100, e.g. 130 at 1.3).
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) webView.getSettings().setTextZoom(100);
        // Edge to edge on every Android version, as Android 15+ does by itself: the game is drawn
        // under the status and navigation bars (and beside a camera cutout) and keeps its controls
        // clear of them with env(safe-area-inset-*), which Capacitor's SystemBars passes to the WebView.
        // Transparent bars with light icons, as the game's background is always dark.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        // SystemBars sets the icons from the system's light/dark mode when it loads (just queued) and
        // again on every configuration change; the game is dark in both, so light icons win each time.
        new Handler(Looper.getMainLooper()).post(this::lightBarIcons);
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
