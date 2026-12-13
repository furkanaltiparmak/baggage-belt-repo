package com.sixfin.bagajbandi;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The game's own plugin (reminders); the npm plugins register themselves.
        registerPlugin(BBNotifyPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
