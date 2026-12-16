package com.sixfin.bagajbandi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * When the game's music may start by itself, with the same JS name and methods as the iOS plugin
 * (iOS uses the .ambient audio session there). The music waits while another app plays audio, and
 * on a phone set to silent or vibrate; the sound effects still play.
 *
 * - otherAudioPlaying() resolves { playing }, as on iOS: something plays on the media stream right
 *   now. Asked before the game makes a sound, that is another app (AudioManager.isMusicActive()).
 * - state() resolves { other, silent }, on Android only for now (iOS cannot read its silent switch):
 *   other as above; silent = the ringer is on silent or vibrate (also under Do Not Disturb).
 * - The "audioState" event gives { other, silent } when the ringer switch moves. There is no event
 *   for another app's audio starting or stopping: ask again (e.g. when the game comes back).
 *
 * The game never takes audio focus, so it does not stop another app's music: Web Audio in the
 * WebView asks for none, and the theme videos are muted (an unmuted video would ask for it).
 * Nothing needs a permission; no call ever fails.
 */
@CapacitorPlugin(name = "BBAudio")
public class BBAudioPlugin extends Plugin {

    private BroadcastReceiver receiver;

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
    protected void handleOnDestroy() {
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

    private boolean other() {
        AudioManager am = audio();
        return am != null && am.isMusicActive();
    }

    private boolean silent() {
        AudioManager am = audio();
        return am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
    }
}
