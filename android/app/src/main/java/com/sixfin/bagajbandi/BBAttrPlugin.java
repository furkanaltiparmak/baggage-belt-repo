package com.sixfin.bagajbandi;

import android.os.Handler;
import android.os.Looper;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Where the install came from (docs/gelir/olcum.md, section 3), with the same JS name as the
 * iOS plugin (AdServices token there). The Play Install Referrer library
 * gives the referrer text of the Play link and the click and install times (seconds). No
 * advertising ID or other identifier is read. When Play cannot be reached (no Play Store,
 * an old one, a timeout) the call resolves with an empty object, never an error.
 */
@CapacitorPlugin(name = "BBAttr")
public class BBAttrPlugin extends Plugin {

    /** Play usually answers in well under a second; after this the game goes on without it. */
    private static final long TIMEOUT_MS = 10_000;

    @PluginMethod
    public void get(final PluginCall call) {
        final AtomicBoolean done = new AtomicBoolean(false);
        final InstallReferrerClient client;
        try {
            client = InstallReferrerClient.newBuilder(getContext()).build();
        } catch (Throwable t) {
            call.resolve(new JSObject());
            return;
        }
        final Handler main = new Handler(Looper.getMainLooper());
        final Runnable timeout = () -> finish(call, client, done, null);
        main.postDelayed(timeout, TIMEOUT_MS);
        try {
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int code) {
                    main.removeCallbacks(timeout);
                    JSObject out = null;
                    if (code == InstallReferrerClient.InstallReferrerResponse.OK) {
                        try {
                            ReferrerDetails d = client.getInstallReferrer();
                            out = new JSObject();
                            String ref = d.getInstallReferrer();
                            if (ref != null && !ref.isEmpty()) out.put("referrer", ref);
                            if (d.getInstallBeginTimestampSeconds() > 0) out.put("installTs", d.getInstallBeginTimestampSeconds());
                            if (d.getReferrerClickTimestampSeconds() > 0) out.put("clickTs", d.getReferrerClickTimestampSeconds());
                        } catch (Throwable t) {
                            out = null;
                        }
                    }
                    finish(call, client, done, out);
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    main.removeCallbacks(timeout);
                    finish(call, client, done, null);
                }
            });
        } catch (Throwable t) {
            main.removeCallbacks(timeout);
            finish(call, client, done, null);
        }
    }

    /** Answers the call once (the first of result, disconnect or timeout) and lets Play go. */
    private static void finish(PluginCall call, InstallReferrerClient client, AtomicBoolean done, JSObject out) {
        if (!done.compareAndSet(false, true)) return;
        call.resolve(out != null ? out : new JSObject());
        try {
            client.endConnection();
        } catch (Throwable ignored) {
        }
    }
}
