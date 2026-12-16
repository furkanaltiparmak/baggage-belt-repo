package com.sixfin.bagajbandi;

import android.os.Bundle;
import android.webkit.WebView;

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
    }
}
