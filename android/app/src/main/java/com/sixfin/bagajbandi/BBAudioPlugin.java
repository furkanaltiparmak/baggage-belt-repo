package com.sixfin.bagajbandi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.HashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * When the game's music may start by itself, with the same JS name and methods as the iOS plugin
 * (iOS uses the .ambient audio session there). The music waits while another app plays audio, and
 * on a phone set to silent or vibrate; the sound effects still play.
 *
 * - otherAudioPlaying() resolves { playing }, as on iOS: another app plays on the media stream right
 *   now (not the game itself, see below).
 * - state() resolves { other, silent }, on Android only for now (iOS cannot read its silent switch):
 *   other as above; silent = the ringer is on silent or vibrate (also under Do Not Disturb).
 * - The "audioState" event gives { other, silent } when the ringer switch moves. There is no event
 *   for another app's audio starting or stopping: ask again (e.g. when the game comes back).
 *
 * "Another app" really means another app (T7-1): isMusicActive() also counts the game's own Web Audio
 * stream, so a question asked after the game's sound came back said "yes" and kept the music off.
 * Android does not tell an app whose player is whose (getActivePlaybackConfigurations() hides the
 * uid from apps without a system permission), but each player keeps its id (piid) while it lives:
 * the game's own players are the ones that go quiet about a second after the game leaves the screen
 * (the WebView pauses its audio there), and they are left out from then on. Before the first trip to
 * the background the game has not been asked anything while making a sound (it asks first). On
 * Android 7 (API 24 and 25), which has no player list, isMusicActive() is used as before.
 *
 * The game never takes audio focus, so it does not stop another app's music: Web Audio in the
 * WebView asks for none, and the theme videos are muted (an unmuted video would ask for it).
 * Nothing needs a permission; no call ever fails.
 */
@CapacitorPlugin(name = "BBAudio")
public class BBAudioPlugin extends Plugin {

    private BroadcastReceiver receiver;

    /** Ids of the game's own players (its WebView audio streams), learnt when the game leaves the screen. */
    private final Set<Integer> own = new HashSet<>();
    private final Handler main = new Handler(Looper.getMainLooper());
    /** Learning in progress: players playing when the game left the screen. */
    private Set<Integer> atStop = null;
    private final Runnable learn = this::learnOwn;
    private static final Pattern PIID = Pattern.compile("piid:(\\d+)");
    /** The WebView stops its audio about a second after the game leaves the screen; give it two. */
    private static final long LEARN_MS = 2000;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                notifyListeners("audioState", snapshot());
            }
        };
        ContextCompat.registerReceiver(
            getContext(),
            receiver,
            new IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION),
            ContextCompat.RECEIVER_NOT_EXPORTED
        );
    }

    @Override
    protected void handleOnStop() {
        Set<Integer> now = playing();
        if (now == null || now.isEmpty()) return;
        atStop = now;
        main.removeCallbacks(learn);
        main.postDelayed(learn, LEARN_MS);
    }

    @Override
    protected void handleOnStart() {
        // Back too soon to tell whose players stopped: nothing learnt this time.
        main.removeCallbacks(learn);
        atStop = null;
    }

    /** Players that were playing when the game left the screen and have stopped since: the game's own. */
    private void learnOwn() {
        Set<Integer> before = atStop;
        atStop = null;
        Set<Integer> now = playing();
        if (before == null || now == null) return;
        for (Integer id : before) if (!now.contains(id)) own.add(id);
    }

    @Override
    protected void handleOnDestroy() {
        main.removeCallbacks(learn);
        if (receiver != null) {
            try {
                getContext().unregisterReceiver(receiver);
            } catch (IllegalArgumentException ignored) {
                // Already gone.
            }
            receiver = null;
        }
    }

    @PluginMethod
    public void otherAudioPlaying(PluginCall call) {
        JSObject r = new JSObject();
        r.put("playing", other());
        call.resolve(r);
    }

    @PluginMethod
    public void state(PluginCall call) {
        call.resolve(snapshot());
    }

    private JSObject snapshot() {
        JSObject r = new JSObject();
        r.put("other", other());
        r.put("silent", silent());
        return r;
    }

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    /** Something plays that is not the game's own (see the class comment). */
    private boolean other() {
        AudioManager am = audio();
        if (am == null) return false;
        Set<Integer> now = playing();
        if (now == null) return am.isMusicActive();
        for (Integer id : now) if (!own.contains(id)) return true;
        return false;
    }

    /**
     * Ids of the media players playing now (music, games, films: what isMusicActive() counts), or null
     * where Android has no player list (before 8.0) or an id cannot be read.
     */
    private Set<Integer> playing() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return null;
        AudioManager am = audio();
        if (am == null) return null;
        Set<Integer> ids = new HashSet<>();
        try {
            for (AudioPlaybackConfiguration c : am.getActivePlaybackConfigurations()) {
                int usage = c.getAudioAttributes().getUsage();
                if (usage != AudioAttributes.USAGE_MEDIA && usage != AudioAttributes.USAGE_GAME
                    && usage != AudioAttributes.USAGE_UNKNOWN) continue;
                // Only the players that are sounding: the list also keeps stopped and paused ones.
                String t = c.toString();
                if (!t.contains("state:started")) continue;
                Matcher m = PIID.matcher(t);
                if (!m.find()) return null;
                ids.add(Integer.parseInt(m.group(1)));
            }
        } catch (RuntimeException e) {
            return null;
        }
        return ids;
    }

    private boolean silent() {
        AudioManager am = audio();
        return am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
    }
}
