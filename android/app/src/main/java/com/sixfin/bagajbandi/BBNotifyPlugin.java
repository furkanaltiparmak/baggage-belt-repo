package com.sixfin.bagajbandi;

import android.Manifest;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONObject;

/**
 * Local notifications for the daily gift and the "we miss you" reminders (src/services/notify.ts):
 * the Android side of ios/App/App/BBNotifyPlugin.swift, with the same JS name and methods. The
 * phone shows them itself (BBNotifyReceiver at the set time); nothing comes from a server. Only
 * the reminders this plugin set are ever touched.
 */
@CapacitorPlugin(
    name = "BBNotify",
    permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "display") }
)
public class BBNotifyPlugin extends Plugin {

    /** The game is on screen: a reminder arriving now is not shown (as on iOS). */
    static volatile boolean foreground = false;

    @Override
    public void load() {
        // Opened from a reminder while the game was not running.
        Intent i = getActivity().getIntent();
        if (i != null) opened(i);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        opened(intent);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        foreground = true;
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        foreground = false;
    }

    private void opened(Intent intent) {
        String kind = intent.getStringExtra(BBNotifyReceiver.EXTRA_KIND);
        if (kind == null) return;
        intent.removeExtra(BBNotifyReceiver.EXTRA_KIND);
        JSObject data = new JSObject();
        data.put("kind", kind);
        notifyListeners("opened", data, true);
    }

    /** "granted", "denied" or "prompt" (never asked). */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("display", state());
        call.resolve(r);
    }

    private String state() {
        boolean on = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        if (Build.VERSION.SDK_INT < 33) return on ? "granted" : "denied";
        PermissionState s = getPermissionState("display");
        if (s == PermissionState.GRANTED) return on ? "granted" : "denied";
        if (s == PermissionState.DENIED) return "denied";
        return "prompt";
    }

    @PluginMethod
    public void request(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("display") == PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
            call.resolve(r);
            return;
        }
        requestPermissionForAlias("display", call, "permissionDone");
    }

    @PermissionCallback
    private void permissionDone(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", getPermissionState("display") == PermissionState.GRANTED);
        call.resolve(r);
    }

    /** Replaces every reminder of ours with these: [{id, at (ms since epoch), body, kind}]. */
    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray());
        JSArray keep = new JSArray();
        long now = System.currentTimeMillis();
        try {
            for (int k = 0; k < items.length() && keep.length() < 30; k++) {
                JSONObject it = items.getJSONObject(k);
                String id = it.optString("id", null);
                String body = it.optString("body", null);
                long at = it.optLong("at", 0);
                if (id == null || body == null || at <= now) continue;
                JSONObject o = new JSONObject();
                o.put("id", id);
                o.put("at", at);
                o.put("body", body);
                o.put("kind", it.optString("kind", ""));
                keep.put(o);
            }
        } catch (Exception e) {
            call.reject("bad items");
            return;
        }
        BBNotifyReceiver.replaceAll(getContext(), keep.toString());
        JSObject r = new JSObject();
        r.put("count", keep.length());
        call.resolve(r);
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        BBNotifyReceiver.replaceAll(getContext(), "[]");
        call.resolve();
    }
}
