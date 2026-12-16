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
 * The phone's ringer switch, so the music can start by itself when the game opens, but not on a
 * phone set to silent or vibrate. The game's sounds are Web Audio on the media stream, which the
 * ringer does not mute by itself; the game decides what to do with this.
 *
 * get() resolves { ringer: "normal" | "vibrate" | "silent", otherAudio: boolean }. otherAudio means
 * something is playing on the media stream right now: asked at launch, before the game makes a sound,
 * that is another app's music (for information: Web Audio takes no audio focus, so the
 * game's sound mixes with it and does not stop it). The "ringerChange" event gives { ringer }
 * whenever the switch moves (also while Do Not Disturb turns the ringer down). Nothing needs a
 * permission; no error is ever returned.
 */
@CapacitorPlugin(name = "BBSound")
public class BBSoundPlugin extends Plugin {

    private BroadcastReceiver receiver;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                JSObject data = new JSObject();
                data.put("ringer", ringer());
                notifyListeners("ringerChange", data);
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
    public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ringer", ringer());
        AudioManager am = audio();
        r.put("otherAudio", am != null && am.isMusicActive());
        call.resolve(r);
    }

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    private String ringer() {
        AudioManager am = audio();
        if (am == null) return "normal";
        switch (am.getRingerMode()) {
            case AudioManager.RINGER_MODE_SILENT:
                return "silent";
            case AudioManager.RINGER_MODE_VIBRATE:
                return "vibrate";
            default:
                return "normal";
        }
    }
}
