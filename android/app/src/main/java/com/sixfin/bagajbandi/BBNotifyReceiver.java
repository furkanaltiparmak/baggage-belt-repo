package com.sixfin.bagajbandi;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Shows the reminders BBNotifyPlugin set, at their time, and sets them again after the phone
 * restarts (Android forgets alarms on a restart). The list lives in the app's own preferences.
 * Alarms are inexact on purpose: a gift reminder a few minutes late is fine, and exact alarms need
 * a special permission.
 */
public class BBNotifyReceiver extends BroadcastReceiver {

    static final String EXTRA_KIND = "bbKind";
    private static final String ACTION_SHOW = "com.sixfin.bagajbandi.BB_NOTIFY";
    private static final String PREFS = "bb_notify";
    private static final String KEY = "items";
    private static final String CHANNEL = "bb_reminders";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            setAlarms(ctx, read(ctx));
            return;
        }
        if (!ACTION_SHOW.equals(action)) return;
        String id = intent.getStringExtra("id");
        String body = intent.getStringExtra("body");
        String kind = intent.getStringExtra(EXTRA_KIND);
        forget(ctx, id);
        if (body == null || BBNotifyPlugin.foreground) return;
        if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return;
        channel(ctx);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra(EXTRA_KIND, kind == null ? "" : kind);
        PendingIntent tap = PendingIntent.getActivity(ctx, code(id), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(ctx.getString(R.string.app_name))
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setContentIntent(tap)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        try {
            NotificationManagerCompat.from(ctx).notify(code(id), b.build());
        } catch (SecurityException ignored) {
            // Permission taken away in the meantime: nothing to show.
        }
    }

    /** Cancels our alarms and sets these instead (a JSON list of {id, at, body, kind}). */
    static void replaceAll(Context ctx, String json) {
        cancelAlarms(ctx, read(ctx));
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        setAlarms(ctx, json);
    }

    private static String read(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]");
    }

    /** Drops a shown reminder from the saved list, so a restart does not bring it back. */
    private static void forget(Context ctx, String id) {
        try {
            JSONArray in = new JSONArray(read(ctx)), out = new JSONArray();
            for (int k = 0; k < in.length(); k++) if (!in.getJSONObject(k).optString("id").equals(id)) out.put(in.getJSONObject(k));
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, out.toString()).apply();
        } catch (Exception ignored) {
        }
    }

    private static void setAlarms(Context ctx, String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        long now = System.currentTimeMillis();
        try {
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                long at = o.optLong("at", 0);
                if (at <= now) continue;
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(ctx, o));
            }
        } catch (Exception ignored) {
        }
    }

    private static void cancelAlarms(Context ctx, String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) am.cancel(pending(ctx, a.getJSONObject(k)));
        } catch (Exception ignored) {
        }
    }

    private static PendingIntent pending(Context ctx, JSONObject o) {
        String id = o.optString("id");
        Intent i = new Intent(ctx, BBNotifyReceiver.class).setAction(ACTION_SHOW);
        i.putExtra("id", id);
        i.putExtra("body", o.optString("body"));
        i.putExtra(EXTRA_KIND, o.optString("kind"));
        return PendingIntent.getBroadcast(ctx, code(id), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static int code(String id) {
        return ("bb-" + id).hashCode();
    }

    private static void channel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, ctx.getString(R.string.bb_channel_name), NotificationManager.IMPORTANCE_DEFAULT);
        nm.createNotificationChannel(ch);
    }
}
